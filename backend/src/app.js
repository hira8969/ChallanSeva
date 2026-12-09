const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('./config/env');
const { isDatabaseReady } = require('./config/db');
const { requestContext } = require('./middleware/requestContext');
const { mongoSanitize } = require('./middleware/sanitize');
const {
  scannerAndMethodGuard,
  hostHeaderGuard,
  enforceJsonContentType,
  csrfOriginGuard,
} = require('./middleware/securityGuards');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const publicRoutes = require('./routes/publicRoutes');
const authRoutes = require('./routes/authRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const universalVehicleRoutes = require('./routes/universalVehicleRoutes');
const vehicleServiceRoutes = require('./routes/vehicleServiceRoutes');
const challanRoutes = require('./routes/challanRoutes');
const caseRoutes = require('./routes/caseRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const supportRoutes = require('./routes/supportRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const agentRoutes = require('./routes/agentRoutes');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(requestContext);
app.use(scannerAndMethodGuard);
app.use(hostHeaderGuard);
app.use(enforceJsonContentType);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  dnsPrefetchControl: { allow: false },
  hsts: config.isProduction ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
}));
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
});
app.use(cors({
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-Type', 'X-Request-Id'],
  origin(origin, callback) {
    if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
app.use(morgan(config.isProduction ? 'combined' : 'dev'));

// Keep raw body parser ahead of JSON parsing for payment webhook signature verification.
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(mongoSanitize);
app.use(csrfOriginGuard);

app.get('/', (_req, res) => res.json({ success: true, service: 'CHALAN SEVA.org API' }));
app.get('/api/health', (_req, res) => {
  const ready = isDatabaseReady();
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'degraded',
    service: 'CHALAN SEVA.org API',
    database: ready ? 'connected' : 'disconnected',
    integrations: {
      challanLookup: config.challanProviderAuthorized && Boolean(config.challanApiUrl && config.challanApiKey),
      vehicleLookup: config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey),
      apiSetuTaxReceipt: config.apiSetuTaxReceiptAuthorized && Boolean(config.apiSetuBaseUrl && config.apiSetuApiKey),
      payments: config.paymentConfigured,
      cloudinary: config.cloudinaryConfigured,
    },
  });
});

app.use('/api', apiLimiter);
app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/vehicle', universalVehicleRoutes);
app.use('/api/vehicle-services', vehicleServiceRoutes);
app.use('/api/challans', challanRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/agent', agentRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
