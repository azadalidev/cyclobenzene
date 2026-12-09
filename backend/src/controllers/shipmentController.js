import Shipment from '../models/Shipment.js';
import TrackingEvent from '../models/TrackingEvent.js';
import { trackShipment } from '../services/tracking/trackingOrchestrator.js';
import {
  createAuthorizedShipment,
  getAuthorizedCreationStatus,
} from '../services/shipmentCreationService.js';

export async function getDashboardStats(req, res, next) {
  try {
    const userId = req.user._id;
    const [counts, recentShipments] = await Promise.all([
      Shipment.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Shipment.find({ user: userId }).sort({ updatedAt: -1 }).limit(8).lean(),
    ]);

    const byStatus = counts.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});

    const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
    const inTransit =
      (byStatus.in_transit || 0) +
      (byStatus.out_for_delivery || 0) +
      (byStatus.info_received || 0);
    const delivered = byStatus.delivered || 0;
    const delayed =
      (byStatus.delayed || 0) +
      (byStatus.exception || 0) +
      (byStatus.failed_attempt || 0);

    return res.json({
      success: true,
      stats: {
        total,
        inTransit,
        delivered,
        delayed,
        pending: byStatus.pending || 0,
      },
      recentShipments,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listUserShipments(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '15', 10)));
    const { search = '', status = '', createdVia = '' } = req.query;

    const filter = { user: req.user._id };
    if (status && status !== 'all') {
      if (status === 'delayed') {
        filter.status = { $in: ['delayed', 'exception', 'failed_attempt'] };
      } else {
        filter.status = status;
      }
    }
    if (createdVia) {
      filter.createdVia = createdVia;
    }
    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { trackingNumber: rx },
        { courierName: rx },
        { 'origin.city': rx },
        { 'destination.city': rx },
        { referenceNote: rx },
      ];
    }

    const [shipments, total] = await Promise.all([
      Shipment.find(filter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Shipment.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      shipments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getShipmentDetail(req, res, next) {
  try {
    const shipment = await Shipment.findById(req.params.id).lean();
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found.' });
    }

    if (
      shipment.user &&
      shipment.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const events = await TrackingEvent.find({ shipment: shipment._id })
      .sort({ timestamp: -1 })
      .lean();

    return res.json({
      success: true,
      shipment,
      events,
    });
  } catch (err) {
    return next(err);
  }
}

export async function refreshShipment(req, res, next) {
  try {
    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found.' });
    }

    if (
      shipment.user &&
      shipment.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const refreshed = await trackShipment({
      trackingNumber: shipment.trackingNumber,
      courierSlug: shipment.courierSlug === 'unknown' ? '' : shipment.courierSlug,
      userId: req.user._id,
      createdVia: shipment.createdVia,
      persist: true,
    });

    return res.json({
      success: true,
      message: 'Shipment tracking data refreshed.',
      result: refreshed,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteShipment(req, res, next) {
  try {
    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found.' });
    }

    if (
      shipment.user &&
      shipment.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await Promise.all([
      TrackingEvent.deleteMany({ shipment: shipment._id }),
      Shipment.findByIdAndDelete(shipment._id),
    ]);

    return res.json({ success: true, message: 'Shipment deleted.' });
  } catch (err) {
    return next(err);
  }
}

export async function exportShipmentsCsv(req, res, next) {
  try {
    const shipments = await Shipment.find({ user: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(1000)
      .lean();

    const headers = [
      'Tracking Number',
      'Courier',
      'Status',
      'Origin',
      'Destination',
      'Estimated Delivery',
      'Source',
      'Demonstration Data',
      'Created Via',
      'Last Updated',
    ];

    const escape = (v) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const rows = shipments.map((s) => [
      s.trackingNumber,
      s.courierName,
      s.status,
      [s.origin?.city, s.origin?.countryCode || s.origin?.country].filter(Boolean).join(', '),
      [s.destination?.city, s.destination?.countryCode || s.destination?.country]
        .filter(Boolean)
        .join(', '),
      s.estimatedDelivery ? new Date(s.estimatedDelivery).toISOString().split('T')[0] : '',
      s.dataSource,
      s.isDemonstrationData ? 'Yes' : 'No',
      s.createdVia,
      new Date(s.updatedAt).toISOString(),
    ]);

    const csv = [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="trackora-shipments.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
}

export async function getCreationProviderStatus(_req, res, next) {
  try {
    const status = await getAuthorizedCreationStatus();
    return res.json({ success: true, ...status });
  } catch (err) {
    return next(err);
  }
}

export async function createShipmentHandler(req, res, next) {
  try {
    const { sender, receiver, parcel, courierSlug, serviceLevel, referenceNote } = req.body;
    const shipment = await createAuthorizedShipment({
      userId: req.user._id,
      sender,
      receiver,
      parcel,
      courierSlug,
      serviceLevel,
      referenceNote,
    });

    return res.status(201).json({
      success: true,
      message: 'Authorized shipment created and official tracking number retrieved.',
      shipment,
    });
  } catch (err) {
    if (err.code === 'AUTHORIZED_PROVIDER_REQUIRED') {
      return res.status(422).json({
        success: false,
        code: err.code,
        message: err.message,
      });
    }
    return next(err);
  }
}
