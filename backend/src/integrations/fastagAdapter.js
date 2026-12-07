const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

async function lookupFastag({ vehicleNumber, tagId, consent, requestId, userId }) {
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to check FASTag status.');
  const identifier = String(vehicleNumber || tagId || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,30}$/.test(identifier)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle or FASTag identifier.');

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'netc_fastag',
    adapterName: 'fastagAdapter',
    serviceType: 'fastag',
    userId,
    identifier,
    isAuthorized: config.fastagProviderAuthorized,
    url: config.fastagApiUrl,
    apiKey: config.fastagApiKey,
    body: { service: 'fastag', vehicleNumber: vehicleNumber || undefined, tagId: tagId || undefined },
    unavailableCode: 'FASTAG_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized NETC FASTag verification is not configured yet.',
  });

  const data = payload?.fastag || payload?.data || payload || {};
  return {
    vehicleNumber: String(data.vehicleNumber || vehicleNumber || ''),
    tagIdMasked: String(data.tagIdMasked || ''),
    issuerBank: String(data.issuerBank || data.bank || ''),
    tagStatus: String(data.tagStatus || data.status || 'UNKNOWN'),
    vehicleClass: String(data.vehicleClass || ''),
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { lookupFastag };

