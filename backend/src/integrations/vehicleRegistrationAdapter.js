const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

function normalizeVehicleDetails(raw, registrationNumber) {
  return {
    registrationNumber,
    vehicleClass: String(raw.vehicleClass || raw.vehicle_class || ''),
    manufacturer: String(raw.manufacturer || raw.maker || ''),
    model: String(raw.model || raw.maker_model || ''),
    fuelType: String(raw.fuelType || raw.fuel_type || ''),
    registrationDate: raw.registrationDate || raw.reg_date || null,
    registrationAuthority: String(raw.registrationAuthority || raw.rto || raw.rto_name || ''),
    registrationValidity: raw.registrationValidity || raw.rc_expiry || raw.rcValidUpto || null,
    insuranceValidity: raw.insuranceValidity || raw.insurance_upto || null,
    pucValidity: raw.pucValidity || raw.pucc_upto || null,
    fitnessValidity: raw.fitnessValidity || raw.fit_upto || null,
    vehicleStatus: String(raw.vehicleStatus || raw.rc_status || raw.status || 'UNKNOWN'),
    dataSource: 'authorized_provider',
    retrievedAt: new Date().toISOString(),
  };
}

async function lookupVehicleRegistration({ registrationNumber, consent, requestId, userId }) {
  if (consent !== true) {
    throw new AppError(400, 'CONSENT_REQUIRED', 'Please confirm consent before requesting vehicle registration information.');
  }
  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');
  }

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'vahan_vehicle_info',
    adapterName: 'vehicleRegistrationAdapter',
    serviceType: 'vehicle_info',
    userId,
    identifier: reg,
    isAuthorized: config.vehicleProviderAuthorized,
    url: config.vehicleApiUrl,
    apiKey: config.vehicleApiKey,
    body: { service: 'vehicle_registration', registrationNumber: reg },
    unavailableCode: 'VEHICLE_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Live vehicle registration lookup is not configured yet. Connect an authorized VAHAN/RC provider.',
  });

  const record = payload?.vehicle || payload?.data || payload;
  return normalizeVehicleDetails(record || {}, reg);
}

module.exports = { lookupVehicleRegistration, normalizeVehicleDetails };

