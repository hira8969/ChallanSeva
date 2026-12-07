const { lookupPuc } = require('../integrations/pucAdapter');
const { MODULE_STATUSES, isDateExpired, runModuleLookup, getProviderReadiness } = require('./serviceModuleHelper');

async function verifyPuc({ registrationNumber, consent, requestId, userId }) {
  const readiness = getProviderReadiness();

  return runModuleLookup({
    moduleKey: 'puc',
    title: 'PUC Status',
    isAuthorized: readiness.puc,
    hasCredentials: readiness.puc,
    consent,
    notConnectedMessage: 'Authorized PUC verification provider is not connected yet. Configure PUC_PROVIDER_AUTHORIZED or VEHICLE_PROVIDER_AUTHORIZED.',
    dataSourceLabel: 'Authorized PUCC Registry',
    executor: () => lookupPuc({ registrationNumber, consent, requestId, userId }),
    resolveSuccessStatus: (data) => (isDateExpired(data?.pucValidUpto)
      ? MODULE_STATUSES.EXPIRED
      : MODULE_STATUSES.VERIFIED),
  });
}

module.exports = { verifyPuc };

