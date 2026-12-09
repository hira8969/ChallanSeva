const fs = require('node:fs');
const path = require('node:path');

const SIGNATURES = new Map([
  ['.pdf', (buf) => buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-'],
  ['.jpg', (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff],
  ['.jpeg', (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff],
  [
    '.png',
    (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  ],
]);

async function verifyUploadedFileSignature(file) {
  if (!file?.path) return false;
  const ext = path.extname(file.originalname || '').toLowerCase();
  const checker = SIGNATURES.get(ext);
  if (!checker) return false;

  const handle = await fs.promises.open(file.path, 'r');
  try {
    const buf = Buffer.alloc(16);
    const { bytesRead } = await handle.read(buf, 0, 16, 0);
    return checker(buf.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

function safeDownloadFilename(name = 'document') {
  const base = path.basename(String(name || 'document')).replace(/[\r\n"\\]/g, '_');
  return base.slice(0, 200) || 'document';
}

function resolveSafeUploadPath(baseDirectory, storedName) {
  const root = path.resolve(baseDirectory);
  const safeName = path.basename(String(storedName || ''));
  if (!safeName || safeName === '.' || safeName === '..') {
    throw new Error('Invalid stored file name.');
  }
  const resolved = path.resolve(root, safeName);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error('Path traversal rejected.');
  }
  return resolved;
}

function isSafeExternalHttpsUrl(rawUrl = '') {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host === '0.0.0.0' || host === '::1' || host.endsWith('.local') || host.endsWith('.internal')) {
    return false;
  }
  // Reject IPv4 private/loopback/link-local ranges and IPv6 literals
  if (/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[0-1])\./.test(host) || host.includes(':')) {
    return false;
  }
  return true;
}

module.exports = {
  verifyUploadedFileSignature,
  safeDownloadFilename,
  resolveSafeUploadPath,
  isSafeExternalHttpsUrl,
};
