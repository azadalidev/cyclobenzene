import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'trackora_dev_jwt_secret_change_in_production_2026'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  configEncryptionKey:
    process.env.CONFIG_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'trackora_dev_encryption_key_32_chars_min',
  providers: {
    aftershipApiKey: process.env.AFTERSHIP_API_KEY || '',
    easypostApiKey: process.env.EASYPOST_API_KEY || '',
    dhlApiKey: process.env.DHL_API_KEY || '',
    fedexClientId: process.env.FEDEX_CLIENT_ID || '',
    fedexClientSecret: process.env.FEDEX_CLIENT_SECRET || '',
    upsClientId: process.env.UPS_CLIENT_ID || '',
    upsClientSecret: process.env.UPS_CLIENT_SECRET || '',
  },
  enableDemoTracking: process.env.ENABLE_DEMO_TRACKING !== 'false',
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@trackora.io',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@Trackora2026',
};

if (env.nodeEnv === 'production') {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be set in production.');
  }
}

export default env;
