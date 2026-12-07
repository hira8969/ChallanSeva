const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
process.env.RAZORPAY_KEY_SECRET = 'test_payment_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';
process.env.CASHFREE_APP_ID = 'cf_test_app';
process.env.CASHFREE_SECRET_KEY = 'cf_test_secret';
process.env.CASHFREE_WEBHOOK_SECRET = 'cf_webhook_secret';

const app = require('../src/app');
const config = require('../src/config/env');
const gateway = require('../src/services/paymentGateway');
const provider = require('../src/services/challanProvider');
const { verifyVehicleTaxReceipt } = require('../src/integrations/apiSetuTaxAdapter');
const { lookupVehicleRegistration } = require('../src/integrations/vehicleRegistrationAdapter');
const { searchRtoOffices } = require('../src/integrations/rtoDirectory');
const { sanitizeObject } = require('../src/middleware/sanitize');
const { maskSensitivePayload } = require('../src/utils/masking');
const { renderReceiptHtml } = require('../src/templates/receiptTemplate');

test('challan provider adapter accepts complete records and strips unsafe URLs', () => {
  const normalized = provider.normalizeRecord({
    challan_number: 'CH-123',
    vehicle_number: 'dl 01 ab 1234',
    amount: '500',
    status: 'unpaid',
    official_payment_url: 'javascript:alert(1)',
  });
  assert.equal(normalized.challanNumber, 'CH-123');
  assert.equal(normalized.vehicleNumber, 'DL01AB1234');
  assert.equal(normalized.status, 'pending');
  assert.equal(normalized.officialPaymentUrl, undefined);
  assert.equal(provider.normalizeRecord({ challan_number: 'missing fields' }), null);
});

test('Razorpay and Cashfree signatures are checked with constant-time digest comparison', () => {
  const orderId = 'order_test_123';
  const paymentId = 'pay_test_456';
  const signature = crypto.createHmac('sha256', config.razorpayKeySecret).update(`${orderId}|${paymentId}`).digest('hex');
  assert.equal(gateway.verifyCheckoutSignature(orderId, paymentId, signature), true);
  assert.equal(gateway.verifyCheckoutSignature(orderId, paymentId, `${signature.slice(0, -1)}0`), false);

  const rawBody = Buffer.from('{"type":"PAYMENT_SUCCESS_WEBHOOK"}');
  const ts = '1735689600';
  const cfSig = crypto.createHmac('sha256', config.cashfreeWebhookSecret).update(`${ts}${rawBody.toString('utf8')}`).digest('base64');
  assert.equal(gateway.verifyCashfreeWebhookSignature(rawBody, ts, cfSig), true);
  assert.equal(gateway.verifyCashfreeWebhookSignature(Buffer.from('tampered'), ts, cfSig), false);
});

test('Razorpay webhook signatures cover the raw request body', () => {
  const rawBody = Buffer.from('{"event":"payment.captured"}');
  const signature = crypto.createHmac('sha256', config.razorpayWebhookSecret).update(rawBody).digest('hex');
  assert.equal(gateway.verifyWebhookSignature(rawBody, signature), true);
  assert.equal(gateway.verifyWebhookSignature(Buffer.from('changed'), signature), false);
});

test('API Setu Tax Receipt adapter enforces consent and fails closed when unconfigured', async () => {
  await assert.rejects(
    () => verifyVehicleTaxReceipt({ registrationNumber: 'MH12AB1234', consent: false }),
    (err) => err.code === 'CONSENT_REQUIRED' && err.statusCode === 400,
  );
  await assert.rejects(
    () => verifyVehicleTaxReceipt({ registrationNumber: 'MH12AB1234', consent: true }),
    (err) => err.code === 'TAX_RECEIPT_PROVIDER_UNAVAILABLE' && err.statusCode === 503,
  );
  await assert.rejects(
    () => lookupVehicleRegistration({ registrationNumber: 'MH12AB1234', consent: true }),
    (err) => err.code === 'VEHICLE_PROVIDER_UNAVAILABLE' && err.statusCode === 503,
  );
});

test('RTO directory search, NoSQL sanitization, masking, and receipt escaping behave safely', () => {
  const rtoMatches = searchRtoOffices({ query: 'MH12' });
  assert.ok(rtoMatches.some((office) => office.code === 'MH12' && office.city === 'Pune'));

  const dirty = { email: 'user@example.com', $where: '1===1', nested: { 'a.b': 'x', safe: 'ok' } };
  const cleaned = sanitizeObject(dirty);
  assert.equal(cleaned.$where, undefined);
  assert.equal(cleaned.nested['a.b'], undefined);
  assert.equal(cleaned.nested.safe, 'ok');

  const masked = maskSensitivePayload({ password: 'supersecretpassword', token: 'abcdef123456', vehicleNumber: 'DL01AB1234' });
  assert.notEqual(masked.password, 'supersecretpassword');
  assert.equal(masked.vehicleNumber, 'DL01AB1234');

  const html = renderReceiptHtml({
    receiptNumber: 'CSV-123',
    issuedAt: new Date().toISOString(),
    customerName: '<script>alert(1)</script>',
    customerEmail: 'test@chalanseva.in',
    customerPhone: '9876543210',
    serviceName: 'RC Verification',
    amountRupees: 49,
    gstRupees: 8.82,
    totalRupees: 57.82,
    gateway: 'razorpay',
    status: 'captured',
  });
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
});

test('API health, services catalog, RTO directory, and payment channel endpoints respond safely', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 503);
  assert.equal((await health.json()).database, 'disconnected');

  const publicConfig = await fetch(`${base}/api/config`);
  const configBody = await publicConfig.json();
  assert.equal(publicConfig.status, 200);
  assert.equal(configBody.brand, 'CHALAN SEVA.org');
  assert.equal(configBody.challanLookupEnabled, false);
  assert.equal(configBody.isGovernmentSite, false);
  assert.equal(configBody.supportPhone, '');

  const servicesRes = await fetch(`${base}/api/services`);
  const servicesBody = await servicesRes.json();
  assert.equal(servicesRes.status, 200);
  assert.ok(Array.isArray(servicesBody.services) && servicesBody.services.length >= 8);

  const rtoRes = await fetch(`${base}/api/vehicle-services/rto?query=DL01`);
  const rtoBody = await rtoRes.json();
  assert.equal(rtoRes.status, 200);
  assert.equal(rtoBody.offices[0].code, 'DL01');

  const channelRes = await fetch(`${base}/api/challans/payment-channel`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challanNumber: 'DL123456', vehicleNumber: 'DL01AB1234' }),
  });
  const channelBody = await channelRes.json();
  assert.equal(channelRes.status, 200);
  assert.equal(channelBody.directGovernmentSettlementActive, false);
  assert.ok(channelBody.officialPortalUrl.startsWith('https://'));

  const sessionRes = await fetch(`${base}/api/auth/session`);
  const sessionBody = await sessionRes.json();
  assert.equal(sessionRes.status, 200);
  assert.equal(sessionBody.authenticated, false);
  assert.equal(sessionBody.user, null);
});

test('data routes fail closed until MongoDB is connected', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/challans/search`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ searchType: 'vehicle', query: 'DL01AB1234', mobile: '9876543210' }),
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'DATABASE_UNAVAILABLE');
});
