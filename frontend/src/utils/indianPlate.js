import { normalizeRegNo } from './formatters'

const STATE_NAMES = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  CH: 'Chandigarh',
  DD: 'Dadra & Nagar Haveli and Daman & Diu',
  DL: 'Delhi',
  DN: 'Dadra & Nagar Haveli and Daman & Diu',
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
}

export function validateIndianPlate(value) {
  const cleaned = normalizeRegNo(value)
  if (!cleaned) {
    return { valid: false, normalized: '', message: 'Enter a vehicle registration number.' }
  }
  const bhMatch = cleaned.match(/^([0-9]{2})BH([0-9]{4})([A-Z]{1,2})$/)
  if (bhMatch) {
    return {
      valid: true,
      normalized: cleaned,
      stateCode: 'BH',
      stateName: 'Bharat Series (Pan-India)',
      rtoCode: `${bhMatch[1]}BH`,
    }
  }
  const stdMatch = cleaned.match(/^([A-Z]{2})([0-9]{1,2})([A-Z]{0,3})([0-9]{1,4})$/)
  if (!stdMatch) {
    return {
      valid: false,
      normalized: cleaned,
      message: 'Use a valid Indian plate format (e.g. OD02AB1234, MH12AB1234, or 22BH1234AA).',
    }
  }
  const stateCode = stdMatch[1]
  const stateName = STATE_NAMES[stateCode]
  if (!stateName) {
    return {
      valid: false,
      normalized: cleaned,
      message: `State/UT code "${stateCode}" is not a recognized Indian RTO prefix.`,
    }
  }
  return {
    valid: true,
    normalized: cleaned,
    stateCode,
    stateName,
    rtoCode: `${stateCode}${stdMatch[2].padStart(2, '0')}`,
  }
}

