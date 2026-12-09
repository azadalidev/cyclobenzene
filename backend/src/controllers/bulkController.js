import TrackingRequest from '../models/TrackingRequest.js';
import {
  createBulkTrackingJob,
  formatBulkResultsAsCsv,
  parseCsvTrackingInput,
  parseManualBulkInput,
} from '../services/bulkJobService.js';

export async function submitManualBulk(req, res, next) {
  try {
    const { trackingNumbers, courierSlug = '' } = req.body;
    const rawText = Array.isArray(trackingNumbers)
      ? trackingNumbers.join('\n')
      : String(trackingNumbers || '');

    const items = parseManualBulkInput(rawText, courierSlug);
    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one valid tracking number.',
      });
    }

    const job = await createBulkTrackingJob({
      items,
      userId: req.user?._id || null,
      requestType: 'bulk_manual',
      ipAddress: req.ip || '',
    });

    return res.status(job.status === 'completed' ? 200 : 202).json({
      success: true,
      job,
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitCsvBulk(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a valid CSV file containing tracking numbers.',
      });
    }

    const items = parseCsvTrackingInput(req.file.buffer);
    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: 'No valid tracking numbers were found in the uploaded CSV file.',
      });
    }

    const job = await createBulkTrackingJob({
      items,
      userId: req.user?._id || null,
      requestType: 'bulk_csv',
      sourceFileName: req.file.originalname,
      ipAddress: req.ip || '',
    });

    return res.status(job.status === 'completed' ? 200 : 202).json({
      success: true,
      job,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getBulkJob(req, res, next) {
  try {
    const job = await TrackingRequest.findById(req.params.id).lean();
    if (!job) {
      return res.status(404).json({ success: false, message: 'Bulk tracking job not found.' });
    }

    if (
      job.user &&
      req.user &&
      job.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Access denied to this batch job.' });
    }

    return res.json({ success: true, job });
  } catch (err) {
    return next(err);
  }
}

export async function listUserBulkJobs(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10)));

    const filter = {
      user: req.user._id,
      requestType: { $in: ['bulk_manual', 'bulk_csv'] },
    };

    const [jobs, total] = await Promise.all([
      TrackingRequest.find(filter)
        .select('-results')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      TrackingRequest.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      jobs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function exportBulkJobCsv(req, res, next) {
  try {
    const job = await TrackingRequest.findById(req.params.id).lean();
    if (!job) {
      return res.status(404).json({ success: false, message: 'Bulk tracking job not found.' });
    }

    if (
      job.user &&
      req.user &&
      job.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const csv = formatBulkResultsAsCsv(job.results || []);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="trackora-bulk-${job._id}.csv"`
    );
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
}
