function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderReceiptHtml({ receiptNumber, invoiceNumber, issuedAt, customerName, customerEmail, customerPhone, serviceName, vehicleNumber, challanNumber, amountRupees, gstRupees, totalRupees, gateway, paymentId, status }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>CHALAN SEVA.org Receipt ${escapeHtml(receiptNumber)}</title>
  <style>
    body { font-family: Inter, Arial, sans-serif; color: #0f172a; margin: 32px; background: #f8fafc; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 32px; }
    .head { display: flex; justify-content: space-between; border-bottom: 2px solid #0a1e36; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { margin: 0; color: #0a1e36; font-size: 22px; }
    .meta { color: #475569; font-size: 13px; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 14px; }
    th { color: #64748b; font-weight: 600; }
    .total { font-weight: 700; font-size: 16px; color: #0a1e36; }
    .note { margin-top: 24px; padding: 12px; background: #f1f5f9; border-radius: 8px; font-size: 12px; color: #475569; }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div>
        <h1>CHALAN SEVA.org</h1>
        <div class="meta">Your Vehicle. Your Information. One Platform.</div>
      </div>
      <div>
        <div><strong>Receipt:</strong> ${escapeHtml(receiptNumber)}</div>
        ${invoiceNumber ? `<div class="meta">Invoice: ${escapeHtml(invoiceNumber)}</div>` : ''}
        <div class="meta">Date: ${escapeHtml(new Date(issuedAt).toLocaleString('en-IN'))}</div>
      </div>
    </div>
    <table>
      <tbody>
        <tr><th>Customer</th><td>${escapeHtml(customerName)} (${escapeHtml(customerEmail)} · ${escapeHtml(customerPhone)})</td></tr>
        <tr><th>Service</th><td>${escapeHtml(serviceName)}</td></tr>
        ${vehicleNumber ? `<tr><th>Vehicle Number</th><td>${escapeHtml(vehicleNumber)}</td></tr>` : ''}
        ${challanNumber ? `<tr><th>Challan Reference</th><td>${escapeHtml(challanNumber)}</td></tr>` : ''}
        <tr><th>Gateway &amp; Payment ID</th><td>${escapeHtml(String(gateway || '').toUpperCase())} · ${escapeHtml(paymentId || 'Pending')}</td></tr>
        <tr><th>Status</th><td>${escapeHtml(String(status || '').toUpperCase())}</td></tr>
        <tr><th>Base Amount</th><td>INR ${Number(amountRupees).toFixed(2)}</td></tr>
        <tr><th>Taxes / GST</th><td>INR ${Number(gstRupees || 0).toFixed(2)}</td></tr>
        <tr class="total"><th>Total Paid</th><td>INR ${Number(totalRupees).toFixed(2)}</td></tr>
      </tbody>
    </table>
    <div class="note">
      CHALAN SEVA.org is a partnership firm operating as an independent private automotive services platform. This receipt reflects platform service or gateway transactions verified on our servers. Official government challan settlement receipts remain governed by the respective state traffic police / Parivahan authority.
    </div>
  </div>
</body>
</html>`;
}

module.exports = { renderReceiptHtml };

