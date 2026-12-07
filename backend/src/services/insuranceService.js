const { lookupInsurance } = require('../integrations/insuranceAdapter');
const { MODULE_STATUSES, isDateExpired, runModuleLookup, getProviderReadiness } = require('./serviceModuleHelper');

async function verifyInsurance({ registrationNumber, consent, requestId, userId }) {
  const readiness = getProviderReadiness();

  return runModuleLookup({
    moduleKey: 'insurance',
    title: 'Insurance Status',
    isAuthorized: readiness.insurance,
    hasCredentials: readiness.insurance,
    consent,
    notConnectedMessage: 'Authorized motor insurance provider is not connected yet. Configure INSURANCE_PROVIDER_AUTHORIZED or VEHICLE_PROVIDER_AUTHORIZED.',
    dataSourceLabel: 'Authorized Insurance Registry',
    executor: () => lookupInsurance({ registrationNumber, consent, requestId, userId }),
    resolveSuccessStatus: (data) => (isDateExpired(data?.insuranceValidUpto)
      ? MODULE_STATUSES.EXPIRED
      : MODULE_STATUSES.VERIFIED),
  });
}

module.exports = { verifyInsurance };

