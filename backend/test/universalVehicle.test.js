const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../src/app');
const { parseIndianRegistrationNumber } = require('../src/utils/indianPlate');
const { generateVehicleReportPdf } = require('../src/services/pdfReportService');

function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('Indian registration plate validator parses standard RTO and BH series numbers', () => {
  const od = parseIndianRegistrationNumber('od 02 ab 1234');
  assert.equal(od.valid, true);
  assert.equal(od.normalized, 'OD02AB1234');
  assert.equal(od.stateCode, 'OD');
  assert.equal(od.stateName, 'Odisha');
  assert.equal(od.rtoCode, 'OD02');

  const bh = parseIndianRegistrationNumber('22BH1234AA');
  assert.equal(bh.valid, true);
  assert.equal(bh.format, 'BH_SERIES');
  assert.equal(bh.stateCode, 'BH');

  const invalidState = parseIndianRegistrationNumber('XX99ZZ9999');
  assert.equal(invalidState.valid, false);
});

test('Universal Vehicle Lookup validates consent & plate and returns honest Not Connected statuses', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const missingConsent = await fetch(`${baseUrl}/api/vehicle/lookup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ registrationNumber: 'OD02AB1234', consent: false }),
    });
    assert.equal(missingConsent.status, 400);

    const invalidPlate = await fetch(`${baseUrl}/api/vehicle/lookup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ registrationNumber: 'ZZ00ZZ0000', consent: true }),
    });
    assert.equal(invalidPlate.status, 400);

    const ok = await fetch(`${baseUrl}/api/vehicle/lookup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ registrationNumber: 'OD02AB1234', phone: '9876543210', consent: true }),
    });
    assert.equal(ok.status, 200);
    const body = await ok.json();
    assert.equal(body.registrationNumber, 'OD02AB1234');
    assert.equal(body.customerPhone, '9876543210');
    assert.equal(body.plateInfo.stateName, 'Odisha');
    assert.equal(Array.isArray(body.cards), true);
    assert.equal(body.cards.length, 8);
    assert.equal(body.cards.every((card) => card.status === 'Not Connected' || card.status === 'Approval Required'), true);
    assert.equal(body.officialEchallanPortal, 'https://echallan.parivahan.gov.in/');

    const otpReq = await fetch(`${baseUrl}/api/vehicle/otp/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ registrationNumber: 'OD02AB1234', phone: '9876543210' }),
    });
    assert.equal(otpReq.status, 503);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Per-module vehicle endpoints, snapshot GET, and PDF report download work cleanly', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const snapshotRes = await fetch(`${baseUrl}/api/vehicle/OD02AB1234`);
    assert.equal(snapshotRes.status, 200);
    const snapshot = await snapshotRes.json();
    assert.equal(snapshot.registrationNumber, 'OD02AB1234');
    assert.equal(snapshot.cards.length, 8);

    for (const sub of ['challans', 'insurance', 'puc', 'fitness', 'tax', 'fastag']) {
      const modRes = await fetch(`${baseUrl}/api/vehicle/OD02AB1234/${sub}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ consent: true }),
      });
      assert.equal(modRes.status, 200);
      const modJson = await modRes.json();
      assert.equal(modJson.registrationNumber, 'OD02AB1234');
      assert.equal(modJson.module.status, 'Not Connected');
    }

    const reportJsonRes = await fetch(`${baseUrl}/api/vehicle/OD02AB1234/report`);
    assert.equal(reportJsonRes.status, 200);
    const reportBody = await reportJsonRes.json();
    assert.equal(reportBody.report.registrationNumber, 'OD02AB1234');

    const pdfRes = await fetch(`${baseUrl}/api/vehicle/OD02AB1234/report?format=pdf`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 8).toString('utf8'), '%PDF-1.4');
    assert.equal(pdfBuf.toString('utf8').includes('OD02AB1234'), true);

    const directPdf = generateVehicleReportPdf(reportBody.report);
    assert.equal(directPdf.toString('utf8').trimEnd().endsWith('%%EOF'), true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

