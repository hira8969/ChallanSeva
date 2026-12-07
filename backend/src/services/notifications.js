const Notification = require('../models/Notification');
const config = require('../config/env');

async function dispatchSms({ phone, message }) {
  if (!config.smsConfigured || !phone) {
    return { delivered: false, channel: 'sms', reason: 'SMS provider not configured' };
  }
  try {
    const response = await fetch(config.smsProviderUrl, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.smsApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ to: phone, senderId: config.smsSenderId, message }),
      signal: AbortSignal.timeout(10000),
    });
    return { delivered: response.ok, channel: 'sms', status: response.status };
  } catch {
    return { delivered: false, channel: 'sms', reason: 'SMS delivery error' };
  }
}

async function dispatchEmail({ to, subject, html, text }) {
  if (!config.emailConfigured || !to) {
    return { delivered: false, channel: 'email', reason: 'Email provider not configured' };
  }
  try {
    const response = await fetch(config.emailWebhookUrl, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.emailApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ from: config.emailFrom, to, subject, html, text }),
      signal: AbortSignal.timeout(10000),
    });
    return { delivered: response.ok, channel: 'email', status: response.status };
  } catch {
    return { delivered: false, channel: 'email', reason: 'Email delivery error' };
  }
}

async function createNotification({ recipient, type, title, body, resourceType, resourceId, email, phone }) {
  if (!recipient) return null;
  const record = await Notification.create({ recipient, type, title, body, resourceType, resourceId });
  if (email && config.emailConfigured) {
    await dispatchEmail({ to: email, subject: `CHALAN SEVA.org: ${title}`, text: body }).catch(() => {});
  }
  if (phone && config.smsConfigured) {
    await dispatchSms({ phone, message: `${title}: ${body}` }).catch(() => {});
  }
  return record;
}

module.exports = { createNotification, dispatchEmail, dispatchSms };
