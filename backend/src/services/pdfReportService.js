function escapePdfText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function wrapLine(text, maxChars = 84) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current ? `${current} ${word}` : word).length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a lightweight, standards-compliant PDF 1.4 buffer containing
 * strictly permitted vehicle compliance & module status details.
 */
function generateVehicleReportPdf(report) {
  const rows = [];
  const addHeading = (text) => rows.push({ text, bold: true, size: 13, gapBefore: 10 });
  const addLine = (text) => {
    for (const part of wrapLine(text, 84)) {
      rows.push({ text: part, bold: false, size: 10, gapBefore: 0 });
    }
  };

  rows.push({ text: 'CHALAN SEVA.org - UNIVERSAL VEHICLE COMPLIANCE REPORT', bold: true, size: 15, gapBefore: 0 });
  addLine(`Report ID: ${report.reportId}`);
  addLine(`Generated At: ${report.generatedAt}`);
  addLine(`Registration Number: ${report.registrationNumber} (${report.plateInfo?.stateName || 'India'} - RTO ${report.plateInfo?.rtoCode || 'N/A'})`);

  addHeading('Permitted Vehicle Summary');
  const vf = report.permittedVehicleFields || {};
  if (vf.statusNote) {
    addLine(`Notice: ${vf.statusNote}`);
  } else {
    addLine(`Manufacturer / Model: ${vf.manufacturer || 'N/A'} ${vf.model || ''}`);
    addLine(`Vehicle Class / Fuel: ${vf.vehicleClass || 'N/A'} | ${vf.fuelType || 'N/A'}`);
    addLine(`Registration Authority / Status: ${vf.registrationAuthority || 'N/A'} | ${vf.vehicleStatus || 'N/A'}`);
    addLine(`Insurance Valid Upto: ${vf.insuranceValidity || 'Not Available'} | Fitness Valid Upto: ${vf.fitnessValidity || 'Not Available'}`);
  }

  addHeading('Module Verification Status');
  for (const mod of report.moduleStatuses || []) {
    addLine(`[${mod.status}] ${mod.title} - Source: ${mod.dataSource || 'Not Connected'}`);
    if (mod.message) addLine(`  Note: ${mod.message}`);
  }

  addHeading('Official Channels & Privacy Notice');
  addLine(`Official Parivahan e-Challan Portal: ${report.officialEchallanPortal || 'https://echallan.parivahan.gov.in/'}`);
  addLine(report.complianceNote || '');

  const streamCommands = ['BT'];
  let y = 760;
  for (const row of rows) {
    y -= row.gapBefore;
    if (y < 52) break;
    const fontKey = row.bold ? 'F2' : 'F1';
    streamCommands.push(`/${fontKey} ${row.size} Tf`);
    streamCommands.push(`1 0 0 1 48 ${y} Tm (${escapePdfText(row.text)}) Tj`);
    y -= row.size + 5;
  }
  streamCommands.push('ET');
  const contentStream = streamCommands.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

module.exports = { generateVehicleReportPdf };

