const mongoose = require('mongoose');
const config = require('./env');

mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', true);

async function connectDatabase() {
  if (!config.mongoUri) {
    console.warn('[database] MONGODB_URI is not configured; database routes will report unavailable.');
    return false;
  }

  await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
    autoIndex: config.isProduction ? false : true,
  });
  console.log('[database] Connected to MongoDB.');
  return true;
}

function isDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

function requireDatabase(req, res, next) {
  if (!isDatabaseReady()) {
    return res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Data services are temporarily unavailable.' },
    });
  }
  return next();
}

module.exports = { connectDatabase, isDatabaseReady, requireDatabase };
