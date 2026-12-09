export function notFoundHandler(req, res) {
  res.locals.errorMessage = `Route not found: ${req.method} ${req.originalUrl}`;
  res.status(404).json({
    success: false,
    message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'An unexpected server error occurred.';

  if (err.name === 'ValidationError') {
    const firstKey = Object.keys(err.errors)[0];
    message = err.errors[firstKey]?.message || 'Validation error';
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `A record with that ${field} already exists.`;
  } else if (err.name === 'CastError') {
    message = 'Invalid resource identifier format.';
  }

  res.locals.errorMessage = message;

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[API Error] ${statusCode}: ${message}`);
  }

  res.status(statusCode === 500 && err.name === 'ValidationError' ? 400 : statusCode).json({
    success: false,
    message,
  });
}
