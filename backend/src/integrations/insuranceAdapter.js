const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

async function lookupInsurance({ registrationNumber, consent, requestId, userId }) {
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to check insurance validity.');
  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'vahan_insurance',
    adapterName: 'insuranceAdapter',
    serviceType: 'insurance',
    userId,
    identifier: reg,
    isAuthorized: config.insuranceProviderAuthorized || config.vehicleProviderAuthorized,
    url: config.insuranceApiUrl || config.vehicleApiUrl,
    apiKey: config.insuranceApiKey || config.vehicleApiKey,
    body: { service: 'insurance', registrationNumber: reg },
    unavailableCode: 'INSURANCE_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized motor insurance verification is not configured yet.',
  });

  const data = payload?.insurance || payload?.data || payload || {};
  return {
    registrationNumber: reg,
    insurerName: String(data.insurerName || data.insurance_company || ''),
    policyNumberMasked: String(data.policyNumberMasked || data.policy_no || ''),
    policyType: String(data.policyType || data.policy_type || ''),
    insuranceValidUpto: data.insuranceValidUpto || data.insurance_upto || null,
    status: String(data.status || 'UNKNOWN'),
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { lookupInsurance };

