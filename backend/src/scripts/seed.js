import { connectDB, disconnectDB } from '../config/db.js';
import { seedInitialData } from './seedData.js';

async function run() {
  try {
    await connectDB();
    await seedInitialData({ silent: false });
    console.log('[Seed] Completed successfully.');
  } catch (err) {
    console.error('[Seed] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
