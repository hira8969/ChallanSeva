const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

async function lookupDrivingLicence({ licenceNumber, dateOfBirth, consent, requestId, userId }) {
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to check driving licence status.');
  const dl = String(licenceNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{8,25}$/.test(dl)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid driving licence number.');

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'sarathi_dl',
    adapterName: 'drivingLicenceAdapter',
    serviceType: 'driving_licence',
    userId,
    identifier: dl,
    isAuthorized: config.dlProviderAuthorized,
    url: config.dlApiUrl,
    apiKey: config.dlApiKey,
    body: { service: 'driving_licence', licenceNumber: dl, dateOfBirth: dateOfBirth || undefined },
    unavailableCode: 'DL_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized Driving Licence verification is not configured yet.',
  });

  const data = payload?.licence || payload?.data || payload || {};
  return {
    licenceNumber: dl,
    issuingRto: String(data.issuingRto || data.rto || ''),
    issueDate: data.issueDate || data.issue_date || null,
    validUpto: data.validUpto || data.valid_upto || null,
    vehicleClasses: Array.isArray(data.vehicleClasses) ? data.vehicleClasses : [],
    dlStatus: String(data.dlStatus || data.status || 'UNKNOWN'),
    personalInfoMasked: true,
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { lookupDrivingLicence };

