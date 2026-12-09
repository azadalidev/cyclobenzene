import axios from 'axios';
import BaseProvider from './BaseProvider.js';

function normalizeEasyPostStatus(status = '') {
  const map = {
    unknown: 'pending',
    pre_transit: 'info_received',
    in_transit: 'in_transit',
    out_for_delivery: 'out_for_delivery',
    delivered: 'delivered',
    available_for_pickup: 'out_for_delivery',
    return_to_sender: 'exception',
    failure: 'exception',
    cancelled: 'exception',
    error: 'exception',
  };
  return map[status] || 'in_transit';
}

export default class EasyPostProvider extends BaseProvider {
  constructor(apiKey, baseUrl = 'https://api.easypost.com/v2') {
    super('easypost');
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey.trim());
  }

  _client() {
    const auth = Buffer.from(`${this.apiKey}:`).toString('base64');
    return axios.create({
      baseURL: this.baseUrl,
      timeout: 15000,
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async track(trackingNumber, carrierCode) {
    if (!this.isConfigured()) {
      throw new Error('EasyPost API key is not configured.');
    }

    const res = await this._client().post('/trackers', {
      tracker: {
        tracking_code: trackingNumber,
        ...(carrierCode ? { carrier: carrierCode } : {}),
      },
    });

    const tracker = res.data;
    const status = normalizeEasyPostStatus(tracker.status);
    const details = (tracker.tracking_details || []).map((d) => ({
      status: normalizeEasyPostStatus(d.status),
      substatus: d.status_detail || '',
      description: d.message || 'Carrier checkpoint',
      location: {
        city: d.tracking_location?.city || '',
        state: d.tracking_location?.state || '',
        country: d.tracking_location?.country || '',
        countryCode: (d.tracking_location?.country || '').slice(0, 2).toUpperCase(),
        postalCode: d.tracking_location?.zip || '',
        rawLocation: [
          d.tracking_location?.city,
          d.tracking_location?.state,
          d.tracking_location?.country,
        ]
          .filter(Boolean)
          .join(', '),
      },
      timestamp: d.datetime ? new Date(d.datetime) : new Date(),
      isException: ['failure', 'return_to_sender', 'error'].includes(d.status),
      providerEventId: `${tracker.id}-${d.datetime}`,
    }));

    return {
      trackingNumber: tracker.tracking_code,
      courierSlug: (tracker.carrier || carrierCode || 'unknown').toLowerCase(),
      courierName: tracker.carrier || 'Carrier',
      serviceLevel: tracker.carrier_detail?.service || '',
      status,
      statusMessage: tracker.status_detail || tracker.status || 'Updated via EasyPost',
      origin: {
        city: tracker.carrier_detail?.origin_location || '',
        country: '',
        countryCode: '',
      },
      destination: {
        city: tracker.carrier_detail?.destination_location || '',
        country: '',
        countryCode: '',
      },
      estimatedDelivery: tracker.est_delivery_date ? new Date(tracker.est_delivery_date) : null,
      deliveredAt: status === 'delivered' && details.length ? details[details.length - 1].timestamp : null,
      signedBy: tracker.signed_by || '',
      isException: status === 'exception',
      exceptionReason: status === 'exception' ? tracker.status_detail || 'Carrier exception' : '',
      dataSource: 'easypost',
      isDemonstrationData: false,
      events: details.reverse(),
    };
  }

  /**
   * Authorized Shipment Creation via EasyPost API.
   * Retrieves an authentic carrier tracking number and shipping label.
   */
  async createAuthorizedShipment({ sender, receiver, parcel, carrierName, serviceName }) {
    if (!this.isConfigured()) {
      throw new Error('EasyPost API key is not configured for authorized shipment creation.');
    }

    const weightOz =
      parcel.weightUnit === 'kg'
        ? Number(parcel.weight) * 35.274
        : parcel.weightUnit === 'lb'
        ? Number(parcel.weight) * 16
        : parcel.weightUnit === 'g'
        ? Number(parcel.weight) * 0.035274
        : Number(parcel.weight);

    const toInches = (val) => (parcel.dimensionUnit === 'cm' ? Number(val) / 2.54 : Number(val));

    const createRes = await this._client().post('/shipments', {
      shipment: {
        from_address: {
          name: sender.name,
          company: sender.company,
          street1: sender.street1,
          street2: sender.street2,
          city: sender.city,
          state: sender.state,
          zip: sender.postalCode,
          country: sender.country,
          phone: sender.phone,
          email: sender.email,
        },
        to_address: {
          name: receiver.name,
          company: receiver.company,
          street1: receiver.street1,
          street2: receiver.street2,
          city: receiver.city,
          state: receiver.state,
          zip: receiver.postalCode,
          country: receiver.country,
          phone: receiver.phone,
          email: receiver.email,
        },
        parcel: {
          length: Math.max(1, Number(toInches(parcel.length || 10).toFixed(2))),
          width: Math.max(1, Number(toInches(parcel.width || 10).toFixed(2))),
          height: Math.max(1, Number(toInches(parcel.height || 5).toFixed(2))),
          weight: Math.max(1, Number(weightOz.toFixed(2))),
        },
      },
    });

    const epShipment = createRes.data;
    const rates = epShipment.rates || [];
    if (rates.length === 0) {
      throw new Error(
        'No carrier rates were returned by EasyPost for the provided origin, destination, and parcel dimensions.'
      );
    }

    // Match requested carrier/service or select lowest available authorized rate
    const matchedRate =
      rates.find(
        (r) =>
          (!carrierName || r.carrier?.toLowerCase().includes(carrierName.toLowerCase())) &&
          (!serviceName || r.service?.toLowerCase().includes(serviceName.toLowerCase()))
      ) ||
      rates.sort((a, b) => parseFloat(a.rate) - parseFloat(b.rate))[0];

    const buyRes = await this._client().post(`/shipments/${epShipment.id}/buy`, {
      rate: { id: matchedRate.id },
    });

    const purchased = buyRes.data;

    return {
      provider: 'easypost',
      providerShipmentId: purchased.id,
      trackingNumber: purchased.tracking_code,
      carrierName: matchedRate.carrier,
      serviceLevel: matchedRate.service,
      labelUrl: purchased.postage_label?.label_url || '',
      shippingRate: {
        amount: parseFloat(matchedRate.rate),
        currency: matchedRate.currency || 'USD',
      },
      estimatedDelivery: purchased.tracker?.est_delivery_date
        ? new Date(purchased.tracker.est_delivery_date)
        : null,
    };
  }
}
