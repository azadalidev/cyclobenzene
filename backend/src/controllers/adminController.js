import User from '../models/User.js';
import Admin from '../models/Admin.js';
import Shipment from '../models/Shipment.js';
import TrackingEvent from '../models/TrackingEvent.js';
import Courier from '../models/Courier.js';
import TrackingRequest from '../models/TrackingRequest.js';
import ApiLog from '../models/ApiLog.js';
import { encryptSecret } from '../services/cryptoService.js';
import env from '../config/env.js';

const DEFAULT_PROVIDER_TEMPLATES = [
  {
    providerKey: 'aftership',
    displayName: 'AfterShip Tracking API',
    supportsTracking: true,
    supportsShipmentCreation: false,
    baseUrl: 'https://api.aftership.com/tracking/2024-07',
  },
  {
    providerKey: 'easypost',
    displayName: 'EasyPost Tracking & Shipping API',
    supportsTracking: true,
    supportsShipmentCreation: true,
    baseUrl: 'https://api.easypost.com/v2',
  },
  {
    providerKey: 'dhl_direct',
    displayName: 'DHL Express Direct API',
    supportsTracking: true,
    supportsShipmentCreation: false,
    baseUrl: 'https://api-eu.dhl.com/track/shipments',
  },
  {
    providerKey: 'fedex_direct',
    displayName: 'FedEx Track API',
    supportsTracking: true,
    supportsShipmentCreation: false,
    baseUrl: 'https://apis.fedex.com',
  },
  {
    providerKey: 'ups_direct',
    displayName: 'UPS Track API',
    supportsTracking: true,
    supportsShipmentCreation: false,
    baseUrl: 'https://onlinetools.ups.com',
  },
];

export async function getAdminOverview(_req, res, next) {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      totalShipments,
      totalCouriers,
      activeCouriers,
      totalTrackingRequests,
      totalApiLogs,
      errorApiLogs,
      statusBreakdown,
      dailyActivity,
      recentRequests,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Shipment.countDocuments(),
      Courier.countDocuments(),
      Courier.countDocuments({ isActive: true }),
      TrackingRequest.countDocuments(),
      ApiLog.countDocuments(),
      ApiLog.countDocuments({ isError: true }),
      Shipment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      ApiLog.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            requests: { $sum: 1 },
            errors: { $sum: { $cond: ['$isError', 1, 0] } },
            avgDurationMs: { $avg: '$durationMs' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      TrackingRequest.find()
        .select('-results')
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    return res.json({
      success: true,
      overview: {
        totalUsers,
        activeUsers,
        totalShipments,
        totalCouriers,
        activeCouriers,
        totalTrackingRequests,
        totalApiLogs,
        errorApiLogs,
        errorRate:
          totalApiLogs > 0 ? Number(((errorApiLogs / totalApiLogs) * 100).toFixed(2)) : 0,
      },
      statusBreakdown,
      dailyActivity,
      recentRequests,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '15', 10)));
    const search = String(req.query.search || '').trim();

    const filter = {};
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { company: rx }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const { isActive, role } = req.body;
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (targetUser._id.toString() === req.user._id.toString() && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own administrator account.',
      });
    }

    if (typeof isActive === 'boolean') targetUser.isActive = isActive;
    if (role && ['user', 'admin'].includes(role)) targetUser.role = role;

    await targetUser.save();

    if (targetUser.role === 'admin') {
      await Admin.findOneAndUpdate(
        { user: targetUser._id },
        { $setOnInsert: { user: targetUser._id, adminLevel: 'operations_admin' } },
        { upsert: true }
      );
    }

    return res.json({
      success: true,
      message: 'User account updated.',
      user: targetUser.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAllShipments(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '15', 10)));
    const { search = '', status = '', dataSource = '' } = req.query;

    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (dataSource && dataSource !== 'all') filter.dataSource = dataSource;
    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ trackingNumber: rx }, { courierName: rx }];
    }

    const [shipments, total] = await Promise.all([
      Shipment.find(filter)
        .populate('user', 'name email')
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

export async function deleteShipmentByAdmin(req, res, next) {
  try {
    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found.' });
    }
    await Promise.all([
      TrackingEvent.deleteMany({ shipment: shipment._id }),
      Shipment.findByIdAndDelete(shipment._id),
    ]);
    return res.json({ success: true, message: 'Shipment removed.' });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminCouriers(_req, res, next) {
  try {
    const couriers = await Courier.find().sort({ isPopular: -1, name: 1 }).lean();
    return res.json({ success: true, couriers });
  } catch (err) {
    return next(err);
  }
}

export async function createCourier(req, res, next) {
  try {
    const {
      name,
      slug,
      code,
      countryCode = 'GLOBAL',
      supportedRegions = ['Global'],
      website = '',
      isPopular = false,
      isActive = true,
      supportsShipmentCreation = false,
    } = req.body;

    const courier = await Courier.create({
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      code: code.trim().toUpperCase(),
      countryCode: countryCode.trim().toUpperCase(),
      supportedRegions: Array.isArray(supportedRegions)
        ? supportedRegions
        : String(supportedRegions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      website: website.trim(),
      isPopular: Boolean(isPopular),
      isActive: Boolean(isActive),
      supportsShipmentCreation: Boolean(supportsShipmentCreation),
    });

    return res.status(201).json({
      success: true,
      message: 'Courier created.',
      courier,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCourier(req, res, next) {
  try {
    const updates = {};
    const fields = [
      'name',
      'code',
      'countryCode',
      'supportedRegions',
      'website',
      'isPopular',
      'isActive',
      'supportsShipmentCreation',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }

    const courier = await Courier.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!courier) {
      return res.status(404).json({ success: false, message: 'Courier not found.' });
    }

    return res.json({
      success: true,
      message: 'Courier updated.',
      courier,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getApiConfigs(req, res, next) {
  try {
    let adminDoc = await Admin.findOne({ user: req.user._id });
    if (!adminDoc) {
      adminDoc = await Admin.findOne({ 'providerConfigs.0': { $exists: true } });
    }

    const savedMap = new Map(
      (adminDoc?.providerConfigs || []).map((cfg) => [cfg.providerKey, cfg])
    );

    const envHasKey = {
      aftership: Boolean(env.providers.aftershipApiKey),
      easypost: Boolean(env.providers.easypostApiKey),
      dhl_direct: Boolean(env.providers.dhlApiKey),
      fedex_direct: Boolean(env.providers.fedexClientId && env.providers.fedexClientSecret),
      ups_direct: Boolean(env.providers.upsClientId && env.providers.upsClientSecret),
    };

    // Never expose raw or decrypted API keys to frontend
    const providers = DEFAULT_PROVIDER_TEMPLATES.map((tpl) => {
      const saved = savedMap.get(tpl.providerKey);
      const configuredViaDb = Boolean(saved?.keyLastFour);
      const configuredViaEnv = envHasKey[tpl.providerKey];
      return {
        providerKey: tpl.providerKey,
        displayName: tpl.displayName,
        supportsTracking: tpl.supportsTracking,
        supportsShipmentCreation: tpl.supportsShipmentCreation,
        enabled: saved ? saved.enabled : configuredViaEnv,
        mode: saved?.mode || 'sandbox',
        baseUrl: saved?.baseUrl || tpl.baseUrl,
        hasStoredKey: configuredViaDb,
        hasEnvKey: configuredViaEnv,
        maskedKey: configuredViaDb
          ? `••••••••${saved.keyLastFour}`
          : configuredViaEnv
          ? 'Configured via server .env'
          : 'Not configured',
        updatedAt: saved?.updatedAt || null,
      };
    });

    return res.json({
      success: true,
      demoTrackingEnabled: env.enableDemoTracking,
      providers,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateApiConfig(req, res, next) {
  try {
    const { providerKey } = req.params;
    const template = DEFAULT_PROVIDER_TEMPLATES.find((t) => t.providerKey === providerKey);
    if (!template) {
      return res.status(404).json({ success: false, message: 'Unknown provider key.' });
    }

    const { enabled, mode = 'sandbox', apiKey = '', apiSecret = '', baseUrl = '' } = req.body;

    let adminDoc = await Admin.findOne({ user: req.user._id }).select(
      '+providerConfigs.encryptedApiKey +providerConfigs.encryptedApiSecret'
    );

    if (!adminDoc) {
      adminDoc = await Admin.create({
        user: req.user._id,
        adminLevel: 'super_admin',
        providerConfigs: [],
      });
    }

    const existingIndex = adminDoc.providerConfigs.findIndex(
      (c) => c.providerKey === providerKey
    );

    const existing = existingIndex >= 0 ? adminDoc.providerConfigs[existingIndex] : null;
    const trimmedKey = String(apiKey || '').trim();
    const trimmedSecret = String(apiSecret || '').trim();

    const nextConfig = {
      providerKey: template.providerKey,
      displayName: template.displayName,
      enabled: typeof enabled === 'boolean' ? enabled : existing?.enabled ?? false,
      mode: ['sandbox', 'production'].includes(mode) ? mode : 'sandbox',
      supportsTracking: template.supportsTracking,
      supportsShipmentCreation: template.supportsShipmentCreation,
      baseUrl: String(baseUrl || existing?.baseUrl || template.baseUrl).trim(),
      encryptedApiKey: trimmedKey
        ? encryptSecret(trimmedKey)
        : existing?.encryptedApiKey || '',
      encryptedApiSecret: trimmedSecret
        ? encryptSecret(trimmedSecret)
        : existing?.encryptedApiSecret || '',
      keyLastFour: trimmedKey ? trimmedKey.slice(-4) : existing?.keyLastFour || '',
      updatedAt: new Date(),
      updatedBy: req.user._id,
    };

    if (existingIndex >= 0) {
      adminDoc.providerConfigs[existingIndex] = nextConfig;
    } else {
      adminDoc.providerConfigs.push(nextConfig);
    }

    adminDoc.lastAdminActionAt = new Date();
    await adminDoc.save();

    return res.json({
      success: true,
      message: `${template.displayName} configuration saved securely.`,
      provider: {
        providerKey: nextConfig.providerKey,
        displayName: nextConfig.displayName,
        enabled: nextConfig.enabled,
        mode: nextConfig.mode,
        baseUrl: nextConfig.baseUrl,
        hasStoredKey: Boolean(nextConfig.keyLastFour),
        maskedKey: nextConfig.keyLastFour ? `••••••••${nextConfig.keyLastFour}` : 'Not configured',
        updatedAt: nextConfig.updatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getApiLogs(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '25', 10)));
    const errorsOnly = req.query.errorsOnly === 'true';

    const filter = {};
    if (errorsOnly) filter.isError = true;
    if (req.query.provider && req.query.provider !== 'all') {
      filter.provider = req.query.provider;
    }

    const [logs, total] = await Promise.all([
      ApiLog.find(filter)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ApiLog.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return next(err);
  }
}
