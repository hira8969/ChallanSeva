const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');
const { normalizeVehicleDetails } = require('./vehicleRegistrationAdapter');

/**
 * RC Details adapter strictly suppresses unmasked sensitive personal information
 * (Aadhaar, PAN, personal address, phone) unless explicitly permitted by provider scope.
 */
async function lookupRcDetails({ registrationNumber, consent, otp, requestId, userId }) {
  if (consent !== true) {
    throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm consent to fetch permitted RC status details.');
  }
  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');
  }

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'vahan_rc_details',
    adapterName: 'rcDetailsAdapter',
    serviceType: 'rc_info',
    userId,
    identifier: reg,
    isAuthorized: config.vehicleProviderAuthorized,
    url: config.vehicleApiUrl,
    apiKey: config.vehicleApiKey,
    body: { service: 'rc_details', registrationNumber: reg, otp: otp || undefined },
    unavailableCode: 'RC_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Authorized RC verification service is not configured yet.',
  });

  const raw = payload?.rc || payload?.data || payload || {};
  return {
    ...normalizeVehicleDetails(raw, reg),
    rcStatus: String(raw.rcStatus || raw.rc_status || raw.status || 'UNKNOWN'),
    normsType: String(raw.normsType || raw.norms || ''),
    bodyType: String(raw.bodyType || raw.body_type || ''),
    blacklistStatus: String(raw.blacklistStatus || raw.blacklist_status || 'Not Reported'),
    financerStatus: raw.isFinanced !== undefined ? (raw.isFinanced ? 'Hypothecated' : 'Not Hypothecated') : 'Not Provided',
    personalInfoMasked: true,
  };
}

module.exports = { lookupRcDetails };

