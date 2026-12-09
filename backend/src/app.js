import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import env from './config/env.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { apiRequestLogger } from './middleware/requestLogger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import trackingRoutes from './routes/trackingRoutes.js';
import bulkRoutes from './routes/bulkRoutes.js';
import shipmentRoutes from './routes/shipmentRoutes.js';
import geoRoutes from './routes/geoRoutes.js';
import courierRoutes from './routes/courierRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();

app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS configuration
const allowedOrigins = env.frontendUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);

// Body parsers with sensible limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api', generalLimiter);
app.use('/api', apiRequestLogger);

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Trackora Global Shipment Tracking API',
    status: 'healthy',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/track', trackingRoutes);
app.use('/api/bulk', bulkRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/geo', geoRoutes);
app.use('/api/couriers', courierRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
