import Courier from '../models/Courier.js';
import Shipment from '../models/Shipment.js';
import TrackingEvent from '../models/TrackingEvent.js';
import { resolveProviderCredentials } from './tracking/trackingOrchestrator.js';
import EasyPostProvider from './tracking/EasyPostProvider.js';
import { analyzeGeoMatch } from './geoMatchService.js';

/**
 * Authorized Shipment Creation & Tracking Number Retrieval Service.
 *
 * STRICT POLICY:
 * Tracking numbers are ONLY obtained from authorized shipping providers (such as EasyPost
 * or direct carrier booking APIs). This service NEVER invents or fabricates fake tracking numbers
 * that resemble valid carrier tracking numbers.
 */
export async function getAuthorizedCreationStatus() {
  const creds = await resolveProviderCredentials();
  const providers = [
    {
      providerKey: 'easypost',
      name: 'EasyPost Shipping & Label API',
      configured: Boolean(creds.easypost.enabled && creds.easypost.apiKey),
      capabilities: ['Rate Shopping', 'Authorized Tracking Numbers', 'Shipping Labels'],
    },
    {
      providerKey: 'dhl_direct',
      name: 'DHL Express Booking API (Architecture Ready)',
      configured: false,
      capabilities: ['Direct Waybill Booking', 'Customs Declarations'],
    },
    {
      providerKey: 'fedex_direct',
      name: 'FedEx Ship API (Architecture Ready)',
      configured: false,
      capabilities: ['Direct Label Generation', 'International Commercial Invoice'],
    },
  ];

  return {
    authorizedProviderReady: providers.some((p) => p.configured),
    providers,
    policyNotice:
      'Trackora only generates official tracking numbers through authorized shipping API integrations (e.g., EasyPost test or production keys). Fake carrier numbers are never generated.',
  };
}

export async function createAuthorizedShipment({
  userId,
  sender,
  receiver,
  parcel,
  courierSlug,
  serviceLevel,
  referenceNote = '',
}) {
  const creds = await resolveProviderCredentials();
  const courierDoc = courierSlug
    ? await Courier.findOne({ slug: courierSlug, isActive: true }).lean()
    : null;

  if (!creds.easypost.enabled || !creds.easypost.apiKey) {
    const err = new Error(
      'Authorized shipping provider required: Connect an EasyPost API key (sandbox or production) in Admin → API Configuration to generate real carrier tracking numbers and shipping labels. Trackora does not generate synthetic or fake courier tracking numbers.'
    );
    err.statusCode = 422;
    err.code = 'AUTHORIZED_PROVIDER_REQUIRED';
    throw err;
  }

  const easyPost = new EasyPostProvider(
    creds.easypost.apiKey,
    creds.easypost.baseUrl || undefined
  );

  const authorized = await easyPost.createAuthorizedShipment({
    sender,
    receiver,
    parcel,
    carrierName: courierDoc?.providerMappings?.easypostCarrier || courierDoc?.name || '',
    serviceName: serviceLevel || '',
  });

  const geoMatch = await analyzeGeoMatch({
    trackingNumber: authorized.trackingNumber,
    courierSlug: courierDoc?.slug || authorized.carrierName.toLowerCase(),
    originCountryCode: sender.country,
    destinationCountryCode: receiver.country,
  });

  const shipment = await Shipment.create({
    user: userId,
    trackingNumber: authorized.trackingNumber,
    courier: courierDoc?._id || null,
    courierSlug: courierDoc?.slug || authorized.carrierName.toLowerCase().replace(/\s+/g, '-'),
    courierName: courierDoc?.name || authorized.carrierName,
    serviceLevel: authorized.serviceLevel || serviceLevel || '',
    status: 'info_received',
    statusMessage: 'Authorized shipping label purchased via EasyPost',
    origin: {
      city: sender.city,
      state: sender.state,
      country: sender.country,
      countryCode: sender.country,
      postalCode: sender.postalCode,
    },
    destination: {
      city: receiver.city,
      state: receiver.state,
      country: receiver.country,
      countryCode: receiver.country,
      postalCode: receiver.postalCode,
    },
    sender,
    receiver,
    parcel,
    estimatedDelivery: authorized.estimatedDelivery,
    dataSource: 'easypost',
    isDemonstrationData: false,
    createdVia: 'authorized_creation',
    providerShipmentId: authorized.providerShipmentId,
    labelUrl: authorized.labelUrl,
    shippingRate: authorized.shippingRate,
    geoMatch: {
      originCountryCode: geoMatch.origin?.code || sender.country,
      destinationCountryCode: geoMatch.destination?.code || receiver.country,
      corridorType: geoMatch.corridorType,
      suggestedCouriers: geoMatch.suggestedCouriers.map((c) => c.slug),
      confidenceBasis: geoMatch.confidenceBasis,
    },
    referenceNote,
    lastTrackedAt: new Date(),
  });

  await TrackingEvent.create({
    shipment: shipment._id,
    trackingNumber: shipment.trackingNumber,
    status: 'info_received',
    substatus: 'Label Created',
    description: `Authorized shipment booked via ${authorized.carrierName} (${authorized.serviceLevel})`,
    location: {
      city: sender.city,
      state: sender.state,
      country: sender.country,
      countryCode: sender.country,
      postalCode: sender.postalCode,
      rawLocation: [sender.city, sender.state, sender.country].filter(Boolean).join(', '),
    },
    timestamp: new Date(),
    isException: false,
  });

  return shipment;
}
