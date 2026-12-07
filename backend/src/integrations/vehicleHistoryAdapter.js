const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

async function lookupVehicleHistory({ registrationNumber, consent, requestId, userId }) {
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to fetch authorized vehicle history.');
  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'vehicle_history',
    adapterName: 'vehicleHistoryAdapter',
    serviceType: 'vehicle_history',
    userId,
    identifier: reg,
    isAuthorized: config.vehicleProviderAuthorized,
    url: config.vehicleApiUrl,
    apiKey: config.vehicleApiKey,
    body: { service: 'vehicle_history', registrationNumber: reg },
    unavailableCode: 'HISTORY_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized Vehicle History service is not configured yet.',
  });

  const data = payload?.history || payload?.data || payload || {};
  return {
    registrationNumber: reg,
    ownershipTransferCount: data.ownershipTransferCount ?? null,
    hypothecationStatus: String(data.hypothecationStatus || 'Not Reported'),
    blacklistEvents: Array.isArray(data.blacklistEvents) ? data.blacklistEvents : [],
    serviceRecords: Array.isArray(data.serviceRecords) ? data.serviceRecords : [],
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { lookupVehicleHistory };

