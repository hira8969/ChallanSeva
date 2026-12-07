const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

/**
 * Strictly scoped to API Setu Vehicle Tax Receipt verification only.
 * Must NEVER be invoked for general challan lookup or challan payment.
 */
async function verifyVehicleTaxReceipt({ registrationNumber, receiptNumber, state, chassisLast5, consent, requestId, userId }) {
  if (consent !== true) {
    throw new AppError(400, 'CONSENT_REQUIRED', 'Explicit user consent is required for vehicle tax receipt verification.');
  }

  const reg = String(registrationNumber || '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(reg)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');
  }

  const endpoint = config.apiSetuBaseUrl
    ? `${config.apiSetuBaseUrl.replace(/\/$/, '')}/vehicle-tax-receipt`
    : '';

  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'api_setu_tax_receipt',
    adapterName: 'apiSetuTaxAdapter',
    serviceType: 'tax_receipt',
    userId,
    identifier: reg,
    isAuthorized: config.apiSetuTaxReceiptAuthorized,
    url: endpoint,
    apiKey: config.apiSetuApiKey,
    headers: config.apiSetuClientId ? { 'X-APISETU-CLIENTID': config.apiSetuClientId } : {},
    body: {
      purpose: 'vehicle_tax_receipt_verification',
      registrationNumber: reg,
      receiptNumber: receiptNumber || undefined,
      state: state || undefined,
      chassisLast5: chassisLast5 || undefined,
    },
    unavailableCode: 'TAX_RECEIPT_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'API Setu Vehicle Tax Receipt verification requires approved API Setu credentials and configuration.',
  });

  return {
    purpose: 'vehicle_tax_receipt_verification',
    registrationNumber: reg,
    receiptNumber: String(payload.receiptNumber || payload.receipt_no || receiptNumber || ''),
    taxMode: String(payload.taxMode || payload.tax_mode || ''),
    taxPaidAmount: payload.taxPaidAmount ?? payload.amount ?? null,
    taxPaidDate: payload.taxPaidDate || payload.payment_date || null,
    taxValidFrom: payload.taxValidFrom || payload.valid_from || null,
    taxValidUpto: payload.taxValidUpto || payload.valid_upto || null,
    rtoName: String(payload.rtoName || payload.rto || ''),
    receiptStatus: String(payload.status || 'verified'),
    dataSource: 'api_setu_tax_receipt',
    retrievedAt: new Date().toISOString(),
  };
}

module.exports = { verifyVehicleTaxReceipt };

