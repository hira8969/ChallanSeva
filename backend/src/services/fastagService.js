const config = require('../config/env');
const { lookupFastag } = require('../integrations/fastagAdapter');
const { MODULE_STATUSES, runModuleLookup } = require('./serviceModuleHelper');

async function verifyFastag({ vehicleNumber, tagId, consent, requestId, userId }) {
  const ready = config.fastagProviderAuthorized && Boolean(config.fastagApiUrl && config.fastagApiKey);

  return runModuleLookup({
    moduleKey: 'fastag',
    title: 'FASTag Status',
    isAuthorized: config.fastagProviderAuthorized,
    hasCredentials: ready,
    consent,
    notConnectedMessage: 'Authorized NETC FASTag provider is not connected yet. Configure FASTAG_PROVIDER_AUTHORIZED and credentials.',
    dataSourceLabel: 'Authorized NETC FASTag Registry',
    executor: () => lookupFastag({ vehicleNumber, tagId, consent, requestId, userId }),
    resolveSuccessStatus: (data) => {
      const tagStatus = String(data?.tagStatus || '').toUpperCase();
      if (tagStatus.includes('BLACKLIST') || tagStatus.includes('SUSPEND')) {
        return MODULE_STATUSES.PENDING;
      }
      return MODULE_STATUSES.VERIFIED;
    },
  });
}

module.exports = { verifyFastag };

