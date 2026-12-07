const { lookupChallans, normalizeRecord, normalizeStatus } = require('../integrations/challanLookupAdapter');

async function lookup({ searchType, query, state, requestId, userId }) {
  return lookupChallans({ searchType, query, state, requestId, userId });
}

module.exports = { lookup, normalizeRecord, normalizeStatus };
