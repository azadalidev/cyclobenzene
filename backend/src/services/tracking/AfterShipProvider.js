import axios from 'axios';
import BaseProvider from './BaseProvider.js';

function normalizeAfterShipStatus(tag = '') {
  const map = {
    Pending: 'pending',
    InfoReceived: 'info_received',
    InTransit: 'in_transit',
    OutForDelivery: 'out_for_delivery',
    AttemptFail: 'failed_attempt',
    Delivered: 'delivered',
    AvailableForPickup: 'out_for_delivery',
    Exception: 'exception',
    Expired: 'expired',
  };
  return map[tag] || 'in_transit';
}

export default class AfterShipProvider extends BaseProvider {
  constructor(apiKey, baseUrl = 'https://api.aftership.com/tracking/2024-07') {
    super('aftership');
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey.trim());
  }

  async track(trackingNumber, courierSlug) {
    if (!this.isConfigured()) {
      throw new Error('AfterShip API key is not configured.');
    }

    const client = axios.create({
      baseURL: this.baseUrl,
      timeout: 12000,
      headers: {
        'as-api-key': this.apiKey,
        'Content-Type': 'application/json',
      },
    });

    // Try fetching existing tracking or creating one
    let tracking = null;
    try {
      const res = await client.get('/trackings', {
        params: {
          tracking_numbers: trackingNumber,
          ...(courierSlug ? { slug: courierSlug } : {}),
        },
      });
      tracking = res.data?.data?.trackings?.[0] || null;
    } catch (err) {
      if (err.response?.status !== 404) {
        throw new Error(
          `AfterShip API error: ${err.response?.data?.meta?.message || err.message}`
        );
      }
    }

    if (!tracking) {
      const createRes = await client.post('/trackings', {
        tracking: {
          tracking_number: trackingNumber,
          ...(courierSlug ? { slug: courierSlug } : {}),
        },
      });
      tracking = createRes.data?.data?.tracking;
    }

    if (!tracking) {
      throw new Error('Tracking record was not returned by AfterShip.');
    }

    const status = normalizeAfterShipStatus(tracking.tag);
    const checkpoints = (tracking.checkpoints || []).map((cp) => ({
      status: normalizeAfterShipStatus(cp.tag),
      substatus: cp.subtag_message || '',
      description: cp.message || 'Carrier scan event',
      location: {
        city: cp.city || '',
        state: cp.state || '',
        country: cp.country_name || '',
        countryCode: (cp.country_iso3 || '').slice(0, 2).toUpperCase(),
        postalCode: cp.zip || '',
        rawLocation: cp.location || [cp.city, cp.state, cp.country_name].filter(Boolean).join(', '),
      },
      timestamp: cp.checkpoint_time ? new Date(cp.checkpoint_time) : new Date(),
      isException: cp.tag === 'Exception' || cp.tag === 'AttemptFail',
      providerEventId: cp.slug ? `${cp.slug}-${cp.checkpoint_time}` : '',
    }));

    return {
      trackingNumber: tracking.tracking_number,
      courierSlug: tracking.slug || courierSlug || 'unknown',
      courierName: tracking.slug?.toUpperCase() || 'Carrier',
      serviceLevel: tracking.shipment_type || '',
      status,
      statusMessage: tracking.subtag_message || tracking.tag || 'Updated via AfterShip',
      origin: {
        city: '',
        country: tracking.origin_country_iso3 || '',
        countryCode: (tracking.origin_country_iso3 || '').slice(0, 2).toUpperCase(),
      },
      destination: {
        city: '',
        country: tracking.destination_country_iso3 || '',
        countryCode: (tracking.destination_country_iso3 || '').slice(0, 2).toUpperCase(),
      },
      estimatedDelivery: tracking.expected_delivery ? new Date(tracking.expected_delivery) : null,
      deliveredAt: status === 'delivered' && checkpoints[0] ? checkpoints[0].timestamp : null,
      signedBy: tracking.signed_by || '',
      isException: status === 'exception' || status === 'failed_attempt',
      exceptionReason: status === 'exception' ? tracking.subtag_message || 'Carrier exception' : '',
      dataSource: 'aftership',
      isDemonstrationData: false,
      events: checkpoints,
    };
  }
}
