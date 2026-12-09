const crypto = require('node:crypto');

const isProduction = process.env.NODE_ENV === 'production';
const rawServiceFees =
  process.env.SERVICE_FEES_JSON ||
  '{"legal_consultation":999,"challan_assistance":499,"rc_verification":49,"challan_resolution":199,"tax_receipt_check":49,"insurance_check":29,"puc_check":29,"fitness_check":49,"dl_assistance":299,"vehicle_history":199,"fastag_assistance":99}';

let serviceFees;
try {
  serviceFees = JSON.parse(rawServiceFees);
} catch {
  throw new Error('SERVICE_FEES_JSON must be valid JSON.');
}

const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : crypto.randomBytes(48).toString('hex'));
const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || (isProduction ? '' : crypto.createHash('sha256').update(`${jwtSecret}:refresh`).digest('hex'));

if (isProduction && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error('Set a JWT_SECRET with at least 32 characters in production.');
}
if (isProduction && (!jwtRefreshSecret || jwtRefreshSecret.length < 32)) {
  throw new Error('Set a JWT_REFRESH_SECRET with at least 32 characters in production.');
}

const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
const cashfreeConfigured = Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);
const preferredGateway = (process.env.PAYMENT_GATEWAY || (razorpayConfigured ? 'razorpay' : cashfreeConfigured ? 'cashfree' : 'razorpay')).toLowerCase();

module.exports = {
  port: Number(process.env.PORT || 5000),
  isProduction,
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URL || '',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  jwtRefreshSecret,
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  cookieName: 'challanseva_session',
  refreshCookieName: 'challanseva_refresh',
  cookieSecure: isProduction,
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax'),
  allowedOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  challanApiUrl: process.env.CHALLAN_API_URL || '',
  challanApiKey: process.env.CHALLAN_API_KEY || '',
  challanProviderAuthorized: process.env.CHALLAN_PROVIDER_AUTHORIZED === 'true',
  vehicleApiUrl: process.env.VEHICLE_API_URL || '',
  vehicleApiKey: process.env.VEHICLE_API_KEY || '',
  vehicleProviderAuthorized: process.env.VEHICLE_PROVIDER_AUTHORIZED === 'true',
  apiSetuBaseUrl: process.env.API_SETU_BASE_URL || '',
  apiSetuApiKey: process.env.API_SETU_API_KEY || '',
  apiSetuClientId: process.env.API_SETU_CLIENT_ID || '',
  apiSetuTaxReceiptAuthorized: process.env.API_SETU_TAX_RECEIPT_AUTHORIZED === 'true',
  insuranceApiUrl: process.env.INSURANCE_API_URL || '',
  insuranceApiKey: process.env.INSURANCE_API_KEY || '',
  insuranceProviderAuthorized: process.env.INSURANCE_PROVIDER_AUTHORIZED === 'true',
  pucApiUrl: process.env.PUC_API_URL || '',
  pucApiKey: process.env.PUC_API_KEY || '',
  pucProviderAuthorized: process.env.PUC_PROVIDER_AUTHORIZED === 'true',
  fitnessApiUrl: process.env.FITNESS_API_URL || '',
  fitnessApiKey: process.env.FITNESS_API_KEY || '',
  fitnessProviderAuthorized: process.env.FITNESS_PROVIDER_AUTHORIZED === 'true',
  dlApiUrl: process.env.DL_API_URL || '',
  dlApiKey: process.env.DL_API_KEY || '',
  dlProviderAuthorized: process.env.DL_PROVIDER_AUTHORIZED === 'true',
  fastagApiUrl: process.env.FASTAG_API_URL || '',
  fastagApiKey: process.env.FASTAG_API_KEY || '',
  fastagProviderAuthorized: process.env.FASTAG_PROVIDER_AUTHORIZED === 'true',
  paymentGateway: preferredGateway,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  cashfreeAppId: process.env.CASHFREE_APP_ID || '',
  cashfreeSecretKey: process.env.CASHFREE_SECRET_KEY || '',
  cashfreeEnv: (process.env.CASHFREE_ENV || 'sandbox').toLowerCase(),
  cashfreeWebhookSecret: process.env.CASHFREE_WEBHOOK_SECRET || '',
  razorpayConfigured,
  cashfreeConfigured,
  paymentConfigured: razorpayConfigured || cashfreeConfigured,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
  emailWebhookUrl: process.env.EMAIL_WEBHOOK_URL || '',
  emailApiKey: process.env.EMAIL_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || '',
  emailConfigured: Boolean(process.env.EMAIL_WEBHOOK_URL && process.env.EMAIL_API_KEY),
  smsProviderUrl: process.env.SMS_PROVIDER_URL || '',
  smsApiKey: process.env.SMS_API_KEY || '',
  smsSenderId: process.env.SMS_SENDER_ID || 'CHLSAV',
  smsConfigured: Boolean(process.env.SMS_PROVIDER_URL && process.env.SMS_API_KEY),
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  serviceFees,
  supportEmail: process.env.SUPPORT_EMAIL || '',
  supportPhone: process.env.SUPPORT_PHONE || '',
  whatsappNumber: process.env.WHATSAPP_BUSINESS_NUMBER || '917377875557',
};
