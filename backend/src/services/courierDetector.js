// Documented carrier tracking number format rules.
// Note: Tracking formats can overlap across carriers; detection returns ranked candidates with confidence notes.

export const ISO_COUNTRIES = {
  US: { code: 'US', name: 'United States', region: 'North America' },
  CA: { code: 'CA', name: 'Canada', region: 'North America' },
  MX: { code: 'MX', name: 'Mexico', region: 'North America' },
  GB: { code: 'GB', name: 'United Kingdom', region: 'Europe' },
  DE: { code: 'DE', name: 'Germany', region: 'Europe' },
  FR: { code: 'FR', name: 'France', region: 'Europe' },
  NL: { code: 'NL', name: 'Netherlands', region: 'Europe' },
  ES: { code: 'ES', name: 'Spain', region: 'Europe' },
  IT: { code: 'IT', name: 'Italy', region: 'Europe' },
  CH: { code: 'CH', name: 'Switzerland', region: 'Europe' },
  SE: { code: 'SE', name: 'Sweden', region: 'Europe' },
  AE: { code: 'AE', name: 'United Arab Emirates', region: 'Middle East' },
  SA: { code: 'SA', name: 'Saudi Arabia', region: 'Middle East' },
  IN: { code: 'IN', name: 'India', region: 'Asia-Pacific' },
  CN: { code: 'CN', name: 'China', region: 'Asia-Pacific' },
  HK: { code: 'HK', name: 'Hong Kong', region: 'Asia-Pacific' },
  SG: { code: 'SG', name: 'Singapore', region: 'Asia-Pacific' },
  JP: { code: 'JP', name: 'Japan', region: 'Asia-Pacific' },
  KR: { code: 'KR', name: 'South Korea', region: 'Asia-Pacific' },
  AU: { code: 'AU', name: 'Australia', region: 'Asia-Pacific' },
  NZ: { code: 'NZ', name: 'New Zealand', region: 'Asia-Pacific' },
  BR: { code: 'BR', name: 'Brazil', region: 'Latin America' },
  ZA: { code: 'ZA', name: 'South Africa', region: 'Africa' },
  PK: { code: 'PK', name: 'Pakistan', region: 'Asia-Pacific' },
};

const UPU_POSTAL_OPERATORS = {
  GB: { slug: 'royal-mail', name: 'Royal Mail' },
  US: { slug: 'usps', name: 'USPS' },
  CN: { slug: 'china-post', name: 'China Post' },
  DE: { slug: 'dhl-ecommerce', name: 'DHL Paket / Deutsche Post' },
  JP: { slug: 'japan-post', name: 'Japan Post' },
  AU: { slug: 'australia-post', name: 'Australia Post' },
  CA: { slug: 'canada-post', name: 'Canada Post' },
  FR: { slug: 'la-poste', name: 'La Poste' },
  SG: { slug: 'singpost', name: 'Singapore Post' },
  IN: { slug: 'india-post', name: 'India Post' },
};

const FORMAT_RULES = [
  {
    slug: 'ups',
    name: 'UPS',
    regex: /^1Z[0-9A-Z]{16}$/i,
    confidence: 'high',
    note: 'Matches standard UPS 18-character 1Z tracking format.',
    encodesOriginCountry: false,
  },
  {
    slug: 'usps',
    name: 'USPS',
    regex: /^(94|93|92|95)\d{18,22}$/,
    confidence: 'high',
    note: 'Matches USPS Intelligent Mail Package Barcode (IMpb) numeric prefix.',
    encodesOriginCountry: false,
  },
  {
    slug: 'dhl-express',
    name: 'DHL Express',
    regex: /^(JD\d{18}|\d{10})$/i,
    confidence: 'medium',
    note: 'Matches DHL Express 10-digit waybill or JD piece ID format.',
    encodesOriginCountry: false,
  },
  {
    slug: 'fedex',
    name: 'FedEx',
    regex: /^(\d{12}|\d{15}|\d{20}|\d{22})$/,
    confidence: 'medium',
    note: 'Matches FedEx Express/Ground 12, 15, 20, or 22-digit format.',
    encodesOriginCountry: false,
  },
  {
    slug: 'sf-express',
    name: 'SF Express',
    regex: /^SF\d{13}$/i,
    confidence: 'high',
    note: 'Matches SF Express SF-prefixed 15-character international waybill.',
    encodesOriginCountry: false,
  },
  {
    slug: 'aramex',
    name: 'Aramex',
    regex: /^3\d{10}$/,
    confidence: 'medium',
    note: 'Matches Aramex 11-digit waybill pattern.',
    encodesOriginCountry: false,
  },
  {
    slug: 'maersk',
    name: 'Maersk',
    regex: /^[A-Z]{4}\d{7}$/i,
    confidence: 'medium',
    note: 'Matches ISO 6346 container/waybill format (4-letter owner code + 7 digits).',
    encodesOriginCountry: false,
  },
];

export function sanitizeTrackingNumber(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
}

export function detectCourierFromNumber(rawTrackingNumber) {
  const trackingNumber = sanitizeTrackingNumber(rawTrackingNumber);
  if (!trackingNumber || trackingNumber.length < 6) {
    return {
      trackingNumber,
      detected: false,
      primaryMatch: null,
      candidates: [],
      upuOriginCountry: null,
    };
  }

  const candidates = [];

  // Check Universal Postal Union (UPU) S10 standard: 2 letters + 9 digits + 2-letter ISO country code
  // Documented standard: trailing 2 letters designate the originating postal operator's country.
  const upuMatch = trackingNumber.match(/^[A-Z]{2}\d{9}([A-Z]{2})$/);
  let upuOriginCountry = null;

  if (upuMatch) {
    const countryCode = upuMatch[1];
    if (ISO_COUNTRIES[countryCode]) {
      upuOriginCountry = ISO_COUNTRIES[countryCode];
      const operator = UPU_POSTAL_OPERATORS[countryCode] || {
        slug: 'international-post',
        name: `${ISO_COUNTRIES[countryCode].name} Postal Service`,
      };
      candidates.push({
        slug: operator.slug,
        name: operator.name,
        confidence: 'high',
        note: `Matches UPU S10 international postal standard; trailing code "${countryCode}" officially identifies the originating postal operator (${ISO_COUNTRIES[countryCode].name}).`,
        encodesOriginCountry: true,
        originCountryCode: countryCode,
      });
    }
  }

  for (const rule of FORMAT_RULES) {
    if (rule.regex.test(trackingNumber)) {
      candidates.push({
        slug: rule.slug,
        name: rule.name,
        confidence: rule.confidence,
        note: rule.note,
        encodesOriginCountry: false,
        originCountryCode: null,
      });
    }
  }

  return {
    trackingNumber,
    detected: candidates.length > 0,
    primaryMatch: candidates[0] || null,
    candidates,
    upuOriginCountry,
  };
}
