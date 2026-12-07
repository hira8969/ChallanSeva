const config = require('../config/env');
const AppError = require('../utils/AppError');

const OFFICIAL_STATE_ECHALLAN_PORTALS = {
  ALL: 'https://echallan.parivahan.gov.in/index/accused-challan',
  VIRTUAL_COURT: 'https://vcourts.gov.in/virtualcourt/',
};

/**
 * Provides authorized official payment redirect metadata or invokes a configured
 * authorized challan settlement partner. Never fakes or claims direct government settlement.
 */
async function getOfficialPaymentChannel({ challanNumber, vehicleNumber, state }) {
  const challan = String(challanNumber || '').trim();
  if (!challan) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Challan number is required.');
  }

  return {
    challanNumber: challan,
    vehicleNumber: vehicleNumber ? String(vehicleNumber).replace(/[\s-]/g, '').toUpperCase() : undefined,
    state: state || 'Pan-India',
    directGovernmentSettlementActive: false,
    officialPortalUrl: OFFICIAL_STATE_ECHALLAN_PORTALS.ALL,
    virtualCourtUrl: OFFICIAL_STATE_ECHALLAN_PORTALS.VIRTUAL_COURT,
    assistanceAvailable: config.paymentConfigured,
    notice: 'Government traffic challan penalties are settled through the official Parivahan eChallan / Virtual Court authority. CHALAN SEVA.org assistance fees are separate.',
  };
}

module.exports = { getOfficialPaymentChannel, OFFICIAL_STATE_ECHALLAN_PORTALS };

