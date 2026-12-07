const crypto = require('node:crypto');
const config = require('../config/env');
const AppError = require('../utils/AppError');

function activeGatewayName() {
  if (config.paymentGateway === 'cashfree' && config.cashfreeConfigured) return 'cashfree';
  if (config.razorpayConfigured) return 'razorpay';
  if (config.cashfreeConfigured) return 'cashfree';
  return config.paymentGateway || 'razorpay';
}

function requireGateway(preferredGateway) {
  const gateway = preferredGateway || activeGatewayName();
  if (gateway === 'cashfree' && !config.cashfreeConfigured) {
    throw new AppError(503, 'PAYMENTS_NOT_CONFIGURED', 'Cashfree payments are not configured yet. Please contact support.');
  }
  if (gateway === 'razorpay' && !config.razorpayConfigured) {
    throw new AppError(503, 'PAYMENTS_NOT_CONFIGURED', 'Payments are not available yet. Please contact support.');
  }
  if (!config.paymentConfigured) {
    throw new AppError(503, 'PAYMENTS_NOT_CONFIGURED', 'Payments are not available yet. Please contact support.');
  }
  return gateway;
}

function authorizationHeader() {
  const token = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
  return `Basic ${token}`;
}

function cashfreeBaseUrl() {
  return config.cashfreeEnv === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
}

function cashfreeHeaders() {
  return {
    'x-client-id': config.cashfreeAppId,
    'x-client-secret': config.cashfreeSecretKey,
    'x-api-version': '2023-08-01',
    'content-type': 'application/json',
    accept: 'application/json',
  };
}

async function createOrder({ amountPaisa, receipt, customer, gateway }) {
  const selected = requireGateway(gateway);

  if (selected === 'cashfree') {
    let response;
    try {
      response = await fetch(`${cashfreeBaseUrl()}/orders`, {
        method: 'POST',
        headers: cashfreeHeaders(),
        body: JSON.stringify({
          order_id: receipt,
          order_amount: Number((amountPaisa / 100).toFixed(2)),
          order_currency: 'INR',
          customer_details: {
            customer_id: String(customer?.id || receipt),
            customer_name: customer?.name || 'CHALAN SEVA.org Customer',
            customer_email: customer?.email || 'support@chalanseva.in',
            customer_phone: String(customer?.phone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999',
          },
        }),
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new AppError(502, 'PAYMENT_GATEWAY_UNAVAILABLE', 'The payment provider could not be reached. No payment was taken.');
    }
    if (!response.ok) {
      throw new AppError(502, 'PAYMENT_ORDER_FAILED', 'Cashfree could not create an order. No payment was taken.');
    }
    const order = await response.json();
    if (!order.order_id || !order.payment_session_id) {
      throw new AppError(502, 'PAYMENT_ORDER_INVALID', 'Cashfree returned an invalid order. No payment was taken.');
    }
    return {
      gateway: 'cashfree',
      id: order.order_id,
      amount: amountPaisa,
      currency: 'INR',
      receipt,
      paymentSessionId: order.payment_session_id,
    };
  }

  let response;
  try {
    response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { authorization: authorizationHeader(), 'content-type': 'application/json' },
      body: JSON.stringify({ amount: amountPaisa, currency: 'INR', receipt }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError(502, 'PAYMENT_GATEWAY_UNAVAILABLE', 'The payment provider could not be reached. No payment was taken.');
  }
  if (!response.ok) {
    throw new AppError(502, 'PAYMENT_ORDER_FAILED', 'The payment provider could not create an order. No payment was taken.');
  }
  const order = await response.json();
  if (!order.id || order.amount !== amountPaisa || order.currency !== 'INR') {
    throw new AppError(502, 'PAYMENT_ORDER_INVALID', 'The payment provider returned an invalid order. No payment was taken.');
  }
  return { ...order, gateway: 'razorpay' };
}

function verifyCheckoutSignature(orderId, paymentId, signature) {
  if (!config.razorpayConfigured || !orderId || !paymentId || !signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac('sha256', config.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest();
  const supplied = Buffer.from(signature, 'hex');
  return expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
}

async function fetchPayment(paymentId, gateway = 'razorpay', orderId = '') {
  const selected = requireGateway(gateway);
  if (selected === 'cashfree') {
    let response;
    try {
      response = await fetch(`${cashfreeBaseUrl()}/orders/${encodeURIComponent(orderId || paymentId)}/payments`, {
        headers: cashfreeHeaders(),
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new AppError(502, 'PAYMENT_STATUS_UNAVAILABLE', 'Cashfree payment status could not be verified.');
    }
    if (!response.ok) throw new AppError(502, 'PAYMENT_STATUS_UNAVAILABLE', 'Cashfree payment status could not be verified.');
    const list = await response.json();
    const match = Array.isArray(list) ? list.find((p) => String(p.cf_payment_id) === String(paymentId)) || list[0] : list;
    if (!match) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'No payment record found at Cashfree.');
    return {
      order_id: match.order_id || orderId,
      amount: Math.round(Number(match.payment_amount || 0) * 100),
      currency: match.payment_currency || 'INR',
      status: String(match.payment_status || '').toUpperCase() === 'SUCCESS' ? 'captured' : String(match.payment_status || '').toLowerCase(),
      cf_payment_id: match.cf_payment_id,
    };
  }

  let response;
  try {
    response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { authorization: authorizationHeader(), accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError(502, 'PAYMENT_STATUS_UNAVAILABLE', 'Payment status could not be verified. Please wait before retrying.');
  }
  if (!response.ok) throw new AppError(502, 'PAYMENT_STATUS_UNAVAILABLE', 'Payment status could not be verified. Please wait before retrying.');
  return response.json();
}

async function createRefund({ paymentId, amountPaisa, receipt, idempotencyKey, gateway = 'razorpay', orderId = '' }) {
  const selected = requireGateway(gateway);

  if (selected === 'cashfree') {
    let response;
    try {
      response = await fetch(`${cashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}/refunds`, {
        method: 'POST',
        headers: cashfreeHeaders(),
        body: JSON.stringify({
          refund_amount: Number((amountPaisa / 100).toFixed(2)),
          refund_id: receipt,
          refund_note: 'Authorized CHALAN SEVA.org refund',
        }),
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new AppError(502, 'REFUND_STATUS_UNAVAILABLE', 'Cashfree refund status could not be confirmed.');
    }
    if (!response.ok) {
      throw new AppError(502, 'REFUND_REQUEST_FAILED', 'Cashfree could not process the refund request.');
    }
    const refund = await response.json();
    const mappedStatus = refund.refund_status === 'SUCCESS' ? 'processed' : refund.refund_status === 'CANCELLED' ? 'failed' : 'pending';
    return {
      id: refund.cf_refund_id || refund.refund_id,
      payment_id: paymentId,
      amount: Math.round(Number(refund.refund_amount || 0) * 100) || amountPaisa,
      status: mappedStatus,
    };
  }

  let response;
  try {
    response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
      method: 'POST',
      headers: {
        authorization: authorizationHeader(),
        'content-type': 'application/json',
        'X-Refund-Idempotency': idempotencyKey,
      },
      body: JSON.stringify({ amount: amountPaisa, receipt, speed: 'normal' }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError(502, 'REFUND_STATUS_UNAVAILABLE', 'The refund response could not be confirmed. Retry to check the same refund request safely.');
  }
  if (!response.ok) {
    throw new AppError(502, 'REFUND_REQUEST_FAILED', 'The payment provider could not confirm the refund request. Retry safely or contact the payment provider.');
  }
  const refund = await response.json();
  if (!refund.id || !['pending', 'processed', 'failed'].includes(refund.status)) {
    throw new AppError(502, 'REFUND_RESPONSE_INVALID', 'The payment provider returned an unsupported refund status.');
  }
  return refund;
}

function verifyWebhookSignature(rawBody, signature) {
  if (!config.razorpayWebhookSecret || !Buffer.isBuffer(rawBody) || !/^[a-f0-9]{64}$/i.test(signature || '')) return false;
  const expected = crypto.createHmac('sha256', config.razorpayWebhookSecret).update(rawBody).digest();
  const supplied = Buffer.from(signature, 'hex');
  return expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
}

function verifyCashfreeWebhookSignature(rawBody, timestamp, signature) {
  const secret = config.cashfreeWebhookSecret || config.cashfreeSecretKey;
  if (!secret || !Buffer.isBuffer(rawBody) || !timestamp || !signature) return false;
  const signedPayload = `${timestamp}${rawBody.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest('base64');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const suppliedBuf = Buffer.from(signature, 'utf8');
  return expectedBuf.length === suppliedBuf.length && crypto.timingSafeEqual(expectedBuf, suppliedBuf);
}

function isWebhookConfigured() {
  return Boolean(config.razorpayWebhookSecret || config.cashfreeWebhookSecret);
}

module.exports = {
  activeGatewayName,
  createOrder,
  verifyCheckoutSignature,
  fetchPayment,
  createRefund,
  verifyWebhookSignature,
  verifyCashfreeWebhookSignature,
  isWebhookConfigured,
};
