import { analyzeGeoMatch } from '../services/geoMatchService.js';
import { ISO_COUNTRIES } from '../services/courierDetector.js';

export async function geoMatchHandler(req, res, next) {
  try {
    const {
      trackingNumber = '',
      courierSlug = '',
      originCountryCode = '',
      destinationCountryCode = '',
    } = req.body;

    const analysis = await analyzeGeoMatch({
      trackingNumber,
      courierSlug,
      originCountryCode,
      destinationCountryCode,
    });

    return res.json({
      success: true,
      analysis,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listCountries(_req, res) {
  return res.json({
    success: true,
    countries: Object.values(ISO_COUNTRIES).sort((a, b) => a.name.localeCompare(b.name)),
  });
}
