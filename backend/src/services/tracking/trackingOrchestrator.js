import env from '../../config/env.js';
import Admin from '../../models/Admin.js';
import Courier from '../../models/Courier.js';
import Shipment from '../../models/Shipment.js';
import TrackingEvent from '../../models/TrackingEvent.js';
import { decryptSecret } from '../cryptoService.js';
import { detectCourierFromNumber, sanitizeTrackingNumber } from '../courierDetector.js';
import { analyzeGeoMatch } from '../geoMatchService.js';
import AfterShipProvider from './AfterShipProvider.js';
import EasyPostProvider from './EasyPostProvider.js';
import DirectCourierProvider from './DirectCourierProvider.js';
import DemoProvider from './DemoProvider.js';

export async function resolveProviderCredentials() {
  const creds = {
    aftership: { enabled: Boolean(env.providers.aftershipApiKey), apiKey: env.providers.aftershipApiKey, baseUrl: '' },
    easypost: { enabled: Boolean(env.providers.easypostApiKey), apiKey: env.providers.easypostApiKey, baseUrl: '' },
    dhl_direct: { enabled: Boolean(env.providers.dhlApiKey), apiKey: env.providers.dhlApiKey, apiSecret: '' },
    fedex_direct: {
      enabled: Boolean(env.providers.fedexClientId && env.providers.fedexClientSecret),
      apiKey: env.providers.fedexClientId,
      apiSecret: env.providers.fedexClientSecret,
    },
    ups_direct: {
      enabled: Boolean(env.providers.upsClientId && env.providers.upsClientSecret),
      apiKey: env.providers.upsClientId,
      apiSecret: env.providers.upsClientSecret,
    },
  };

  // Override with securely encrypted Admin database configurations if present
  const adminDoc = await Admin.findOne({ 'providerConfigs.0': { $exists: true } })
    .select('+providerConfigs.encryptedApiKey +providerConfigs.encryptedApiSecret')
    .lean();

  if (adminDoc?.providerConfigs?.length) {
    for (const cfg of adminDoc.providerConfigs) {
      if (!creds[cfg.providerKey]) continue;
      const key = decryptSecret(cfg.encryptedApiKey);
      const secret = decryptSecret(cfg.encryptedApiSecret);
      if (key) {
        creds[cfg.providerKey] = {
          enabled: Boolean(cfg.enabled),
          apiKey: key,
          apiSecret: secret,
          baseUrl: cfg.baseUrl || '',
          mode: cfg.mode || 'sandbox',
        };
      } else if (cfg.enabled === false) {
        creds[cfg.providerKey].enabled = false;
      }
    }
  }

  return creds;
}

export async function trackShipment({
  trackingNumber: rawTrackingNumber,
  courierSlug: requestedCourierSlug = '',
  userId = null,
  createdVia = 'tracked',
  persist = true,
}) {
  const trackingNumber = sanitizeTrackingNumber(rawTrackingNumber);
  if (!trackingNumber || trackingNumber.length < 5) {
    throw new Error('Please provide a valid tracking number (minimum 5 characters).');
  }

  const detection = detectCourierFromNumber(trackingNumber);
  let courierSlug = String(requestedCourierSlug || '').trim().toLowerCase();
  if (!courierSlug && detection.primaryMatch) {
    courierSlug = detection.primaryMatch.slug;
  }

  const courierDoc = courierSlug
    ? await Courier.findOne({ slug: courierSlug, isActive: true }).lean()
    : null;

  const creds = await resolveProviderCredentials();

  const directProvider = new DirectCourierProvider({
    dhlApiKey: creds.dhl_direct.enabled ? creds.dhl_direct.apiKey : '',
    fedexClientId: creds.fedex_direct.enabled ? creds.fedex_direct.apiKey : '',
    fedexClientSecret: creds.fedex_direct.enabled ? creds.fedex_direct.apiSecret : '',
    upsClientId: creds.ups_direct.enabled ? creds.ups_direct.apiKey : '',
    upsClientSecret: creds.ups_direct.enabled ? creds.ups_direct.apiSecret : '',
  });

  const afterShipProvider = new AfterShipProvider(
    creds.aftership.enabled ? creds.aftership.apiKey : '',
    creds.aftership.baseUrl || undefined
  );

  const easyPostProvider = new EasyPostProvider(
    creds.easypost.enabled ? creds.easypost.apiKey : '',
    creds.easypost.baseUrl || undefined
  );

  const demoProvider = new DemoProvider(env.enableDemoTracking);

  let result = null;
  const providerErrors = [];

  // 1. Direct Courier API (if configured for this carrier)
  if (courierSlug && directProvider.isConfiguredFor(courierSlug)) {
    try {
      result = await directProvider.track(trackingNumber, courierSlug);
    } catch (err) {
      providerErrors.push(`Direct API: ${err.message}`);
    }
  }

  // 2. AfterShip API (if configured)
  if (!result && afterShipProvider.isConfigured()) {
    try {
      const slug = courierDoc?.providerMappings?.aftershipSlug || courierSlug || undefined;
      result = await afterShipProvider.track(trackingNumber, slug);
    } catch (err) {
      providerErrors.push(`AfterShip: ${err.message}`);
    }
  }

  // 3. EasyPost API (if configured)
  if (!result && easyPostProvider.isConfigured()) {
    try {
      const carrier = courierDoc?.providerMappings?.easypostCarrier || undefined;
      result = await easyPostProvider.track(trackingNumber, carrier);
    } catch (err) {
      providerErrors.push(`EasyPost: ${err.message}`);
    }
  }

  // 4. Clearly labeled Demonstration Mode (never disguised as live data)
  if (!result) {
    if (!demoProvider.isConfigured()) {
      throw new Error(
        providerErrors.length
          ? `Live tracking providers failed: ${providerErrors.join('; ')}`
          : 'No live tracking provider is configured and demonstration mode is disabled.'
      );
    }
    result = await demoProvider.track(trackingNumber, courierSlug);
    if (providerErrors.length) {
      result.providerFallbackNote = `Live provider lookup returned: ${providerErrors.join('; ')}`;
    }
  }

  // Enrich courier name from DB if available
  const resolvedCourierDoc =
    courierDoc ||
    (result.courierSlug
      ? await Courier.findOne({ slug: result.courierSlug }).lean()
      : null);

  if (resolvedCourierDoc) {
    result.courierName = resolvedCourierDoc.name;
    result.courierSlug = resolvedCourierDoc.slug;
  }

  // Run honest geo-matching analysis on available shipment data
  const geoMatch = await analyzeGeoMatch({
    trackingNumber,
    courierSlug: result.courierSlug,
    originCountryCode: result.origin?.countryCode,
    destinationCountryCode: result.destination?.countryCode,
    events: result.events,
  });

  // Persist to MongoDB when authenticated or explicitly requested
  let shipmentDoc = null;
  if (persist && userId) {
    shipmentDoc = await Shipment.findOneAndUpdate(
      { user: userId, trackingNumber },
      {
        $set: {
          user: userId,
          trackingNumber,
          courier: resolvedCourierDoc?._id || null,
          courierSlug: result.courierSlug || 'unknown',
          courierName: result.courierName || 'Unknown Courier',
          serviceLevel: result.serviceLevel || '',
          status: result.status,
          statusMessage: result.statusMessage,
          origin: result.origin || {},
          destination: result.destination || {},
          estimatedDelivery: result.estimatedDelivery || null,
          deliveredAt: result.deliveredAt || null,
          signedBy: result.signedBy || '',
          isException: Boolean(result.isException),
          exceptionReason: result.exceptionReason || '',
          dataSource: result.dataSource,
          isDemonstrationData: Boolean(result.isDemonstrationData),
          createdVia,
          geoMatch: {
            originCountryCode: geoMatch.origin?.code || '',
            destinationCountryCode: geoMatch.destination?.code || '',
            corridorType: geoMatch.corridorType,
            suggestedCouriers: geoMatch.suggestedCouriers.map((c) => c.slug),
            confidenceBasis: geoMatch.confidenceBasis,
          },
          lastTrackedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Replace/sync tracking checkpoints for this shipment
    await TrackingEvent.deleteMany({ shipment: shipmentDoc._id });
    if (result.events?.length) {
      await TrackingEvent.insertMany(
        result.events.map((ev) => ({
          shipment: shipmentDoc._id,
          trackingNumber,
          status: ev.status,
          substatus: ev.substatus || '',
          description: ev.description,
          location: ev.location || {},
          timestamp: ev.timestamp,
          isException: Boolean(ev.isException),
          providerEventId: ev.providerEventId || '',
        }))
      );
    }
  }

  return {
    shipmentId: shipmentDoc?._id || null,
    trackingNumber,
    courierSlug: result.courierSlug,
    courierName: result.courierName,
    courierDetection: detection,
    serviceLevel: result.serviceLevel,
    status: result.status,
    statusMessage: result.statusMessage,
    origin: result.origin,
    destination: result.destination,
    estimatedDelivery: result.estimatedDelivery,
    deliveredAt: result.deliveredAt,
    signedBy: result.signedBy,
    isException: Boolean(result.isException),
    exceptionReason: result.exceptionReason,
    dataSource: result.dataSource,
    isDemonstrationData: Boolean(result.isDemonstrationData),
    demonstrationNotice: result.demonstrationNotice || '',
    providerFallbackNote: result.providerFallbackNote || '',
    geoMatch,
    events: result.events || [],
    lastTrackedAt: new Date(),
  };
}
