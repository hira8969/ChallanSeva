const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config/env');

const privateUploadDirectory = path.resolve(__dirname, '../../private-uploads');
fs.mkdirSync(privateUploadDirectory, { recursive: true });

async function uploadToCloudinary({ filePath, originalName, folder = 'chalanseva/documents' }) {
  if (!config.cloudinaryConfigured) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${crypto.randomUUID()}-${path.basename(originalName, path.extname(originalName)).replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}&type=authenticated${config.cloudinaryApiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const fileBuffer = await fs.promises.readFile(filePath);
  const form = new FormData();
  form.append('file', new Blob([fileBuffer]), path.basename(originalName));
  form.append('api_key', config.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('type', 'authenticated');
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudinaryCloudName)}/auto/upload`;
  const response = await fetch(endpoint, { method: 'POST', body: form, signal: AbortSignal.timeout(20000) });
  if (!response.ok) return null;

  const payload = await response.json();
  return {
    provider: 'cloudinary',
    publicId: payload.public_id,
    secureUrl: payload.secure_url,
    bytes: payload.bytes,
  };
}

module.exports = { privateUploadDirectory, uploadToCloudinary };

