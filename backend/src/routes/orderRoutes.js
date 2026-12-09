const express = require('express');
const crypto = require('node:crypto');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const Service = require('../models/Service');
const ServiceOrder = require('../models/ServiceOrder');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { recordAudit } = require('../utils/audit');
const { createNotification } = require('../services/notifications');
const { DEFAULT_SERVICES } = require('../services/catalogSeedService');

const router = express.Router();
router.use(requireDatabase, requireAuth);

function makeOrderNumber() {
  const day = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `ORD-${day}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') filter.user = req.user._id;
  else if (req.user.role === 'agent') filter.user = req.user._id;
  const orders = await ServiceOrder.find(filter)
    .populate('payment', 'receipt status amountPaisa paymentId gateway verifiedAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ orders });
}));

router.post('/', requireRoles('customer', 'agent'), asyncHandler(async (req, res) => {
  const { serviceKey, vehicleNumber, challanNumber, identifier, notes } = req.body || {};
  if (!serviceKey || typeof serviceKey !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid service.');
  }

  let catalogItem = await Service.findOne({ key: serviceKey.toLowerCase(), isActive: true }).lean();
  if (!catalogItem) {
    catalogItem = DEFAULT_SERVICES.find((s) => s.key === serviceKey.toLowerCase());
  }
  const baseRupees = catalogItem?.priceRupees ?? Number(config.serviceFees[serviceKey]);
  if (!Number.isFinite(baseRupees) || baseRupees < 1) {
    throw new AppError(400, 'SERVICE_UNAVAILABLE', 'This service is currently unavailable.');
  }

  const gstPercent = catalogItem?.gstPercent ?? 0;
  const amountPaisa = Math.round(baseRupees * 100);
  const taxPaisa = Math.round((amountPaisa * gstPercent) / 100);
  const totalPaisa = amountPaisa + taxPaisa;

  const order = await ServiceOrder.create({
    orderNumber: makeOrderNumber(),
    user: req.user._id,
    serviceKey: serviceKey.toLowerCase(),
    serviceName: catalogItem?.name || serviceKey.replaceAll('_', ' '),
    vehicleNumber: vehicleNumber ? String(vehicleNumber).replace(/[\s-]/g, '').toUpperCase().slice(0, 20) : undefined,
    challanNumber: challanNumber ? String(challanNumber).trim().slice(0, 80) : undefined,
    identifier: identifier ? String(identifier).trim().slice(0, 80) : undefined,
    amountPaisa,
    taxPaisa,
    totalPaisa,
    status: 'created',
    notes: typeof notes === 'string' ? notes.trim().slice(0, 1000) : undefined,
  });

  await createNotification({
    recipient: req.user._id,
    type: 'case',
    title: 'Service order created',
    body: `Order ${order.orderNumber} for ${order.serviceName} has been created.`,
    resourceType: 'case',
    resourceId: order._id,
  });
  await recordAudit({ actor: req.user, action: 'service_order.created', entityType: 'service_order', entityId: order._id, req });
  res.status(201).json({ order });
}));

router.get('/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (!['admin', 'super_admin'].includes(req.user.role)) filter.user = req.user._id;
  const order = await ServiceOrder.findOne(filter).populate('payment').lean();
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Service order not found.');
  res.json({ order });
}));

module.exports = router;

