require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const config = require('./config/env');
const { connectDatabase } = require('./config/db');
const { ensureDefaultCatalog } = require('./services/catalogSeedService');
const { startCleanupSchedule } = require('./jobs/cleanupJob');

async function start() {
  if (config.isProduction && !config.mongoUri) throw new Error('MONGODB_URI is required in production.');
  const connected = await connectDatabase();
  if (connected) {
    await ensureDefaultCatalog().catch((err) => console.warn('[catalog] Seed skipped:', err.message));
  }
  startCleanupSchedule();

  const server = app.listen(config.port, () => {
    console.log(`[server] CHALAN SEVA.org API listening on port ${config.port}.`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received; shutting down.`);
    server.close(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  return server;
}

if (require.main === module) {
  start().catch((error) => {
    console.error('[server] Startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { start };
