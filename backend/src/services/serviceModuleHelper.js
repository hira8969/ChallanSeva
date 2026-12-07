const config = require('../config/env');

const MODULE_STATUSES = Object.freeze({
  VERIFIED: 'Verified',
  EXPIRED: 'Expired',
  PENDING: 'Pending',
  NOT_CONNECTED: 'Not Connected',
  APPROVAL_REQUIRED: 'Approval Required',
  SERVICE_UNAVAILABLE: 'Service Unavailable',
  VERIFICATION_FAILED: 'Verification Failed',
});

function isDateExpired(dateValue) {
  if (!dateValue) return false;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}

function classifyIntegrationError(error, isAuthorized) {
  if (!isAuthorized || error?.statusCode === 503 || String(error?.code || '').endsWith('UNAVAILABLE')) {
    return isAuthorized ? MODULE_STATUSES.SERVICE_UNAVAILABLE : MODULE_STATUSES.NOT_CONNECTED;
  }
  if (error?.code === 'CONSENT_REQUIRED' || error?.statusCode === 403) {
    return MODULE_STATUSES.APPROVAL_REQUIRED;
  }
  if (error?.statusCode === 504 || error?.code === 'PROVIDER_TIMEOUT' || error?.code === 'PROVIDER_UNREACHABLE') {
    return MODULE_STATUSES.SERVICE_UNAVAILABLE;
  }
  return MODULE_STATUSES.VERIFICATION_FAILED;
}

async function runModuleLookup({
  moduleKey,
  title,
  isAuthorized,
  hasCredentials,
  consent,
  notConnectedMessage,
  officialPortalUrl,
  dataSourceLabel,
  executor,
  resolveSuccessStatus,
}) {
  const checkedAt = new Date().toISOString();

  if (consent !== true) {
    return {
      moduleKey,
      title,
      status: MODULE_STATUSES.APPROVAL_REQUIRED,
      authorized: false,
      dataSource: 'Consent Gate',
      lastCheckedAt: checkedAt,
      message: 'Explicit user consent is required before querying authorized records.',
      errorCode: 'CONSENT_REQUIRED',
      officialPortalUrl: officialPortalUrl || undefined,
      data: null,
    };
  }

  if (!isAuthorized || !hasCredentials) {
    return {
      moduleKey,
      title,
      status: MODULE_STATUSES.NOT_CONNECTED,
      authorized: false,
      dataSource: 'Not Connected',
      lastCheckedAt: checkedAt,
      message: notConnectedMessage,
      errorCode: 'PROVIDER_NOT_CONNECTED',
      officialPortalUrl: officialPortalUrl || undefined,
      data: null,
    };
  }

  try {
    const result = await executor();
    const resolvedStatus = typeof resolveSuccessStatus === 'function'
      ? resolveSuccessStatus(result)
      : MODULE_STATUSES.VERIFIED;

    return {
      moduleKey,
      title,
      status: resolvedStatus,
      authorized: true,
      dataSource: dataSourceLabel || result?.dataSource || 'Authorized Provider',
      lastCheckedAt: result?.retrievedAt || checkedAt,
      message: `${title} retrieved from authorized provider.`,
      officialPortalUrl: officialPortalUrl || undefined,
      data: result,
    };
  } catch (error) {
    return {
      moduleKey,
      title,
      status: classifyIntegrationError(error, isAuthorized && hasCredentials),
      authorized: Boolean(isAuthorized && hasCredentials),
      dataSource: dataSourceLabel || 'Authorized Provider',
      lastCheckedAt: checkedAt,
      message: error?.message || `${title} verification failed.`,
      errorCode: error?.code || 'VERIFICATION_FAILED',
      officialPortalUrl: officialPortalUrl || undefined,
      data: null,
    };
  }
}

function getProviderReadiness() {
  return {
    vehicle: config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey),
    challan: config.challanProviderAuthorized && Boolean(config.challanApiUrl && config.challanApiKey),
    taxReceipt: config.apiSetuTaxReceiptAuthorized && Boolean(config.apiSetuBaseUrl && config.apiSetuApiKey),
    insurance: (config.insuranceProviderAuthorized && Boolean(config.insuranceApiUrl && config.insuranceApiKey))
      || (config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey)),
    puc: (config.pucProviderAuthorized && Boolean(config.pucApiUrl && config.pucApiKey))
      || (config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey)),
    fitness: (config.fitnessProviderAuthorized && Boolean(config.fitnessApiUrl && config.fitnessApiKey))
      || (config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey)),
    drivingLicence: config.dlProviderAuthorized && Boolean(config.dlApiUrl && config.dlApiKey),
    fastag: config.fastagProviderAuthorized && Boolean(config.fastagApiUrl && config.fastagApiKey),
  };
}

module.exports = {
  MODULE_STATUSES,
  isDateExpired,
  classifyIntegrationError,
  runModuleLookup,
  getProviderReadiness,
};

