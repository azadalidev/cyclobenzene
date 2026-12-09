import BaseProvider from './BaseProvider.js';
import { detectCourierFromNumber } from '../courierDetector.js';

/**
 * DemoProvider returns strictly labeled DEMONSTRATION tracking data ONLY when
 * no live carrier API (AfterShip, EasyPost, or Direct Courier API) is configured.
 * Every response carries `isDemonstrationData: true` and an explicit notice so
 * demonstration data is never mistaken for live carrier data.
 */
const DEMO_SCENARIOS = {
  'TRK-DEMO-1001': {
    courierSlug: 'dhl-express',
    courierName: 'DHL Express',
    serviceLevel: 'Express Worldwide',
    status: 'in_transit',
    statusMessage: 'In transit through international sorting hub (Demonstration)',
    origin: { city: 'Frankfurt', country: 'Germany', countryCode: 'DE' },
    destination: { city: 'New York', state: 'NY', country: 'United States', countryCode: 'US' },
    daysFromNowEta: 2,
    isException: false,
    events: [
      {
        status: 'in_transit',
        substatus: 'Arrived at Sort Facility',
        description: 'Arrived at DHL Gateway Facility — New York JFK',
        location: { city: 'New York', state: 'NY', country: 'United States', countryCode: 'US', rawLocation: 'New York, NY, US' },
        hoursAgo: 4,
      },
      {
        status: 'in_transit',
        substatus: 'Customs Cleared',
        description: 'International customs clearance completed',
        location: { city: 'New York', state: 'NY', country: 'United States', countryCode: 'US', rawLocation: 'New York, NY, US' },
        hoursAgo: 11,
      },
      {
        status: 'in_transit',
        substatus: 'Departed Origin Hub',
        description: 'Departed DHL International Hub — Leipzig / Frankfurt',
        location: { city: 'Frankfurt', country: 'Germany', countryCode: 'DE', rawLocation: 'Frankfurt, DE' },
        hoursAgo: 26,
      },
      {
        status: 'info_received',
        substatus: 'Shipment Picked Up',
        description: 'Shipment picked up from shipper facility',
        location: { city: 'Frankfurt', country: 'Germany', countryCode: 'DE', rawLocation: 'Frankfurt, DE' },
        hoursAgo: 44,
      },
    ],
  },
  'TRK-DEMO-2002': {
    courierSlug: 'fedex',
    courierName: 'FedEx',
    serviceLevel: 'International Priority',
    status: 'delivered',
    statusMessage: 'Delivered — Signed by reception desk (Demonstration)',
    origin: { city: 'Singapore', country: 'Singapore', countryCode: 'SG' },
    destination: { city: 'London', country: 'United Kingdom', countryCode: 'GB' },
    daysFromNowEta: 0,
    deliveredHoursAgo: 6,
    signedBy: 'M. Patel (Front Desk)',
    isException: false,
    events: [
      {
        status: 'delivered',
        substatus: 'Delivered',
        description: 'Delivered to recipient address — Signed by M. Patel',
        location: { city: 'London', country: 'United Kingdom', countryCode: 'GB', rawLocation: 'London, GB' },
        hoursAgo: 6,
      },
      {
        status: 'out_for_delivery',
        substatus: 'On FedEx Vehicle',
        description: 'On FedEx vehicle for final delivery',
        location: { city: 'London', country: 'United Kingdom', countryCode: 'GB', rawLocation: 'London, GB' },
        hoursAgo: 11,
      },
      {
        status: 'in_transit',
        substatus: 'Arrived at Local Hub',
        description: 'Arrived at London Stansted Distribution Center',
        location: { city: 'London', country: 'United Kingdom', countryCode: 'GB', rawLocation: 'London, GB' },
        hoursAgo: 20,
      },
      {
        status: 'info_received',
        substatus: 'Picked Up',
        description: 'Picked up at Singapore Changi Logistics Park',
        location: { city: 'Singapore', country: 'Singapore', countryCode: 'SG', rawLocation: 'Singapore, SG' },
        hoursAgo: 58,
      },
    ],
  },
  'TRK-DEMO-3003': {
    courierSlug: 'ups',
    courierName: 'UPS',
    serviceLevel: 'UPS Worldwide Expedited',
    status: 'delayed',
    statusMessage: 'Customs documentation inspection in progress (Demonstration)',
    origin: { city: 'Shenzhen', country: 'China', countryCode: 'CN' },
    destination: { city: 'Toronto', state: 'ON', country: 'Canada', countryCode: 'CA' },
    daysFromNowEta: 4,
    isException: true,
    exceptionReason: 'Customs brokerage hold — commercial invoice review (Demonstration)',
    events: [
      {
        status: 'delayed',
        substatus: 'Customs Hold',
        description: 'Held at customs brokerage pending commercial invoice verification',
        location: { city: 'Vancouver', state: 'BC', country: 'Canada', countryCode: 'CA', rawLocation: 'Vancouver, BC, CA' },
        hoursAgo: 5,
        isException: true,
      },
      {
        status: 'in_transit',
        substatus: 'Import Scan',
        description: 'Arrived at Canada Gateway Import Facility',
        location: { city: 'Vancouver', state: 'BC', country: 'Canada', countryCode: 'CA', rawLocation: 'Vancouver, BC, CA' },
        hoursAgo: 16,
      },
      {
        status: 'in_transit',
        substatus: 'Export Scan',
        description: 'Departed Shenzhen International Air Hub',
        location: { city: 'Shenzhen', country: 'China', countryCode: 'CN', rawLocation: 'Shenzhen, CN' },
        hoursAgo: 42,
      },
    ],
  },
  'RR123456789GB': {
    courierSlug: 'royal-mail',
    courierName: 'Royal Mail',
    serviceLevel: 'International Tracked (UPU S10)',
    status: 'out_for_delivery',
    statusMessage: 'Out for delivery with destination postal carrier (Demonstration)',
    origin: { city: 'Manchester', country: 'United Kingdom', countryCode: 'GB' },
    destination: { city: 'Sydney', state: 'NSW', country: 'Australia', countryCode: 'AU' },
    daysFromNowEta: 0,
    isException: false,
    events: [
      {
        status: 'out_for_delivery',
        substatus: 'Out for Delivery',
        description: 'With local delivery officer — Sydney CBD',
        location: { city: 'Sydney', state: 'NSW', country: 'Australia', countryCode: 'AU', rawLocation: 'Sydney, NSW, AU' },
        hoursAgo: 2,
      },
      {
        status: 'in_transit',
        substatus: 'Arrived Destination Country',
        description: 'Cleared Australian Border Force & arrived Sydney Mail Centre',
        location: { city: 'Sydney', state: 'NSW', country: 'Australia', countryCode: 'AU', rawLocation: 'Sydney, NSW, AU' },
        hoursAgo: 22,
      },
      {
        status: 'info_received',
        substatus: 'Dispatched Overseas',
        description: 'Leaving the UK via Heathrow Worldwide Distribution Centre',
        location: { city: 'London', country: 'United Kingdom', countryCode: 'GB', rawLocation: 'London, GB' },
        hoursAgo: 96,
      },
    ],
  },
};

export const DEMO_TRACKING_CATALOG = Object.keys(DEMO_SCENARIOS);

export default class DemoProvider extends BaseProvider {
  constructor(enabled = true) {
    super('demonstration');
    this.enabled = enabled;
  }

  isConfigured() {
    return this.enabled;
  }

  async track(trackingNumber, courierSlug) {
    const now = Date.now();
    const scenario = DEMO_SCENARIOS[trackingNumber];

    if (scenario) {
      return {
        trackingNumber,
        courierSlug: courierSlug || scenario.courierSlug,
        courierName: scenario.courierName,
        serviceLevel: scenario.serviceLevel,
        status: scenario.status,
        statusMessage: scenario.statusMessage,
        origin: scenario.origin,
        destination: scenario.destination,
        estimatedDelivery:
          scenario.daysFromNowEta !== null
            ? new Date(now + scenario.daysFromNowEta * 24 * 60 * 60 * 1000)
            : null,
        deliveredAt: scenario.deliveredHoursAgo
          ? new Date(now - scenario.deliveredHoursAgo * 60 * 60 * 1000)
          : null,
        signedBy: scenario.signedBy || '',
        isException: Boolean(scenario.isException),
        exceptionReason: scenario.exceptionReason || '',
        dataSource: 'demonstration',
        isDemonstrationData: true,
        demonstrationNotice:
          'Demonstration data shown because no live tracking provider API key (AfterShip, EasyPost, or Direct Courier API) is currently active.',
        events: scenario.events.map((e, idx) => ({
          status: e.status,
          substatus: e.substatus,
          description: e.description,
          location: e.location,
          timestamp: new Date(now - e.hoursAgo * 60 * 60 * 1000),
          isException: Boolean(e.isException),
          providerEventId: `demo-${trackingNumber}-${idx}`,
        })),
      };
    }

    // For non-catalog tracking numbers when no live API is configured, do NOT fabricate fake scans!
    const detected = detectCourierFromNumber(trackingNumber);
    const matchedCourier = detected.primaryMatch;

    return {
      trackingNumber,
      courierSlug: courierSlug || matchedCourier?.slug || 'unknown',
      courierName: matchedCourier?.name || (courierSlug ? courierSlug.toUpperCase() : 'Unidentified Carrier'),
      serviceLevel: 'Live carrier connection required',
      status: 'pending',
      statusMessage:
        'No live courier API key is configured. Connect AfterShip, EasyPost, or a Direct Courier API in Admin Settings to fetch real-time carrier scans, or test with sample IDs (TRK-DEMO-1001, TRK-DEMO-2002, TRK-DEMO-3003, RR123456789GB).',
      origin: detected.upuOriginCountry
        ? {
            city: '',
            country: detected.upuOriginCountry.name,
            countryCode: detected.upuOriginCountry.code,
          }
        : { city: '', country: '', countryCode: '' },
      destination: { city: '', country: '', countryCode: '' },
      estimatedDelivery: null,
      deliveredAt: null,
      signedBy: '',
      isException: false,
      exceptionReason: '',
      dataSource: 'demonstration',
      isDemonstrationData: true,
      demonstrationNotice:
        'Trackora never fabricates carrier events. Configure a live tracking provider API key in Admin → API Configuration for live scans, or try one of the labeled demonstration tracking numbers.',
      events: [],
    };
  }
}
