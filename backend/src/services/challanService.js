const config = require('../config/env');
const { lookupChallans } = require('../integrations/challanLookupAdapter');
const { getOfficialPaymentChannel } = require('../integrations/challanPaymentAdapter');
const { MODULE_STATUSES, runModuleLookup } = require('./serviceModuleHelper');

const OFFICIAL_ECHALLAN_PORTAL = 'https://echallan.parivahan.gov.in/';

async function verifyChallans({ registrationNumber, searchType = 'vehicle', state, consent, requestId, userId }) {
  const ready = config.challanProviderAuthorized && Boolean(config.challanApiUrl && config.challanApiKey);

  const moduleResult = await runModuleLookup({
    moduleKey: 'challans',
    title: 'Traffic Challan Intelligence',
    isAuthorized: config.challanProviderAuthorized,
    hasCredentials: ready,
    consent,
    notConnectedMessage: 'No authorized e-Challan provider is connected. Use the official Parivahan e-Challan portal to inspect and settle traffic challans.',
    officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
    dataSourceLabel: 'Authorized e-Challan Provider',
    executor: async () => {
      const records = await lookupChallans({
        searchType,
        query: registrationNumber,
        state,
        requestId,
        userId,
      });

      const pending = records.filter((item) => ['pending', 'under_process', 'processing', 'unknown'].includes(item.status));
      const paid = records.filter((item) => ['paid', 'disposed'].includes(item.status));
      const disputed = records.filter((item) => item.status === 'disputed');
      const totalPendingAmount = pending.reduce((sum, item) => sum + Number(item.amount || 0), 0);

      const enrichedRecords = records.map((record) => ({
        ...record,
        paymentChannel: getOfficialPaymentChannel(record),
      }));

      return {
        registrationNumber,
        records: enrichedRecords,
        pendingCount: pending.length,
        paidCount: paid.length,
        disputedCount: disputed.length,
        totalPendingAmount,
        officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
        paymentSupported: config.paymentConfigured,
        dataSource: 'authorized_provider',
        retrievedAt: new Date().toISOString(),
      };
    },
    resolveSuccessStatus: (data) => ((data?.pendingCount || 0) > 0
      ? MODULE_STATUSES.PENDING
      : MODULE_STATUSES.VERIFIED),
  });

  return moduleResult;
}

module.exports = { verifyChallans, OFFICIAL_ECHALLAN_PORTAL };

