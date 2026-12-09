import { parse } from 'csv-parse/sync';
import TrackingRequest from '../models/TrackingRequest.js';
import { trackShipment } from './tracking/trackingOrchestrator.js';
import { sanitizeTrackingNumber } from './courierDetector.js';

const MAX_BATCH_SIZE = 200;
const CONCURRENCY = 5;

export function parseCsvTrackingInput(buffer) {
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const records = parse(text, {
    columns: false,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  if (!records.length) return [];

  // Detect optional header row
  const firstCell = String(records[0][0] || '').toLowerCase();
  const hasHeader =
    firstCell.includes('tracking') ||
    firstCell === 'number' ||
    firstCell === 'code' ||
    firstCell === 'waybill';

  const rows = hasHeader ? records.slice(1) : records;
  const items = [];
  const seen = new Set();

  for (const row of rows) {
    const num = sanitizeTrackingNumber(row[0]);
    if (!num || seen.has(num)) continue;
    seen.add(num);
    items.push({
      trackingNumber: num,
      courierSlug: String(row[1] || '').trim().toLowerCase(),
    });
  }

  return items.slice(0, MAX_BATCH_SIZE);
}

export function parseManualBulkInput(rawText, defaultCourierSlug = '') {
  const lines = String(rawText || '')
    .split(/[\n,;]+/)
    .map((s) => sanitizeTrackingNumber(s))
    .filter(Boolean);

  const unique = [...new Set(lines)].slice(0, MAX_BATCH_SIZE);
  return unique.map((trackingNumber) => ({
    trackingNumber,
    courierSlug: String(defaultCourierSlug || '').trim().toLowerCase(),
  }));
}

async function processBatchInBackground(requestId, items, userId) {
  try {
    await TrackingRequest.findByIdAndUpdate(requestId, { status: 'processing' });

    const results = [];
    let processedCount = 0;
    let successCount = 0;
    let failedCount = 0;

    for (let i = 0; i < items.length; i += CONCURRENCY) {
      const chunk = items.slice(i, i + CONCURRENCY);
      const chunkOutcomes = await Promise.all(
        chunk.map(async (item) => {
          try {
            const tracked = await trackShipment({
              trackingNumber: item.trackingNumber,
              courierSlug: item.courierSlug,
              userId,
              createdVia: 'bulk_track',
              persist: Boolean(userId),
            });

            const originStr = [tracked.origin?.city, tracked.origin?.countryCode || tracked.origin?.country]
              .filter(Boolean)
              .join(', ');
            const destStr = [
              tracked.destination?.city,
              tracked.destination?.countryCode || tracked.destination?.country,
            ]
              .filter(Boolean)
              .join(', ');

            return {
              trackingNumber: tracked.trackingNumber,
              requestedCourier: item.courierSlug,
              detectedCourier: tracked.courierSlug,
              courierName: tracked.courierName,
              success: true,
              status: tracked.status,
              statusMessage: tracked.statusMessage,
              origin: originStr,
              destination: destStr,
              estimatedDelivery: tracked.estimatedDelivery,
              dataSource: tracked.dataSource,
              isDemonstrationData: tracked.isDemonstrationData,
              shipmentId: tracked.shipmentId,
              error: '',
            };
          } catch (err) {
            return {
              trackingNumber: item.trackingNumber,
              requestedCourier: item.courierSlug,
              detectedCourier: '',
              courierName: '',
              success: false,
              status: 'error',
              statusMessage: '',
              origin: '',
              destination: '',
              estimatedDelivery: null,
              dataSource: '',
              isDemonstrationData: false,
              shipmentId: null,
              error: err.message || 'Tracking lookup failed',
            };
          }
        })
      );

      for (const outcome of chunkOutcomes) {
        results.push(outcome);
        processedCount += 1;
        if (outcome.success) successCount += 1;
        else failedCount += 1;
      }

      await TrackingRequest.findByIdAndUpdate(requestId, {
        processedCount,
        successCount,
        failedCount,
        results,
      });
    }

    await TrackingRequest.findByIdAndUpdate(requestId, {
      status: 'completed',
      processedCount,
      successCount,
      failedCount,
      results,
      completedAt: new Date(),
    });
  } catch (err) {
    await TrackingRequest.findByIdAndUpdate(requestId, {
      status: 'failed',
      completedAt: new Date(),
    });
    console.error(`[BulkJob] Job ${requestId} failed:`, err.message);
  }
}

export async function createBulkTrackingJob({
  items,
  userId,
  requestType = 'bulk_manual',
  sourceFileName = '',
  ipAddress = '',
}) {
  if (!items || !items.length) {
    throw new Error('At least one valid tracking number is required.');
  }

  const job = await TrackingRequest.create({
    user: userId || null,
    requestType,
    status: 'queued',
    totalCount: items.length,
    processedCount: 0,
    successCount: 0,
    failedCount: 0,
    sourceFileName,
    ipAddress,
    results: [],
  });

  // Process small batches (<= 15) inline for immediate UX; larger batches asynchronously in background
  if (items.length <= 15) {
    await processBatchInBackground(job._id, items, userId);
    return TrackingRequest.findById(job._id).lean();
  }

  setImmediate(() => {
    processBatchInBackground(job._id, items, userId);
  });

  return job.toObject();
}

export function formatBulkResultsAsCsv(results = []) {
  const headers = [
    'Tracking Number',
    'Courier',
    'Status',
    'Status Message',
    'Origin',
    'Destination',
    'Estimated Delivery',
    'Data Source',
    'Demo Data',
    'Lookup Result',
    'Error',
  ];

  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = results.map((r) => [
    r.trackingNumber,
    r.courierName || r.detectedCourier || '',
    r.status || '',
    r.statusMessage || '',
    r.origin || '',
    r.destination || '',
    r.estimatedDelivery ? new Date(r.estimatedDelivery).toISOString().split('T')[0] : '',
    r.dataSource || '',
    r.isDemonstrationData ? 'Yes (Demonstration)' : 'No (Live)',
    r.success ? 'Success' : 'Failed',
    r.error || '',
  ]);

  return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
}
