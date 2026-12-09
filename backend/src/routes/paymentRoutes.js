const express = require('express');
const crypto = require('node:crypto');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const { paymentLimiter } = require('../middleware/rateLimiters');
const Payment = require('../models/Payment');
const Service = require('../models/Service');
const ServiceOrder = require('../models/ServiceOrder');
const Refund = require('../models/Refund');
const Agent = require('../models/Agent');
const AgentWallet = require('../models/AgentWallet');
const Commission = require('../models/Commission');
const WebhookEvent = require('../models/WebhookEvent');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/env');
const gateway = require('../services/paymentGateway');
const { createNotification } = require('../services/notifications');
const { recordAudit } = require('../utils/audit');
const { renderReceiptHtml } = require('../templates/receiptTemplate');
const { DEFAULT_SERVICES } = require('../services/catalogSeedService');

const router = express.Router();

async function settleCapturedPayment(payment, gatewayPaymentId) {
  const invoiceNumber =
    payment.invoiceNumber ||
    `INV-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const locked = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: 'captured' } },
    {
      $set: {
        paymentId: gatewayPaymentId || payment.paymentId,
        gatewayStatus: 'captured',
        status: 'captured',
        verifiedAt: new Date(),
        invoiceNumber,
      },
    },
    { new: true },
  );
  if (!locked) return;

  payment.paymentId = locked.paymentId;
  payment.gatewayStatus = locked.gatewayStatus;
  payment.status = locked.status;
  payment.verifiedAt = locked.verifiedAt;
  payment.invoiceNumber = locked.invoiceNumber;

  if (locked.serviceOrder) {
    const order = await ServiceOrder.findByIdAndUpdate(
      locked.serviceOrder,
      { $set: { status: 'paid', payment: locked._id } },
      { new: true },
    );

    if (order?.agent) {
      const agent = await Agent.findById(order.agent);
      if (agent && agent.approvalStatus === 'approved') {
        const rate = Number(agent.commissionRatePercent || 12);
        const commissionAmountPaisa = Math.round((locked.amountPaisa * rate) / 100);
        if (commissionAmountPaisa > 0) {
          const existingCommission = await Commission.findOne({ serviceOrder: order._id });
          if (!existingCommission) {
            try {
              await Commission.create({
                agent: agent._id,
                user: agent.user,
                serviceOrder: order._id,
                payment: locked._id,
                grossAmountPaisa: locked.amountPaisa,
                commissionRatePercent: rate,
                commissionAmountPaisa,
                status: 'credited',
                settledAt: new Date(),
              });
              await AgentWallet.findOneAndUpdate(
                { agent: agent._id },
                {
                  $inc: { availableBalancePaisa: commissionAmountPaisa, totalEarnedPaisa: commissionAmountPaisa },
                  $push: {
                    transactions: {
                      type: 'credit',
                      amountPaisa: commissionAmountPaisa,
                      description: `Commission (${rate}%) for order ${order.orderNumber}`,
                      referenceId: order.orderNumber,
                      status: 'completed',
                    },
                  },
                },
              );
            } catch (err) {
              if (err?.code !== 11000) throw err;
            }
          }
        }
      }
    }
  }
}

router.get('/', requireDatabase, requireAuth, asyncHandler(async (req, res) => {
  const filter = ['admin', 'super_admin'].includes(req.user.role) ? {} : { user: req.user._id };
  const payments = await Payment.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ payments });
}));

router.post('/order', paymentLimiter, requireDatabase, requireAuth, requireRoles('customer', 'agent'), asyncHandler(async (req, res) => {
  const { serviceKey, serviceOrderId, gateway: requestedGateway } = req.body || {};

  let linkedOrder = null;
  let resolvedServiceKey = serviceKey;
  let amountRupees;

  if (serviceOrderId) {
    linkedOrder = await ServiceOrder.findOne({ _id: serviceOrderId, user: req.user._id });
    if (!linkedOrder) throw new AppError(404, 'ORDER_NOT_FOUND', 'Service order not found.');
    resolvedServiceKey = linkedOrder.serviceKey;
    amountRupees = Number((linkedOrder.totalPaisa / 100).toFixed(2));
  } else {
    if (!resolvedServiceKey || typeof resolvedServiceKey !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid professional service.');
    }
    const dbService = await Service.findOne({ key: resolvedServiceKey, isActive: true }).lean();
    const defaultService = DEFAULT_SERVICES.find((s) => s.key === resolvedServiceKey);
    amountRupees = dbService?.priceRupees ?? defaultService?.priceRupees ?? Number(config.serviceFees[resolvedServiceKey]);
  }

  const amountPaisa = Math.round(Number(amountRupees) * 100);
  if (!Number.isSafeInteger(amountPaisa) || amountPaisa < 100 || amountPaisa > 100000000) {
    throw new AppError(503, 'SERVICE_FEE_UNAVAILABLE', 'This service fee has not been configured. Please contact support.');
  }
  if (!config.paymentConfigured) {
    throw new AppError(503, 'PAYMENTS_NOT_CONFIGURED', 'Payments are not available yet. Please contact support.');
  }

  const selectedGateway = requestedGateway && ['razorpay', 'cashfree'].includes(requestedGateway)
    ? requestedGateway
    : gateway.activeGatewayName();
  const receipt = `CSV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(6).toString('hex')}`;

  const payment = await Payment.create({
    user: req.user._id,
    agent: linkedOrder?.agent,
    serviceOrder: linkedOrder?._id,
    receipt,
    serviceKey: resolvedServiceKey,
    amountPaisa,
    currency: 'INR',
    gateway: selectedGateway,
    status: 'initiating',
  });

  try {
    const order = await gateway.createOrder({
      amountPaisa: payment.amountPaisa,
      receipt,
      gateway: selectedGateway,
      customer: { id: req.user._id, name: req.user.name, email: req.user.email, phone: req.user.phone },
    });
    payment.orderId = order.id;
    payment.paymentSessionId = order.paymentSessionId;
    payment.status = 'pending';
    await payment.save();

    if (linkedOrder) {
      linkedOrder.status = 'payment_pending';
      linkedOrder.payment = payment._id;
      await linkedOrder.save();
    }

    await recordAudit({
      actor: req.user,
      action: 'payment.order_created',
      entityType: 'payment',
      entityId: payment._id,
      metadata: { serviceKey: resolvedServiceKey, amountPaisa: payment.amountPaisa, gateway: selectedGateway },
      req,
    });

    res.status(201).json({
      paymentId: payment._id,
      gateway: selectedGateway,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
        paymentSessionId: order.paymentSessionId,
      },
      keyId: selectedGateway === 'razorpay' ? config.razorpayKeyId : '',
      cashfreeEnv: selectedGateway === 'cashfree' ? config.cashfreeEnv : undefined,
      service: { key: resolvedServiceKey, amount: amountRupees, currency: 'INR' },
    });
  } catch (error) {
    payment.status = 'failed';
    await payment.save();
    throw error;
  }
}));

router.post('/verify', paymentLimiter, requireDatabase, requireAuth, requireRoles('customer', 'agent'), asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature } = req.body || {};
  if (typeof orderId !== 'string' || typeof paymentId !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Payment verification details are incomplete.');
  }
  const payment = await Payment.findOne({ orderId, user: req.user._id });
  if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment order not found.');
  if (payment.status === 'captured' && payment.paymentId === paymentId) return res.json({ payment, verified: true });

  if (payment.gateway === 'razorpay') {
    if (typeof signature !== 'string' || !gateway.verifyCheckoutSignature(payment.orderId, paymentId, signature)) {
      throw new AppError(400, 'PAYMENT_SIGNATURE_INVALID', 'The payment signature could not be verified.');
    }
  }

  const gatewayPayment = await gateway.fetchPayment(paymentId, payment.gateway, payment.orderId);
  if (gatewayPayment.order_id !== payment.orderId || gatewayPayment.amount !== payment.amountPaisa || gatewayPayment.currency !== payment.currency) {
    throw new AppError(400, 'PAYMENT_DETAILS_MISMATCH', 'The verified payment details do not match this order.');
  }

  if (gatewayPayment.status !== 'captured') {
    payment.status = gatewayPayment.status === 'authorized' ? 'authorized' : 'pending';
    payment.gatewayStatus = gatewayPayment.status;
    await payment.save();
    return res.status(202).json({ payment, verified: false, message: 'Payment is awaiting capture confirmation.' });
  }

  await settleCapturedPayment(payment, paymentId);
  await createNotification({
    recipient: payment.user,
    type: 'payment',
    title: 'Payment confirmed',
    body: `Payment for ${payment.serviceKey.replaceAll('_', ' ')} was verified.`,
    resourceType: 'payment',
    resourceId: payment._id,
    email: req.user.email,
  });
  await recordAudit({ actor: req.user, action: 'payment.captured', entityType: 'payment', entityId: payment._id, metadata: { paymentId }, req });
  res.json({ payment, verified: true });
}));

router.get('/:id/receipt', requireDatabase, requireAuth, requireObjectId('id'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (!['admin', 'super_admin'].includes(req.user.role)) filter.user = req.user._id;
  const payment = await Payment.findOne(filter).populate('user', 'name email phone').populate('serviceOrder').lean();
  if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');

  const receiptData = {
    receiptNumber: payment.receipt,
    invoiceNumber: payment.invoiceNumber,
    issuedAt: payment.verifiedAt || payment.createdAt,
    customerName: payment.user?.name || 'Customer',
    customerEmail: payment.user?.email || '',
    customerPhone: payment.user?.phone || '',
    serviceName: payment.serviceOrder?.serviceName || payment.serviceKey.replaceAll('_', ' '),
    vehicleNumber: payment.serviceOrder?.vehicleNumber || '',
    challanNumber: payment.serviceOrder?.challanNumber || '',
    amountRupees: ((payment.serviceOrder?.amountPaisa ?? payment.amountPaisa) / 100),
    gstRupees: ((payment.serviceOrder?.taxPaisa ?? 0) / 100),
    totalRupees: (payment.amountPaisa / 100),
    gateway: payment.gateway,
    paymentId: payment.paymentId || payment.orderId,
    status: payment.status,
  };

  if (req.query.format === 'html') {
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline';");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/html').send(renderReceiptHtml(receiptData));
    return;
  }
  res.json({ receipt: receiptData });
}));

router.post('/:id/refund-request', paymentLimiter, requireDatabase, requireAuth, requireObjectId('id'), asyncHandler(async (req, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (reason.length < 5 || reason.length > 500) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Provide a reason for your refund request (5-500 characters).');
  }
  const payment = await Payment.findOne({ _id: req.params.id, user: req.user._id });
  if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');
  if (payment.status !== 'captured') {
    throw new AppError(409, 'PAYMENT_NOT_REFUNDABLE', 'Only captured payments are eligible for a refund request.');
  }
  const existing = await Refund.findOne({ payment: payment._id, status: { $in: ['requested', 'pending', 'processed'] } });
  if (existing) throw new AppError(409, 'REFUND_ALREADY_EXISTS', 'A refund request already exists for this payment.');

  const refund = await Refund.create({
    refundNumber: `RFD-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    payment: payment._id,
    user: req.user._id,
    requestedBy: req.user._id,
    amountPaisa: payment.amountPaisa,
    reason,
    gateway: payment.gateway || 'razorpay',
    idempotencyKey: crypto.randomUUID(),
    status: 'requested',
  });
  await recordAudit({ actor: req.user, action: 'refund.requested', entityType: 'refund', entityId: refund._id, req });
  res.status(201).json({ refund });
}));

router.post('/webhook', requireDatabase, asyncHandler(async (req, res) => {
  const rawBody = req.body;
  const signature = req.get('x-razorpay-signature');
  if (!config.razorpayWebhookSecret) throw new AppError(503, 'WEBHOOK_NOT_CONFIGURED', 'Payment notifications are not configured.');
  if (!gateway.verifyWebhookSignature(rawBody, signature)) throw new AppError(400, 'WEBHOOK_SIGNATURE_INVALID', 'Webhook signature is invalid.');

  let payload;
  try { payload = JSON.parse(rawBody.toString('utf8')); } catch { throw new AppError(400, 'WEBHOOK_INVALID_JSON', 'Webhook body is invalid.'); }
  const eventId = req.get('x-razorpay-event-id');
  if (!eventId || eventId.length > 200 || !payload.event) throw new AppError(400, 'WEBHOOK_EVENT_INVALID', 'Webhook event metadata is incomplete.');

  let event;
  try {
    event = await WebhookEvent.create({ eventId, eventType: payload.event, status: 'processing' });
  } catch (error) {
    if (error.code !== 11000) throw error;
    event = await WebhookEvent.findOne({ eventId });
    if (event?.status === 'processed' || event?.status === 'processing') return res.status(200).json({ received: true, duplicate: true });
    event.status = 'processing';
    event.errorMessage = undefined;
    await event.save();
  }

  try {
    const refundEntity = payload.payload?.refund?.entity;
    if (refundEntity?.payment_id && ['refund.processed', 'refund.failed'].includes(payload.event)) {
      const payment = await Payment.findOne({ paymentId: refundEntity.payment_id });
      if (payment && refundEntity.amount === payment.amountPaisa && payment.status !== 'refunded') {
        payment.refundId = refundEntity.id || payment.refundId;
        payment.refundStatus = payload.event === 'refund.processed' ? 'processed' : 'failed';
        if (payload.event === 'refund.processed') {
          payment.status = 'refunded';
          payment.refundedAt = refundEntity.created_at ? new Date(refundEntity.created_at * 1000) : new Date();
        } else if (payment.status === 'refund_pending') {
          payment.status = 'captured';
        }
        await payment.save();
        await Refund.findOneAndUpdate(
          { payment: payment._id },
          {
            $set: {
              gatewayRefundId: refundEntity.id,
              status: payload.event === 'refund.processed' ? 'processed' : 'failed',
              processedAt: new Date(),
            },
          },
        );
        if (payload.event === 'refund.processed') {
          await createNotification({
            recipient: payment.user,
            type: 'payment',
            title: 'Refund processed',
            body: `A refund for ${payment.receipt} has been processed by the payment provider.`,
            resourceType: 'payment',
            resourceId: payment._id,
          });
        }
      }
    }

    const entity = payload.payload?.payment?.entity;
    if (entity?.order_id && ['payment.captured', 'payment.authorized', 'payment.failed'].includes(payload.event)) {
      const payment = await Payment.findOne({ orderId: entity.order_id });
      if (payment && entity.amount === payment.amountPaisa && entity.currency === payment.currency && !['refund_pending', 'refunded'].includes(payment.status)) {
        const nextStatus = payload.event === 'payment.captured' ? 'captured' : payload.event === 'payment.authorized' ? 'authorized' : 'failed';
        if (nextStatus === 'captured') {
          await settleCapturedPayment(payment, entity.id);
          await createNotification({
            recipient: payment.user,
            type: 'payment',
            title: 'Payment confirmed',
            body: `Payment for ${payment.serviceKey.replaceAll('_', ' ')} was verified.`,
            resourceType: 'payment',
            resourceId: payment._id,
          });
        } else if (payment.status !== 'captured') {
          payment.status = nextStatus;
          payment.gatewayStatus = entity.status || nextStatus;
          payment.paymentId = entity.id || payment.paymentId;
          await payment.save();
        }
      }
    }
    event.status = 'processed';
    event.processedAt = new Date();
    await event.save();
    res.status(200).json({ received: true });
  } catch (error) {
    event.status = 'failed';
    event.errorMessage = String(error.message || 'Processing failed').slice(0, 500);
    await event.save();
    throw error;
  }
}));

router.post('/webhook/cashfree', requireDatabase, asyncHandler(async (req, res) => {
  const rawBody = req.body;
  const signature = req.get('x-webhook-signature');
  const timestamp = req.get('x-webhook-timestamp');
  if (!config.cashfreeWebhookSecret && !config.cashfreeSecretKey) {
    throw new AppError(503, 'WEBHOOK_NOT_CONFIGURED', 'Cashfree webhook is not configured.');
  }
  if (!gateway.verifyCashfreeWebhookSignature(rawBody, timestamp, signature)) {
    throw new AppError(400, 'WEBHOOK_SIGNATURE_INVALID', 'Cashfree webhook signature is invalid.');
  }
  const tsNum = Number(timestamp);
  if (Number.isFinite(tsNum)) {
    const tsMs = tsNum > 1e12 ? tsNum : tsNum * 1000;
    if (Math.abs(Date.now() - tsMs) > 15 * 60 * 1000) {
      throw new AppError(400, 'WEBHOOK_TIMESTAMP_STALE', 'Cashfree webhook timestamp is outside the valid window.');
    }
  }

  let payload;
  try { payload = JSON.parse(rawBody.toString('utf8')); } catch { throw new AppError(400, 'WEBHOOK_INVALID_JSON', 'Webhook body is invalid.'); }
  const orderId = payload?.data?.order?.order_id;
  const paymentEntity = payload?.data?.payment;
  const cfPaymentId = paymentEntity?.cf_payment_id;
  const eventType = payload?.type || 'CASHFREE_EVENT';
  const eventId = `cf_${eventType}_${orderId || ''}_${cfPaymentId || timestamp}`;

  let event;
  try {
    event = await WebhookEvent.create({ eventId, eventType, status: 'processing' });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.status(200).json({ received: true, duplicate: true });
  }

  try {
    if (orderId) {
      const payment = await Payment.findOne({ orderId, gateway: 'cashfree' });
      const webhookAmountPaisa = Math.round(Number(paymentEntity?.payment_amount || 0) * 100);
      const webhookCurrency = String(paymentEntity?.payment_currency || 'INR').toUpperCase();
      if (payment && !['refund_pending', 'refunded'].includes(payment.status)) {
        if (eventType === 'PAYMENT_SUCCESS_WEBHOOK') {
          if (webhookAmountPaisa === payment.amountPaisa && webhookCurrency === payment.currency) {
            await settleCapturedPayment(payment, String(cfPaymentId || ''));
          } else {
            throw new AppError(400, 'PAYMENT_DETAILS_MISMATCH', 'Cashfree webhook payment amount or currency mismatch.');
          }
        } else if (eventType === 'PAYMENT_FAILED_WEBHOOK' && payment.status !== 'captured') {
          payment.status = 'failed';
          payment.gatewayStatus = 'FAILED';
          await payment.save();
        }
      }
    }
    event.status = 'processed';
    event.processedAt = new Date();
    await event.save();
    return res.status(200).json({ received: true });
  } catch (error) {
    event.status = 'failed';
    event.errorMessage = String(error.message).slice(0, 500);
    await event.save();
    throw error;
  }
}));

module.exports = router;
