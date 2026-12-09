import env from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { seedInitialData } from './scripts/seedData.js';

async function startServer() {
  try {
    await connectDB();

    // Ensure baseline international couriers & admin account exist on fresh databases
    await seedInitialData({ silent: false });

    app.listen(env.port, () => {
      console.log(`[Trackora API] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[Trackora API] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
