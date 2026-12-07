function maskString(value = '', visibleStart = 2, visibleEnd = 2) {
  const str = String(value || '').trim();
  if (!str) return '';
  if (str.length <= visibleStart + visibleEnd) return '*'.repeat(str.length);
  return `${str.slice(0, visibleStart)}${'*'.repeat(Math.max(2, str.length - visibleStart - visibleEnd))}${str.slice(-visibleEnd)}`;
}

function maskEmail(email = '') {
  const str = String(email || '').trim();
  const [local, domain] = str.split('@');
  if (!local || !domain) return maskString(str, 1, 1);
  return `${maskString(local, 2, 1)}@${domain}`;
}

function maskPhone(phone = '') {
  return maskString(phone, 2, 4);
}

const SENSITIVE_KEYS = new Set([
  'password', 'passwordhash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'apikey', 'api_key', 'authorization', 'otp', 'signature',
  'chassisnumber', 'enginenumber', 'aadhaar', 'pan',
]);

function maskSensitivePayload(input) {
  if (Array.isArray(input)) return input.map(maskSensitivePayload);
  if (!input || typeof input !== 'object' || input instanceof Date) return input;
  const output = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      output[key] = typeof value === 'string' && value.length > 4 ? maskString(value, 0, 4) : '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      output[key] = maskSensitivePayload(value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

module.exports = { maskString, maskEmail, maskPhone, maskSensitivePayload };

