const config = require('../config/env');
const { verifyVehicleTaxReceipt } = require('../integrations/apiSetuTaxAdapter');
const { MODULE_STATUSES, isDateExpired, runModuleLookup } = require('./serviceModuleHelper');

async function verifyTax({ registrationNumber, receiptNumber, state, chassisLast5, consent, requestId, userId }) {
  const ready = config.apiSetuTaxReceiptAuthorized && Boolean(config.apiSetuBaseUrl && config.apiSetuApiKey);

  return runModuleLookup({
    moduleKey: 'tax',
    title: 'Tax Status',
    isAuthorized: config.apiSetuTaxReceiptAuthorized,
    hasCredentials: ready,
    consent,
    notConnectedMessage: 'API Setu Vehicle Tax Receipt verification requires approved API Setu credentials (API_SETU_TAX_RECEIPT_AUTHORIZED=true).',
    dataSourceLabel: 'API Setu Vehicle Tax Receipt',
    executor: () => verifyVehicleTaxReceipt({
      registrationNumber,
      receiptNumber,
      state,
      chassisLast5,
      consent,
      requestId,
      userId,
    }),
    resolveSuccessStatus: (data) => (isDateExpired(data?.taxValidUpto)
      ? MODULE_STATUSES.EXPIRED
      : MODULE_STATUSES.VERIFIED),
  });
}

module.exports = { verifyTax };

