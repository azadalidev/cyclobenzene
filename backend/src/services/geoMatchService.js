import Courier from '../models/Courier.js';
import {
  ISO_COUNTRIES,
  detectCourierFromNumber,
  sanitizeTrackingNumber,
} from './courierDetector.js';

/**
 * Geo-Matching Service
 * Strictly avoids assuming origin or destination countries from tracking number format alone
 * UNLESS documented courier standards (such as UPU S10 postal codes) explicitly support it.
 */
export async function analyzeGeoMatch({
  trackingNumber = '',
  courierSlug = '',
  originCountryCode = '',
  destinationCountryCode = '',
  events = [],
}) {
  const cleanNumber = sanitizeTrackingNumber(trackingNumber);
  const detection = cleanNumber ? detectCourierFromNumber(cleanNumber) : null;

  let resolvedOrigin = String(originCountryCode || '').trim().toUpperCase();
  let resolvedDestination = String(destinationCountryCode || '').trim().toUpperCase();
  const evidence = [];

  if (resolvedOrigin && ISO_COUNTRIES[resolvedOrigin]) {
    evidence.push(`Origin country (${resolvedOrigin}) provided from shipment metadata.`);
  }

  if (resolvedDestination && ISO_COUNTRIES[resolvedDestination]) {
    evidence.push(`Destination country (${resolvedDestination}) provided from shipment metadata.`);
  }

  // Extract origin/destination from chronological tracking checkpoints if available
  if (Array.isArray(events) && events.length > 0) {
    const sorted = [...events].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    const firstWithCountry = sorted.find((e) => e.location?.countryCode);
    const lastWithCountry = [...sorted].reverse().find((e) => e.location?.countryCode);

    if (!resolvedOrigin && firstWithCountry?.location?.countryCode) {
      resolvedOrigin = firstWithCountry.location.countryCode.toUpperCase();
      evidence.push(
        `Origin country (${resolvedOrigin}) derived from earliest carrier scan checkpoint.`
      );
    }

    if (!resolvedDestination && lastWithCountry?.location?.countryCode) {
      const latestStatus = lastWithCountry.status;
      if (latestStatus === 'delivered' || latestStatus === 'out_for_delivery') {
        resolvedDestination = lastWithCountry.location.countryCode.toUpperCase();
        evidence.push(
          `Destination country (${resolvedDestination}) derived from delivery checkpoint.`
        );
      }
    }
  }

  // Only infer origin from tracking format when UPU S10 standard applies
  if (!resolvedOrigin && detection?.upuOriginCountry) {
    resolvedOrigin = detection.upuOriginCountry.code;
    evidence.push(
      `Origin country (${resolvedOrigin}) identified per documented UPU S10 international postal standard.`
    );
  } else if (cleanNumber && !resolvedOrigin && !detection?.upuOriginCountry) {
    evidence.push(
      'Tracking number format does not encode origin/destination countries under carrier documentation; shipment scan or address data is required.'
    );
  }

  // Determine corridor type
  let corridorType = 'undetermined';
  if (resolvedOrigin && resolvedDestination) {
    corridorType = resolvedOrigin === resolvedDestination ? 'domestic' : 'international';
  }

  // Match couriers that support this corridor & format
  const activeCouriers = await Courier.find({ isActive: true }).lean();
  const normalizedRequestedSlug = String(courierSlug || '').trim().toLowerCase();

  const scoredCouriers = activeCouriers
    .map((courier) => {
      let score = 0;
      const reasons = [];

      if (normalizedRequestedSlug && courier.slug === normalizedRequestedSlug) {
        score += 50;
        reasons.push('Selected courier');
      }

      if (detection?.candidates?.some((c) => c.slug === courier.slug)) {
        score += 40;
        reasons.push('Tracking number format matches documented carrier pattern');
      }

      const supportsGlobal =
        courier.countryCode === 'GLOBAL' ||
        (courier.supportedRegions || []).includes('Global');

      const supportsOrigin =
        !resolvedOrigin ||
        supportsGlobal ||
        (courier.supportedCountries || []).includes(resolvedOrigin) ||
        courier.countryCode === resolvedOrigin;

      const supportsDest =
        !resolvedDestination ||
        supportsGlobal ||
        (courier.supportedCountries || []).includes(resolvedDestination) ||
        courier.countryCode === resolvedDestination;

      if (resolvedOrigin && supportsOrigin) {
        score += 15;
        reasons.push(`Operates in origin (${resolvedOrigin})`);
      }
      if (resolvedDestination && supportsDest) {
        score += 15;
        reasons.push(`Operates in destination (${resolvedDestination})`);
      }
      if (corridorType === 'international' && supportsGlobal) {
        score += 10;
        reasons.push('Supports international cross-border workflows');
      }

      return {
        slug: courier.slug,
        name: courier.name,
        code: courier.code,
        supportedRegions: courier.supportedRegions,
        supportsShipmentCreation: courier.supportsShipmentCreation,
        score,
        reasons,
      };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return {
    trackingNumber: cleanNumber || null,
    origin: resolvedOrigin
      ? ISO_COUNTRIES[resolvedOrigin] || { code: resolvedOrigin, name: resolvedOrigin, region: 'Unknown' }
      : null,
    destination: resolvedDestination
      ? ISO_COUNTRIES[resolvedDestination] || {
          code: resolvedDestination,
          name: resolvedDestination,
          region: 'Unknown',
        }
      : null,
    corridorType,
    formatDetection: detection,
    suggestedCouriers: scoredCouriers,
    evidence,
    confidenceBasis: evidence.join(' '),
  };
}
