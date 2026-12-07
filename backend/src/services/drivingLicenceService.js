const config = require('../config/env');
const { lookupDrivingLicence } = require('../integrations/drivingLicenceAdapter');
const { MODULE_STATUSES, isDateExpired, runModuleLookup } = require('./serviceModuleHelper');

async function verifyDrivingLicence({ licenceNumber, dateOfBirth, consent, requestId, userId }) {
  const ready = config.dlProviderAuthorized && Boolean(config.dlApiUrl && config.dlApiKey);

  return runModuleLookup({
    moduleKey: 'driving_licence',
    title: 'Driving Licence Verification',
    isAuthorized: config.dlProviderAuthorized,
    hasCredentials: ready,
    consent,
    notConnectedMessage: 'Authorized Sarathi / Driving Licence provider is not connected yet. Configure DL_PROVIDER_AUTHORIZED and credentials.',
    officialPortalUrl: 'https://sarathi.parivahan.gov.in/',
    dataSourceLabel: 'Authorized Sarathi DL Registry',
    executor: () => lookupDrivingLicence({ licenceNumber, dateOfBirth, consent, requestId, userId }),
    resolveSuccessStatus: (data) => (isDateExpired(data?.validUpto)
      ? MODULE_STATUSES.EXPIRED
      : MODULE_STATUSES.VERIFIED),
  });
}

module.exports = { verifyDrivingLicence };

