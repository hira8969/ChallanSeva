const config = require('../config/env');
const AppError = require('../utils/AppError');
const { executeProviderRequest } = require('./centralApiService');

const normalizeStatus = (value) => {
  const status = String(value || '').toLowerCase().replace(/[\s/-]+/g, '_');
  if (['pending', 'unpaid', 'challaned'].includes(status)) return 'pending';
  if (['paid', 'settled', 'closed'].includes(status)) return 'paid';
  if (['processing', 'under_process', 'under_review', 'court', 'virtual_court'].includes(status)) {
    return status === 'processing' ? 'processing' : 'under_process';
  }
  if (['failed', 'payment_failed'].includes(status)) return 'failed';
  if (['disputed', 'contested'].includes(status)) return 'disputed';
  if (['disposed', 'cancelled', 'canceled'].includes(status)) return 'disposed';
  return 'unknown';
};

function sanitizeHttpsUrl(candidateUrl) {
  if (!candidateUrl) return undefined;
  try {
    const parsed = new URL(candidateUrl);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return undefined;
  }
  return undefined;
}

function normalizeRecord(record) {
  const challanNumber = String(record.challan_number || record.challanNumber || record.id || '').trim();
  const vehicleNumber = String(record.vehicle_number || record.vehicleNumber || '').replace(/[\s-]/g, '').toUpperCase();
  const amount = Number(record.amount ?? record.amount_inr);
  if (!challanNumber || !vehicleNumber || !Number.isFinite(amount) || amount < 0) return null;

  return {
    providerId: String(record.id || record.provider_id || ''),
    challanNumber,
    vehicleNumber,
    state: record.state ? String(record.state) : undefined,
    issuedAt: record.date_time || record.issued_at || record.issuedAt || null,
    issuingAuthority: String(record.issuing_authority || record.issuingAuthority || record.authority || ''),
    location: String(record.location || ''),
    violation: String(record.violation || record.offence || ''),
    legalSection: String(record.section || record.legal_section || record.legalSection || ''),
    amount,
    status: normalizeStatus(record.status),
    officialPaymentUrl: sanitizeHttpsUrl(record.official_payment_url || record.officialPaymentUrl),
    receiptUrl: sanitizeHttpsUrl(record.receipt_url || record.receiptUrl),
    dataSource: 'authorized_provider',
    sourceRetrievedAt: new Date(),
  };
}

async function lookupChallans({ searchType, query, state, requestId, userId }) {
  const payload = await executeProviderRequest({
    requestId,
    providerCode: 'echallan_lookup',
    adapterName: 'challanLookupAdapter',
    serviceType: 'challan',
    userId,
    identifier: query,
    isAuthorized: config.challanProviderAuthorized,
    url: config.challanApiUrl,
    apiKey: config.challanApiKey,
    body: { type: searchType, query, state: state || undefined },
    unavailableCode: 'CHALLAN_PROVIDER_UNAVAILABLE',
    unavailableMessage: 'Live challan lookup is not available yet because no authorized e-Challan provider is configured.',
  });

  if (!payload || !Array.isArray(payload.records)) {
    throw new AppError(502, 'CHALLAN_PROVIDER_INVALID_RESPONSE', 'The authorized data provider returned an unsupported response.');
  }

  const records = payload.records.map(normalizeRecord);
  if (records.some((record) => !record)) {
    throw new AppError(502, 'CHALLAN_PROVIDER_INVALID_RESPONSE', 'The authorized data provider returned incomplete challan details.');
  }

  return records;
}

module.exports = { lookupChallans, normalizeRecord, normalizeStatus };

