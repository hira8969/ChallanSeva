const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

async function lookupPuc({ registrationNumber, consent, requestId, userId }) {
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to check PUC certificate status.');
  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'vahan_puc',
    adapterName: 'pucAdapter',
    serviceType: 'puc',
    userId,
    identifier: reg,
    isAuthorized: config.pucProviderAuthorized || config.vehicleProviderAuthorized,
    url: config.pucApiUrl || config.vehicleApiUrl,
    apiKey: config.pucApiKey || config.vehicleApiKey,
    body: { service: 'puc', registrationNumber: reg },
    unavailableCode: 'PUC_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized PUC verification is not configured yet.',
  });

  const data = payload?.puc || payload?.data || payload || {};
  return {
    registrationNumber: reg,
    pucNumber: String(data.pucNumber || data.pucc_no || ''),
    pucValidUpto: data.pucValidUpto || data.pucc_upto || null,
    testingCenter: String(data.testingCenter || data.center || ''),
    emissionNorms: String(data.emissionNorms || data.norms || ''),
    status: String(data.status || 'UNKNOWN'),
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { lookupPuc };

