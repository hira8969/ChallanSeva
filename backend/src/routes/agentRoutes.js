const express = require('express');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const path = require('node:path');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { authLimiter, registerLimiter } = require('../middleware/rateLimiters');
const { validate, requireObjectId } = require('../middleware/validate');
const { agentRegisterSchema } = require('../validators/schemas');
const User = require('../models/User');
const Agent = require('../models/Agent');
const AgentCustomer = require('../models/AgentCustomer');
const AgentWallet = require('../models/AgentWallet');
const Commission = require('../models/Commission');
const Service = require('../models/Service');
const ServiceOrder = require('../models/ServiceOrder');
const VehicleSearch = require('../models/VehicleSearch');
const Case = require('../models/Case');
const Lead = require('../models/Lead');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { recordAudit } = require('../utils/audit');
const { safeDownloadFilename, resolveSafeUploadPath } = require('../utils/fileSecurity');
const { privateUploadDirectory } = require('../services/storageService');
const { publicUser, createTokens, attachSessionCookies } = require('../services/authTokenService');
const { DEFAULT_SERVICES } = require('../services/catalogSeedService');

const router = express.Router();

const normalizePhone = (value = '') => String(value).replace(/[\s()-]/g, '');

// Public Agent / Business Partner Registration
router.post('/register', registerLimiter, requireDatabase, validate(agentRegisterSchema), asyncHandler(async (req, res) => {
  const { name, email, phone, password, businessName, businessType, gstNumber, panNumber, city, state, address } = req.body;
  const normalizedEmail = email.toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    phone: normalizePhone(phone),
    passwordHash: await bcrypt.hash(password, 12),
    role: 'agent',
    city,
    state,
  });

  const agentCode = `AGN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const agent = await Agent.create({
    user: user._id,
    agentCode,
    businessName,
    businessType,
    gstNumber: gstNumber?.toUpperCase(),
    panNumber: panNumber?.toUpperCase(),
    city,
    state,
    address,
    approvalStatus: 'pending',
  });

  await AgentWallet.create({
    agent: agent._id,
    user: user._id,
  });

  const { accessToken, refreshToken, refreshEntry } = createTokens(user, req.get('user-agent'));
  await User.updateOne({ _id: user._id }, { $push: { refreshTokens: refreshEntry } });
  attachSessionCookies(res, accessToken, refreshToken);

  await recordAudit({ actor: user, action: 'agent.registered', entityType: 'agent', entityId: agent._id, req });
  res.status(201).json({
    user: publicUser(user),
    agent,
    message: 'Business registration submitted. Admin approval is required before activating partner operations.',
  });
}));

// Authenticated Agent Middleware
router.use(requireDatabase, requireAuth, requireRoles('agent'));

async function attachAgentProfile(req, _res, next) {
  let agent = await Agent.findOne({ user: req.user._id });
  // Support legacy admin-created agent accounts seamlessly
  if (!agent) {
    agent = await Agent.create({
      user: req.user._id,
      agentCode: `AGN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      businessName: `${req.user.name} Partner Desk`,
      businessType: 'individual',
      approvalStatus: 'approved',
    });
    await AgentWallet.updateOne(
      { agent: agent._id },
      { $setOnInsert: { agent: agent._id, user: req.user._id } },
      { upsert: true },
    );
  }
  req.agent = agent;
  next();
}

function requireApprovedAgent(req, _res, next) {
  if (req.agent.approvalStatus !== 'approved') {
    return next(new AppError(403, 'AGENT_NOT_APPROVED', `Your business partner account status is "${req.agent.approvalStatus}". Admin approval is required.`));
  }
  return next();
}

router.use(asyncHandler(attachAgentProfile));

router.get('/profile', asyncHandler(async (req, res) => {
  res.json({ agent: req.agent, user: publicUser(req.user) });
}));

router.patch('/profile', asyncHandler(async (req, res) => {
  const updates = {};
  for (const field of ['businessName', 'city', 'state', 'address', 'gstNumber']) {
    if (typeof req.body?.[field] === 'string') updates[field] = req.body[field].trim().slice(0, 300);
  }
  const agent = await Agent.findByIdAndUpdate(req.agent._id, { $set: updates }, { new: true });
  res.json({ agent });
}));

router.get('/overview', asyncHandler(async (req, res) => {
  const [assignedCases, assignedLeads, casesByStatus, customerCount, orderCount, searchCount, wallet] = await Promise.all([
    Case.countDocuments({ assignedAgent: req.user._id }),
    Lead.countDocuments({ assignedAgent: req.user._id }),
    Case.aggregate([{ $match: { assignedAgent: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    AgentCustomer.countDocuments({ agent: req.agent._id }),
    ServiceOrder.countDocuments({ agent: req.agent._id }),
    VehicleSearch.countDocuments({ user: req.user._id }),
    AgentWallet.findOne({ agent: req.agent._id }).lean(),
  ]);
  res.json({
    approvalStatus: req.agent.approvalStatus,
    agentCode: req.agent.agentCode,
    businessName: req.agent.businessName,
    commissionRatePercent: req.agent.commissionRatePercent,
    assignedCases,
    assignedLeads,
    customerCount,
    orderCount,
    searchCount,
    walletBalancePaisa: wallet?.availableBalancePaisa || 0,
    totalEarnedPaisa: wallet?.totalEarnedPaisa || 0,
    casesByStatus: Object.fromEntries(casesByStatus.map((row) => [row._id, row.count])),
  });
}));

// Isolated Agent Customer Management
router.get('/customers', requireApprovedAgent, asyncHandler(async (req, res) => {
  const customers = await AgentCustomer.find({ agent: req.agent._id }).sort({ createdAt: -1 }).limit(200).lean();
  res.json({ customers });
}));

router.post('/customers', requireApprovedAgent, asyncHandler(async (req, res) => {
  const { name, phone, email, city, state, vehicles, notes } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2) throw new AppError(400, 'VALIDATION_ERROR', 'Enter customer name.');
  const cleanPhone = normalizePhone(phone);
  if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid mobile number.');

  const vehicleList = Array.isArray(vehicles)
    ? vehicles.map((v) => String(v).replace(/[\s-]/g, '').toUpperCase()).filter(Boolean)
    : typeof vehicles === 'string'
      ? vehicles.split(',').map((v) => v.replace(/[\s-]/g, '').toUpperCase()).filter(Boolean)
      : [];

  const customer = await AgentCustomer.create({
    agent: req.agent._id,
    name: name.trim(),
    phone: cleanPhone,
    email: typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : undefined,
    city: typeof city === 'string' ? city.trim().slice(0, 80) : undefined,
    state: typeof state === 'string' ? state.trim().slice(0, 80) : undefined,
    vehicles: vehicleList,
    notes: typeof notes === 'string' ? notes.trim().slice(0, 1000) : undefined,
  });
  await recordAudit({ actor: req.user, action: 'agent_customer.created', entityType: 'agent_customer', entityId: customer._id, req });
  res.status(201).json({ customer });
}));

router.delete('/customers/:id', requireApprovedAgent, requireObjectId('id'), asyncHandler(async (req, res) => {
  const deleted = await AgentCustomer.findOneAndDelete({ _id: req.params.id, agent: req.agent._id });
  if (!deleted) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  res.json({ ok: true });
}));

// Agent Service Orders (strictly isolated to req.agent._id)
router.get('/orders', requireApprovedAgent, asyncHandler(async (req, res) => {
  const orders = await ServiceOrder.find({ agent: req.agent._id })
    .populate('agentCustomer', 'name phone')
    .populate('payment', 'receipt status amountPaisa paymentId verifiedAt')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  res.json({ orders });
}));

router.post('/orders', requireApprovedAgent, asyncHandler(async (req, res) => {
  const { serviceKey, customerId, vehicleNumber, challanNumber, notes } = req.body || {};
  if (!serviceKey) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a service.');

  let customer = null;
  if (customerId) {
    customer = await AgentCustomer.findOne({ _id: customerId, agent: req.agent._id });
    if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Selected business customer not found.');
  }

  const dbService = await Service.findOne({ key: serviceKey, isActive: true }).lean();
  const catalog = dbService || DEFAULT_SERVICES.find((s) => s.key === serviceKey);
  if (!catalog) throw new AppError(400, 'SERVICE_UNAVAILABLE', 'Selected service is unavailable.');

  const amountPaisa = Math.round(catalog.priceRupees * 100);
  const taxPaisa = Math.round((amountPaisa * (catalog.gstPercent || 0)) / 100);
  const totalPaisa = amountPaisa + taxPaisa;

  const order = await ServiceOrder.create({
    orderNumber: `B2B-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    user: req.user._id,
    agent: req.agent._id,
    agentCustomer: customer?._id,
    serviceKey: catalog.key,
    serviceName: catalog.name,
    vehicleNumber: vehicleNumber ? String(vehicleNumber).replace(/[\s-]/g, '').toUpperCase() : undefined,
    challanNumber: challanNumber ? String(challanNumber).trim() : undefined,
    amountPaisa,
    taxPaisa,
    totalPaisa,
    status: 'created',
    notes: typeof notes === 'string' ? notes.trim().slice(0, 1000) : undefined,
  });

  await recordAudit({ actor: req.user, action: 'agent_order.created', entityType: 'service_order', entityId: order._id, req });
  res.status(201).json({ order });
}));

router.get('/searches', requireApprovedAgent, asyncHandler(async (req, res) => {
  const searches = await VehicleSearch.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ searches });
}));

router.get('/commissions', requireApprovedAgent, asyncHandler(async (req, res) => {
  const commissions = await Commission.find({ agent: req.agent._id })
    .populate('serviceOrder', 'orderNumber serviceName vehicleNumber totalPaisa')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ commissions });
}));

router.get('/wallet', requireApprovedAgent, asyncHandler(async (req, res) => {
  let wallet = await AgentWallet.findOne({ agent: req.agent._id }).lean();
  if (!wallet) {
    wallet = await AgentWallet.create({ agent: req.agent._id, user: req.user._id });
  }
  res.json({ wallet });
}));

router.post('/wallet/payout-request', requireApprovedAgent, asyncHandler(async (req, res) => {
  const amountRupees = Number(req.body?.amountRupees);
  const amountPaisa = Math.round(amountRupees * 100);
  if (!Number.isSafeInteger(amountPaisa) || amountPaisa < 10000) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Minimum payout withdrawal request is ₹100.');
  }

  const referenceId = `PAYOUT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const wallet = await AgentWallet.findOneAndUpdate(
    { agent: req.agent._id, availableBalancePaisa: { $gte: amountPaisa } },
    {
      $inc: { availableBalancePaisa: -amountPaisa, pendingBalancePaisa: amountPaisa },
      $push: {
        transactions: {
          $each: [{
            type: 'payout',
            amountPaisa,
            description: 'Partner payout withdrawal requested',
            referenceId,
            status: 'pending',
          }],
          $position: 0,
        },
      },
    },
    { new: true },
  );
  if (!wallet) {
    throw new AppError(400, 'INSUFFICIENT_BALANCE', 'Insufficient available wallet balance.');
  }

  await recordAudit({ actor: req.user, action: 'agent_wallet.payout_requested', entityType: 'agent_wallet', entityId: wallet._id, metadata: { amountPaisa, referenceId }, req });
  res.status(201).json({ wallet, referenceId });
}));

router.get('/reports', requireApprovedAgent, asyncHandler(async (req, res) => {
  const [ordersByService, monthlyEarnings] = await Promise.all([
    ServiceOrder.aggregate([
      { $match: { agent: req.agent._id } },
      { $group: { _id: '$serviceKey', count: { $sum: 1 }, volumePaisa: { $sum: '$totalPaisa' } } },
    ]),
    Commission.aggregate([
      { $match: { agent: req.agent._id } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 }, commissionPaisa: { $sum: '$commissionAmountPaisa' } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);
  res.json({ ordersByService, monthlyEarnings });
}));

// Existing Agent Case & Lead Routes
router.get('/leads', asyncHandler(async (req, res) => {
  const leads = await Lead.find({ assignedAgent: req.user._id }).select('-attachment.storedName').sort({ updatedAt: -1 }).limit(100).lean();
  res.json({ leads });
}));

router.get('/leads/:id/attachment', requireObjectId('id'), asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, assignedAgent: req.user._id }).select('+attachment.storedName');
  if (!lead?.attachment?.storedName) throw new AppError(404, 'ATTACHMENT_NOT_FOUND', 'This enquiry has no attachment.');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', 'sandbox');
  res.type(lead.attachment.contentType).download(
    resolveSafeUploadPath(privateUploadDirectory, lead.attachment.storedName),
    safeDownloadFilename(lead.attachment.originalName),
  );
}));

router.patch('/leads/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, assignedAgent: req.user._id });
  if (!lead) throw new AppError(404, 'LEAD_NOT_FOUND', 'Assigned lead not found.');
  if (req.body?.status && ['new', 'contacted', 'under_review', 'resolved', 'closed'].includes(req.body.status)) lead.status = req.body.status;
  if (typeof req.body?.internalNote === 'string') lead.internalNote = req.body.internalNote.trim().slice(0, 2000);
  await lead.save();
  await recordAudit({ actor: req.user, action: 'lead.updated', entityType: 'lead', entityId: lead._id, req });
  res.json({ lead });
}));

module.exports = router;
