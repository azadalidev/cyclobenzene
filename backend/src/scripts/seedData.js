import env from '../config/env.js';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import Courier from '../models/Courier.js';

export const INITIAL_COURIERS = [
  {
    name: 'DHL Express',
    slug: 'dhl-express',
    code: 'DHL',
    countryCode: 'GLOBAL',
    supportedRegions: ['Global', 'Europe', 'North America', 'Asia-Pacific', 'Middle East'],
    supportedCountries: ['US', 'DE', 'GB', 'FR', 'SG', 'CN', 'AE', 'IN', 'AU', 'CA', 'JP'],
    website: 'https://www.dhl.com',
    trackingUrlTemplate: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={trackingNumber}',
    trackingNumberPatterns: ['^\\d{10}$', '^JD\\d{18}$'],
    patternConfidenceNote: '10-digit waybill or JD piece ID',
    providerMappings: { aftershipSlug: 'dhl', easypostCarrier: 'DHLExpress', directApiCode: 'dhl' },
    services: [
      { code: 'EXPRESS_WORLDWIDE', name: 'Express Worldwide', estimatedDays: '2-4 days', international: true },
      { code: 'EXPRESS_1200', name: 'Express 12:00', estimatedDays: '1-2 days', international: true },
    ],
    supportsShipmentCreation: true,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'FedEx',
    slug: 'fedex',
    code: 'FDX',
    countryCode: 'GLOBAL',
    supportedRegions: ['Global', 'North America', 'Europe', 'Asia-Pacific'],
    supportedCountries: ['US', 'CA', 'MX', 'GB', 'DE', 'SG', 'JP', 'AU', 'IN', 'CN'],
    website: 'https://www.fedex.com',
    trackingUrlTemplate: 'https://www.fedex.com/fedextrack/?trknbr={trackingNumber}',
    trackingNumberPatterns: ['^\\d{12}$', '^\\d{15}$', '^\\d{20}$'],
    patternConfidenceNote: '12, 15, or 20-digit numeric waybill',
    providerMappings: { aftershipSlug: 'fedex', easypostCarrier: 'FedEx', directApiCode: 'fedex' },
    services: [
      { code: 'INTERNATIONAL_PRIORITY', name: 'International Priority', estimatedDays: '1-3 days', international: true },
      { code: 'INTERNATIONAL_ECONOMY', name: 'International Economy', estimatedDays: '4-6 days', international: true },
      { code: 'FEDEX_GROUND', name: 'FedEx Ground', estimatedDays: '2-5 days', international: false },
    ],
    supportsShipmentCreation: true,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'UPS',
    slug: 'ups',
    code: 'UPS',
    countryCode: 'GLOBAL',
    supportedRegions: ['Global', 'North America', 'Europe', 'Asia-Pacific'],
    supportedCountries: ['US', 'CA', 'GB', 'DE', 'FR', 'NL', 'CN', 'HK', 'SG', 'AU'],
    website: 'https://www.ups.com',
    trackingUrlTemplate: 'https://www.ups.com/track?tracknum={trackingNumber}',
    trackingNumberPatterns: ['^1Z[0-9A-Z]{16}$'],
    patternConfidenceNote: '18-character 1Z alphanumeric format',
    providerMappings: { aftershipSlug: 'ups', easypostCarrier: 'UPS', directApiCode: 'ups' },
    services: [
      { code: 'WORLDWIDE_EXPRESS', name: 'UPS Worldwide Express', estimatedDays: '1-3 days', international: true },
      { code: 'WORLDWIDE_EXPEDITED', name: 'UPS Worldwide Expedited', estimatedDays: '3-5 days', international: true },
      { code: 'GROUND', name: 'UPS Ground', estimatedDays: '1-5 days', international: false },
    ],
    supportsShipmentCreation: true,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'USPS',
    slug: 'usps',
    code: 'USPS',
    countryCode: 'US',
    supportedRegions: ['North America', 'Global'],
    supportedCountries: ['US', 'CA', 'GB', 'DE', 'AU', 'JP', 'FR'],
    website: 'https://www.usps.com',
    trackingUrlTemplate: 'https://tools.usps.com/go/TrackConfirmAction?tLabels={trackingNumber}',
    trackingNumberPatterns: ['^(94|93|92|95)\\d{18,22}$', '^[A-Z]{2}\\d{9}US$'],
    patternConfidenceNote: 'IMpb 20–24 digit numeric or UPU S10 ending in US',
    supportsUpuCountrySuffix: true,
    providerMappings: { aftershipSlug: 'usps', easypostCarrier: 'USPS', directApiCode: 'usps' },
    services: [
      { code: 'PRIORITY_MAIL_INTL', name: 'Priority Mail International', estimatedDays: '6-10 days', international: true },
      { code: 'PRIORITY_MAIL', name: 'Priority Mail', estimatedDays: '1-3 days', international: false },
    ],
    supportsShipmentCreation: true,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'Royal Mail',
    slug: 'royal-mail',
    code: 'RM',
    countryCode: 'GB',
    supportedRegions: ['Europe', 'Global'],
    supportedCountries: ['GB', 'US', 'DE', 'FR', 'AU', 'CA', 'NL'],
    website: 'https://www.royalmail.com',
    trackingUrlTemplate: 'https://www.royalmail.com/track-your-item#/tracking-results/{trackingNumber}',
    trackingNumberPatterns: ['^[A-Z]{2}\\d{9}GB$'],
    patternConfidenceNote: 'UPU S10 international postal format ending in GB',
    supportsUpuCountrySuffix: true,
    providerMappings: { aftershipSlug: 'royal-mail', easypostCarrier: 'RoyalMail', directApiCode: '' },
    services: [
      { code: 'INTL_TRACKED', name: 'International Tracked', estimatedDays: '3-7 days', international: true },
    ],
    supportsShipmentCreation: false,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'Aramex',
    slug: 'aramex',
    code: 'ARX',
    countryCode: 'AE',
    supportedRegions: ['Middle East', 'Asia-Pacific', 'Europe', 'Africa'],
    supportedCountries: ['AE', 'SA', 'IN', 'PK', 'GB', 'US', 'ZA', 'AU'],
    website: 'https://www.aramex.com',
    trackingUrlTemplate: 'https://www.aramex.com/track/results?ShipmentNumber={trackingNumber}',
    trackingNumberPatterns: ['^3\\d{10}$'],
    patternConfidenceNote: '11-digit numeric waybill',
    providerMappings: { aftershipSlug: 'aramex', easypostCarrier: 'Aramex', directApiCode: '' },
    services: [
      { code: 'PRIORITY_PARCEL', name: 'Priority Parcel Express', estimatedDays: '2-5 days', international: true },
    ],
    supportsShipmentCreation: false,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'SF Express',
    slug: 'sf-express',
    code: 'SF',
    countryCode: 'CN',
    supportedRegions: ['Asia-Pacific', 'North America', 'Europe'],
    supportedCountries: ['CN', 'HK', 'SG', 'JP', 'KR', 'US', 'GB', 'DE', 'AU'],
    website: 'https://www.sf-international.com',
    trackingUrlTemplate: 'https://www.sf-international.com/us/en/dynamic_function/waybill/#search/bill-number/{trackingNumber}',
    trackingNumberPatterns: ['^SF\\d{13}$'],
    patternConfidenceNote: 'SF-prefixed 15-character waybill',
    providerMappings: { aftershipSlug: 'sf-express', easypostCarrier: 'SFExpress', directApiCode: '' },
    services: [
      { code: 'INTL_STANDARD', name: 'International Standard Express', estimatedDays: '3-6 days', international: true },
    ],
    supportsShipmentCreation: false,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'Maersk',
    slug: 'maersk',
    code: 'MAEU',
    countryCode: 'GLOBAL',
    supportedRegions: ['Global', 'Europe', 'Asia-Pacific', 'North America', 'Latin America'],
    supportedCountries: ['DE', 'NL', 'US', 'CN', 'SG', 'GB', 'BR', 'AE', 'IN'],
    website: 'https://www.maersk.com',
    trackingUrlTemplate: 'https://www.maersk.com/tracking/{trackingNumber}',
    trackingNumberPatterns: ['^[A-Z]{4}\\d{7}$'],
    patternConfidenceNote: 'ISO 6346 container/waybill format',
    providerMappings: { aftershipSlug: 'maersk', easypostCarrier: '', directApiCode: '' },
    services: [
      { code: 'OCEAN_FCL', name: 'Ocean Freight FCL', estimatedDays: '14-35 days', international: true },
    ],
    supportsShipmentCreation: false,
    isPopular: true,
    isActive: true,
  },
  {
    name: 'Canada Post',
    slug: 'canada-post',
    code: 'CP',
    countryCode: 'CA',
    supportedRegions: ['North America', 'Global'],
    supportedCountries: ['CA', 'US', 'GB', 'FR', 'DE', 'AU'],
    website: 'https://www.canadapost-postescanada.ca',
    trackingNumberPatterns: ['^[A-Z]{2}\\d{9}CA$', '^\\d{16}$'],
    supportsUpuCountrySuffix: true,
    providerMappings: { aftershipSlug: 'canada-post', easypostCarrier: 'CanadaPost', directApiCode: '' },
    services: [
      { code: 'XPRESSPOST_INTL', name: 'Xpresspost International', estimatedDays: '4-7 days', international: true },
    ],
    supportsShipmentCreation: true,
    isPopular: false,
    isActive: true,
  },
  {
    name: 'Australia Post',
    slug: 'australia-post',
    code: 'AUSP',
    countryCode: 'AU',
    supportedRegions: ['Asia-Pacific', 'Global'],
    supportedCountries: ['AU', 'NZ', 'US', 'GB', 'SG', 'JP'],
    website: 'https://auspost.com.au',
    trackingNumberPatterns: ['^[A-Z]{2}\\d{9}AU$'],
    supportsUpuCountrySuffix: true,
    providerMappings: { aftershipSlug: 'australia-post', easypostCarrier: 'AustraliaPost', directApiCode: '' },
    services: [
      { code: 'INTL_EXPRESS', name: 'International Express', estimatedDays: '2-5 days', international: true },
    ],
    supportsShipmentCreation: false,
    isPopular: false,
    isActive: true,
  },
];

export async function seedInitialData({ silent = false } = {}) {
  // Seed couriers idempotently
  for (const courier of INITIAL_COURIERS) {
    await Courier.findOneAndUpdate(
      { slug: courier.slug },
      { $setOnInsert: courier },
      { upsert: true, new: true }
    );
  }

  // Ensure default admin account exists
  const adminEmail = env.seedAdminEmail.toLowerCase().trim();
  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'Trackora Administrator',
      email: adminEmail,
      password: env.seedAdminPassword,
      role: 'admin',
      company: 'Trackora Logistics Inc.',
      country: 'US',
      isActive: true,
    });
  }

  await Admin.findOneAndUpdate(
    { user: adminUser._id },
    {
      $setOnInsert: {
        user: adminUser._id,
        adminLevel: 'super_admin',
        permissions: {
          manageUsers: true,
          manageShipments: true,
          manageCouriers: true,
          manageApiConfigs: true,
          viewLogs: true,
        },
      },
    },
    { upsert: true }
  );

  if (!silent) {
    console.log(`[Seed] Verified ${INITIAL_COURIERS.length} international couriers and admin (${adminEmail})`);
  }
}
