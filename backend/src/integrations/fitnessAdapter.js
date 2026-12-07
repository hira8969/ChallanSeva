const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

async function lookupFitness({ registrationNumber, consent, requestId, userId }) {
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to check fitness certificate validity.');
  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'vahan_fitness',
    adapterName: 'fitnessAdapter',
    serviceType: 'fitness',
    userId,
    identifier: reg,
    isAuthorized: config.fitnessProviderAuthorized || config.vehicleProviderAuthorized,
    url: config.fitnessApiUrl || config.vehicleApiUrl,
    apiKey: config.fitnessApiKey || config.vehicleApiKey,
    body: { service: 'fitness', registrationNumber: reg },
    unavailableCode: 'FITNESS_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized Fitness Certificate verification is not configured yet.',
  });

  const data = payload?.fitness || payload?.data || payload || {};
  return {
    registrationNumber: reg,
    fitnessValidUpto: data.fitnessValidUpto || data.fit_upto || null,
    rtoAuthority: String(data.rtoAuthority || data.rto || ''),
    vehicleClass: String(data.vehicleClass || data.vehicle_class || ''),
    fitnessStatus: String(data.fitnessStatus || data.status || 'UNKNOWN'),
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { lookupFitness };

