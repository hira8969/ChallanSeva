const STATE_CODES = Object.freeze({
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  CH: 'Chandigarh',
  DD: 'Dadra and Nagar Haveli and Daman and Diu',
  DL: 'Delhi',
  DN: 'Dadra and Nagar Haveli and Daman and Diu',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  TS: 'Telangana',
  TG: 'Telangana',
  UK: 'Uttarakhand',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal',
});

// Standard Indian RTO format (e.g., OD02AB1234, DL1CAB1234, MH12A1234) or BH series (22BH1234AA)
const STANDARD_INDIAN_PLATE_REGEX = /^([A-Z]{2})([0-9]{1,2})([A-Z]{0,3})([0-9]{1,4})$/;
const BH_SERIES_PLATE_REGEX = /^([0-9]{2})BH([0-9]{4})([A-Z]{1,2})$/;

function normalizeRegistrationNumber(value) {
  return String(value || '').replace(/[\s-]/g, '').toUpperCase().trim();
}

function parseIndianRegistrationNumber(value) {
  const normalized = normalizeRegistrationNumber(value);
  if (!normalized) {
    return { valid: false, normalized: '', reason: 'Enter a vehicle registration number.' };
  }

  const bhMatch = normalized.match(BH_SERIES_PLATE_REGEX);
  if (bhMatch) {
    return {
      valid: true,
      normalized,
      format: 'BH_SERIES',
      stateCode: 'BH',
      stateName: 'Bharat Series (Pan-India)',
      rtoCode: `${bhMatch[1]}BH`,
    };
  }

  const stdMatch = normalized.match(STANDARD_INDIAN_PLATE_REGEX);
  if (!stdMatch) {
    return {
      valid: false,
      normalized,
      reason: 'Enter a valid Indian registration number (e.g. OD02AB1234, MH12AB1234, or 22BH1234AA).',
    };
  }

  const stateCode = stdMatch[1];
  const stateName = STATE_CODES[stateCode];
  if (!stateName) {
    return {
      valid: false,
      normalized,
      reason: `Unrecognized Indian state/UT code "${stateCode}". Verify the registration number.`,
    };
  }

  return {
    valid: true,
    normalized,
    format: 'STATE_RTO',
    stateCode,
    stateName,
    rtoCode: `${stateCode}${stdMatch[2].padStart(2, '0')}`,
  };
}

module.exports = {
  STATE_CODES,
  normalizeRegistrationNumber,
  parseIndianRegistrationNumber,
};

