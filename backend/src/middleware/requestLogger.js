import ApiLog from '../models/ApiLog.js';

export function apiRequestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    // Skip noisy health checks
    if (req.originalUrl === '/api/health') return;

    const durationMs = Date.now() - start;
    const isError = res.statusCode >= 400;

    ApiLog.create({
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs,
      user: req.user?._id || null,
      provider: res.locals.trackingProvider || 'internal',
      ipAddress: req.ip || req.socket?.remoteAddress || '',
      userAgent: (req.headers['user-agent'] || '').slice(0, 200),
      isError,
      errorMessage: res.locals.errorMessage || '',
    }).catch(() => {
      // Never block responses if audit logging fails
    });
  });

  next();
}
