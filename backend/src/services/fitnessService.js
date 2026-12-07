const { lookupFitness } = require('../integrations/fitnessAdapter');
const { MODULE_STATUSES, isDateExpired, runModuleLookup, getProviderReadiness } = require('./serviceModuleHelper');

async function verifyFitness({ registrationNumber, consent, requestId, userId }) {
  const readiness = getProviderReadiness();

  return runModuleLookup({
    moduleKey: 'fitness',
    title: 'Fitness Status',
    isAuthorized: readiness.fitness,
    hasCredentials: readiness.fitness,
    consent,
    notConnectedMessage: 'Authorized Fitness Certificate provider is not connected yet. Configure FITNESS_PROVIDER_AUTHORIZED or VEHICLE_PROVIDER_AUTHORIZED.',
    dataSourceLabel: 'Authorized VAHAN Fitness Registry',
    executor: () => lookupFitness({ registrationNumber, consent, requestId, userId }),
    resolveSuccessStatus: (data) => (isDateExpired(data?.fitnessValidUpto)
      ? MODULE_STATUSES.EXPIRED
      : MODULE_STATUSES.VERIFIED),
  });
}

module.exports = { verifyFitness };

