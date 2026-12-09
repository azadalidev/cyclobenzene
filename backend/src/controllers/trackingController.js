import TrackingRequest from '../models/TrackingRequest.js';
import { trackShipment } from '../services/tracking/trackingOrchestrator.js';
import {
  detectCourierFromNumber,
  sanitizeTrackingNumber,
} from '../services/courierDetector.js';
import { DEMO_TRACKING_CATALOG } from '../services/tracking/DemoProvider.js';

export async function trackShipmentsHandler(req, res, next) {
  try {
    const { trackingNumbers, trackingNumber, courierSlug = '' } = req.body;

    let rawList = [];
    if (Array.isArray(trackingNumbers)) {
      rawList = trackingNumbers;
    } else if (typeof trackingNumbers === 'string') {
      rawList = trackingNumbers.split(/[\n,;]+/);
    } else if (trackingNumber) {
      rawList = String(trackingNumber).split(/[\n,;]+/);
    }

    const cleaned = [...new Set(rawList.map(sanitizeTrackingNumber).filter(Boolean))].slice(0, 20);

    if (!cleaned.length) {
      return res.status(400).json({
        success: false,
        message: 'Please enter at least one tracking number.',
      });
    }

    const results = await Promise.all(
      cleaned.map(async (num) => {
        try {
          const data = await trackShipment({
            trackingNumber: num,
            courierSlug,
            userId: req.user?._id || null,
            createdVia: 'tracked',
            persist: Boolean(req.user?._id),
          });
          res.locals.trackingProvider = data.dataSource;
          return { success: true, ...data };
        } catch (err) {
          return {
            success: false,
            trackingNumber: num,
            error: err.message || 'Unable to track this shipment.',
          };
        }
      })
    );

    const successCount = results.filter((r) => r.success).length;
    const failedCount = results.length - successCount;

    // Record tracking request analytics
    TrackingRequest.create({
      user: req.user?._id || null,
      requestType: cleaned.length > 1 ? 'multi' : 'single',
      status: 'completed',
      totalCount: cleaned.length,
      processedCount: cleaned.length,
      successCount,
      failedCount,
      ipAddress: req.ip || '',
      completedAt: new Date(),
      results: results.map((r) => ({
        trackingNumber: r.trackingNumber,
        requestedCourier: courierSlug,
        detectedCourier: r.courierSlug || '',
        courierName: r.courierName || '',
        success: r.success,
        status: r.status || 'error',
        statusMessage: r.statusMessage || '',
        dataSource: r.dataSource || '',
        isDemonstrationData: Boolean(r.isDemonstrationData),
        shipmentId: r.shipmentId || null,
        error: r.error || '',
      })),
    }).catch(() => {});

    return res.json({
      success: true,
      count: results.length,
      results,
      demoSamplesAvailable: DEMO_TRACKING_CATALOG,
    });
  } catch (err) {
    return next(err);
  }
}

export async function detectCourierHandler(req, res) {
  const raw = req.query.trackingNumber || req.body?.trackingNumber || '';
  const detection = detectCourierFromNumber(raw);
  return res.json({
    success: true,
    detection,
  });
}

export async function getDemoSamples(_req, res) {
  return res.json({
    success: true,
    notice:
      'These sample tracking numbers return clearly labeled demonstration shipments when no live carrier API key is configured.',
    samples: [
      { trackingNumber: 'TRK-DEMO-1001', courier: 'DHL Express', status: 'In Transit (DE → US)' },
      { trackingNumber: 'TRK-DEMO-2002', courier: 'FedEx', status: 'Delivered (SG → GB)' },
      { trackingNumber: 'TRK-DEMO-3003', courier: 'UPS', status: 'Delayed / Customs Hold (CN → CA)' },
      { trackingNumber: 'RR123456789GB', courier: 'Royal Mail', status: 'Out for Delivery (UPU S10 GB → AU)' },
    ],
  });
}
