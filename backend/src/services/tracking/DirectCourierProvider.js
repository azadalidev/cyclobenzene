import axios from 'axios';
import BaseProvider from './BaseProvider.js';

/**
 * DirectCourierProvider provides the adapter architecture for direct carrier APIs
 * (DHL Shipment Tracking Unified API, FedEx Track API v1, UPS Track API v1).
 */
export default class DirectCourierProvider extends BaseProvider {
  constructor(credentials = {}) {
    super('direct_api');
    this.dhlApiKey = credentials.dhlApiKey || '';
    this.fedexClientId = credentials.fedexClientId || '';
    this.fedexClientSecret = credentials.fedexClientSecret || '';
    this.upsClientId = credentials.upsClientId || '';
    this.upsClientSecret = credentials.upsClientSecret || '';
  }

  isConfiguredFor(courierSlug) {
    if (courierSlug === 'dhl-express' || courierSlug === 'dhl-ecommerce') {
      return Boolean(this.dhlApiKey);
    }
    if (courierSlug === 'fedex') {
      return Boolean(this.fedexClientId && this.fedexClientSecret);
    }
    if (courierSlug === 'ups') {
      return Boolean(this.upsClientId && this.upsClientSecret);
    }
    return false;
  }

  isConfigured() {
    return Boolean(
      this.dhlApiKey ||
        (this.fedexClientId && this.fedexClientSecret) ||
        (this.upsClientId && this.upsClientSecret)
    );
  }

  async track(trackingNumber, courierSlug) {
    if (
      (courierSlug === 'dhl-express' || courierSlug === 'dhl-ecommerce') &&
      this.dhlApiKey
    ) {
      return this._trackDhl(trackingNumber);
    }

    throw new Error(
      `Direct courier API credentials are not configured for "${courierSlug || 'carrier'}".`
    );
  }

  async _trackDhl(trackingNumber) {
    const res = await axios.get('https://api-eu.dhl.com/track/shipments', {
      params: { trackingNumber },
      headers: { 'DHL-API-Key': this.dhlApiKey },
      timeout: 12000,
    });

    const shipment = res.data?.shipments?.[0];
    if (!shipment) {
      throw new Error('DHL API returned no shipment for the supplied tracking number.');
    }

    const statusCode = (shipment.status?.statusCode || '').toLowerCase();
    const statusMap = {
      'pre-transit': 'info_received',
      transit: 'in_transit',
      delivered: 'delivered',
      failure: 'exception',
      unknown: 'pending',
    };

    const events = (shipment.events || []).map((ev) => ({
      status: statusMap[(ev.statusCode || '').toLowerCase()] || 'in_transit',
      substatus: ev.status || '',
      description: ev.description || 'DHL scan checkpoint',
      location: {
        city: ev.location?.address?.addressLocality || '',
        countryCode: ev.location?.address?.countryCode || '',
        country: ev.location?.address?.countryCode || '',
        rawLocation: ev.location?.address?.addressLocality || '',
      },
      timestamp: ev.timestamp ? new Date(ev.timestamp) : new Date(),
      isException: (ev.statusCode || '').toLowerCase() === 'failure',
    }));

    return {
      trackingNumber: shipment.id || trackingNumber,
      courierSlug: 'dhl-express',
      courierName: 'DHL Express',
      serviceLevel: shipment.service || 'DHL Express',
      status: statusMap[statusCode] || 'in_transit',
      statusMessage: shipment.status?.description || 'Updated via DHL Direct API',
      origin: {
        city: shipment.origin?.address?.addressLocality || '',
        countryCode: shipment.origin?.address?.countryCode || '',
        country: shipment.origin?.address?.countryCode || '',
      },
      destination: {
        city: shipment.destination?.address?.addressLocality || '',
        countryCode: shipment.destination?.address?.countryCode || '',
        country: shipment.destination?.address?.countryCode || '',
      },
      estimatedDelivery: shipment.estimatedTimeOfDelivery
        ? new Date(shipment.estimatedTimeOfDelivery)
        : null,
      deliveredAt: statusCode === 'delivered' && events[0] ? events[0].timestamp : null,
      signedBy: '',
      isException: statusCode === 'failure',
      exceptionReason: statusCode === 'failure' ? shipment.status?.description || '' : '',
      dataSource: 'direct_api',
      isDemonstrationData: false,
      events,
    };
  }
}
