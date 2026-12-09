const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('../src/config/db');
const app = require('../src/app');
const config = require('../src/config/env');
const { createTokens, JWT_ISSUER, JWT_AUDIENCE } = require('../src/services/authTokenService');
const { sanitizeObject, mongoSanitize } = require('../src/middleware/sanitize');
const { strongPasswordSchema } = require('../src/validators/schemas');
const {
  verifyUploadedFileSignature,
  safeDownloadFilename,
  resolveSafeUploadPath,
  isSafeExternalHttpsUrl,
} = require('../src/utils/fileSecurity');

test('Mongoose enforces strictQuery and sanitizeFilter for NoSQL defense-in-depth', () => {
  assert.equal(mongoose.get('strictQuery'), true);
  assert.equal(mongoose.get('sanitizeFilter'), true);
});

test('createTokens binds tokenVersion, issuer, audience, and separates access/refresh token types', () => {
  const { accessToken, refreshToken } = createTokens({ _id: '507f1f77bcf86cd799439011', role: 'customer', tokenVersion: 3 });

  const accessPayload = jwt.verify(accessToken, config.jwtSecret, {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  assert.equal(accessPayload.type, 'access');
  assert.equal(accessPayload.tokenVersion, 3);
  assert.equal(accessPayload.role, 'customer');

  const refreshPayload = jwt.verify(refreshToken, config.jwtRefreshSecret, {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  assert.equal(refreshPayload.type, 'refresh');
  assert.equal(refreshPayload.tokenVersion, 3);
  assert.notEqual(refreshPayload.type, 'access');
});

test('strongPasswordSchema rejects weak passwords and accepts strong ones', () => {
  assert.equal(strongPasswordSchema.safeParse('short1A').success, false);
  assert.equal(strongPasswordSchema.safeParse('alllowercase123').success, false);
  assert.equal(strongPasswordSchema.safeParse('NoNumbersHereAtAll').success, false);
  assert.equal(strongPasswordSchema.safeParse('StrongPass2026').success, true);
});

test('mongoSanitize defeats NoSQL injection, Prototype Pollution, and HTTP Parameter Pollution', () => {
  const polluted = JSON.parse('{"email":"a@b.com","$where":"1==1","__proto__":{"isAdmin":true},"constructor":{"x":1}}');
  const cleanBody = sanitizeObject(polluted);
  assert.equal(cleanBody.$where, undefined);
  assert.equal(Object.prototype.isAdmin, undefined);
  assert.equal(Object.hasOwn(cleanBody, '__proto__'), false);
  assert.equal(Object.hasOwn(cleanBody, 'constructor'), false);

  const req = {
    body: { nested: { 'a.b': 'evil', safe: 'ok' } },
    params: { id: '123' },
    query: { status: ['open', 'closed'], $ne: 'x', evilObj: { $gt: '' } },
  };
  mongoSanitize(req, {}, () => {});
  assert.equal(req.query.status, 'closed');
  assert.equal(req.query.$ne, undefined);
  assert.equal(req.query.evilObj, undefined);
  assert.equal(req.body.nested['a.b'], undefined);
  assert.equal(req.body.nested.safe, 'ok');
});

test('fileSecurity verifies magic bytes, safe path containment, and blocks SSRF/unsafe filenames', async () => {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'chalanseva-sec-'));
  try {
    const validPdf = path.join(tmpDir, 'notice.pdf');
    await fs.promises.writeFile(validPdf, Buffer.from('%PDF-1.7\n1 0 obj\n'));
    assert.equal(await verifyUploadedFileSignature({ path: validPdf, originalname: 'notice.pdf' }), true);

    const fakePdf = path.join(tmpDir, 'fake.pdf');
    await fs.promises.writeFile(fakePdf, Buffer.from('<html><script>alert(1)</script></html>'));
    assert.equal(await verifyUploadedFileSignature({ path: fakePdf, originalname: 'fake.pdf' }), false);

    const validPng = path.join(tmpDir, 'photo.png');
    await fs.promises.writeFile(validPng, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]));
    assert.equal(await verifyUploadedFileSignature({ path: validPng, originalname: 'photo.png' }), true);

    const fakeJpg = path.join(tmpDir, 'fake.jpg');
    await fs.promises.writeFile(fakeJpg, Buffer.from('MZ\x90\x00'));
    assert.equal(await verifyUploadedFileSignature({ path: fakeJpg, originalname: 'fake.jpg' }), false);

    const safePath = resolveSafeUploadPath(tmpDir, '../../notice.pdf');
    assert.equal(safePath, path.resolve(tmpDir, 'notice.pdf'));
    assert.throws(() => resolveSafeUploadPath(tmpDir, '..'), /Invalid stored file name/);
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  }

  assert.equal(safeDownloadFilename('../../etc/passwd\r\n"bad".pdf'), 'passwd___bad_.pdf');

  assert.equal(isSafeExternalHttpsUrl('https://api.apisetu.gov.in/certificate/v3'), true);
  assert.equal(isSafeExternalHttpsUrl('http://api.apisetu.gov.in/v3'), false);
  assert.equal(isSafeExternalHttpsUrl('https://127.0.0.1/admin'), false);
  assert.equal(isSafeExternalHttpsUrl('https://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeExternalHttpsUrl('https://10.0.0.5/internal'), false);
  assert.equal(isSafeExternalHttpsUrl('https://localhost:8080/api'), false);
});

test('API enforces strict security headers, CSRF Origin guard, scanner blocking, Content-Type & Host validation', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const cfg = await fetch(`${base}/api/config`);
  assert.equal(cfg.status, 200);
  assert.equal(cfg.headers.get('x-powered-by'), null);
  assert.equal(cfg.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(cfg.headers.get('cache-control'), 'no-store');
  assert.ok(cfg.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));

  const csrfBlocked = await fetch(`${base}/api/vehicle/lookup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://evil-attacker.example' },
    body: JSON.stringify({ registrationNumber: 'OD02AB1234', consent: true }),
  });
  assert.equal(csrfBlocked.status, 403);
  assert.equal((await csrfBlocked.json()).error?.code, 'CSRF_ORIGIN_REJECTED');

  const textPlainRejected = await fetch(`${base}/api/vehicle/lookup`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: '{"registrationNumber":"OD02AB1234","consent":true}',
  });
  assert.equal(textPlainRejected.status, 415);

  const envProbe = await fetch(`${base}/.env`);
  assert.equal(envProbe.status, 404);

  const traversalStatus = await new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port,
      path: '/api/%2e%2e/etc/passwd',
    }, (res) => resolve(res.statusCode));
    req.on('error', reject);
    req.end();
  });
  assert.equal(traversalStatus, 400);

  const hostStatus = await new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port,
      path: '/api/config',
      headers: { Host: 'evil.com@internal' },
    }, (res) => resolve(res.statusCode));
    req.on('error', reject);
    req.end();
  });
  assert.equal(hostStatus, 400);
});
