const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const path = require('node:path');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const User = require('../models/User');
const VehicleReport = require('../models/VehicleReport');
const VehicleSearch = require('../models/VehicleSearch');
const Challan = require('../models/Challan');
const Case = require('../models/Case');
const Lead = require('../models/Lead');
const Payment = require('../models/Payment');
const Refund = require('../models/Refund');
const Agent = require('../models/Agent');
const AgentWallet = require('../models/AgentWallet');
const APIProvider = require('../models/APIProvider');
const APIRequestLog = require('../models/APIRequestLog');
const Service = require('../models/Service');
const SupportTicket = require('../models/SupportTicket');
const SiteContent = require('../models/SiteContent');
const SystemSetting = require('../models/SystemSetting');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notifications');
const { recordAudit } = require('../utils/audit');
const gateway = require('../services/paymentGateway');
const { privateUploadDirectory } = require('../services/storageService');
const { isSafeExternalHttpsUrl, safeDownloadFilename, resolveSafeUploadPath } = require('../utils/fileSecurity');

const router = express.Router();
router.use(requireDatabase, requireAuth, requireRoles('admin', 'super_admin'));

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 25));
  return { page, limit, skip: (page - 1) * limit };
}

function searchFilter(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const safe = value.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(safe, 'i');
}

function csvCell(val) {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

router.get('/overview', asyncHandler(async (_req, res) => {
  const [
    totalUsers, customers, agents, pendingAgents, cases, openCases, leads,
    totalSearches, totalTransactions, capturedPayments, failedPayments,
    paymentRevenue, pendingRefunds, apiUsageCount, apiSuccessCount, openTickets,
    casesByStatus, newestCases,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'agent', isActive: true }),
    Agent.countDocuments({ approvalStatus: 'pending' }),
    Case.countDocuments(),
    Case.countDocuments({ status: { $nin: ['resolved', 'rejected', 'closed'] } }),
    Lead.countDocuments(),
    VehicleSearch.countDocuments(),
    Payment.countDocuments(),
    Payment.countDocuments({ status: 'captured' }),
    Payment.countDocuments({ status: 'failed' }),
    Payment.aggregate([{ $match: { status: 'captured' } }, { $group: { _id: null, amountPaisa: { $sum: '$amountPaisa' } } }]),
    Refund.countDocuments({ status: { $in: ['requested', 'pending'] } }),
    APIRequestLog.countDocuments(),
    APIRequestLog.countDocuments({ status: 'success' }),
    SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress', 'waiting_customer'] } }),
    Case.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Case.find().select('caseNumber subject type status updatedAt').sort({ updatedAt: -1 }).limit(6).lean(),
  ]);

  const apiSuccessRate = apiUsageCount > 0 ? Number(((apiSuccessCount / apiUsageCount) * 100).toFixed(1)) : 0;
  const capturedRevenuePaisa = paymentRevenue[0]?.amountPaisa || 0;

  res.json({
    totalUsers,
    customers,
    agents,
    pendingAgents,
    cases,
    openCases,
    leads,
    totalSearches,
    totalTransactions,
    successfulPayments: capturedPayments,
    capturedPayments,
    failedPayments,
    totalRevenuePaisa: capturedRevenuePaisa,
    capturedRevenuePaisa,
    pendingRefunds,
    apiUsageCount,
    apiSuccessRate,
    openTickets,
    casesByStatus: Object.fromEntries(casesByStatus.map((row) => [row._id, row.count])),
    newestCases,
  });
}));

// 1. User Management
router.get('/customers', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const regex = searchFilter(req.query.search);
  const filter = { role: 'customer' };
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'disabled') filter.isActive = false;
  if (regex) filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  const [customers, total] = await Promise.all([
    User.find(filter).select('name email phone isActive phoneVerified emailVerified city state createdAt lastLoginAt').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ customers, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.patch('/customers/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  if (typeof req.body?.isActive !== 'boolean') throw new AppError(400, 'VALIDATION_ERROR', 'Choose whether this customer account is active.');
  const updateOp = req.body.isActive
    ? { $set: { isActive: true } }
    : { $set: { isActive: false, refreshTokens: [] }, $inc: { tokenVersion: 1 } };
  const customer = await User.findOneAndUpdate({ _id: req.params.id, role: 'customer' }, updateOp, { new: true })
    .select('name email phone role isActive');
  if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  await recordAudit({ actor: req.user, action: 'customer.access_changed', entityType: 'user', entityId: customer._id, metadata: { isActive: customer.isActive }, req });
  res.json({ customer });
}));

router.get('/users', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const regex = searchFilter(req.query.search);
  const filter = {};
  if (typeof req.query.role === 'string' && ['customer', 'agent', 'admin', 'super_admin'].includes(req.query.role)) filter.role = req.query.role;
  if (regex) filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  const [users, total] = await Promise.all([
    User.find(filter).select('name email phone role isActive phoneVerified emailVerified createdAt lastLoginAt').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ users, page, limit, total, pages: Math.ceil(total / limit) });
}));

// 2. Agent Management & Business Approvals
router.get('/agents', asyncHandler(async (_req, res) => {
  const [users, profiles] = await Promise.all([
    User.find({ role: 'agent' }).select('name email phone isActive createdAt lastLoginAt').sort({ createdAt: -1 }).lean(),
    Agent.find().lean(),
  ]);
  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
  const agents = users.map((u) => {
    const profile = profileMap.get(String(u._id));
    return {
      ...u,
      agentProfile: profile || null,
      approvalStatus: profile?.approvalStatus || 'approved',
      businessName: profile?.businessName || u.name,
      agentCode: profile?.agentCode || 'LEGACY',
      commissionRatePercent: profile?.commissionRatePercent ?? 12,
    };
  });
  res.json({ agents });
}));

router.post('/agents', asyncHandler(async (req, res) => {
  const { name, email, phone, password, businessName, city, state, commissionRatePercent } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2) throw new AppError(400, 'VALIDATION_ERROR', 'Enter the agent name.');
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid agent email.');
  if (typeof phone !== 'string' || !/^\+?[0-9\s()-]{10,20}$/.test(phone.trim())) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid agent mobile number.');
  if (typeof password !== 'string' || password.length < 10) throw new AppError(400, 'VALIDATION_ERROR', 'Set a temporary password with at least 10 characters.');

  const agentUser = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    passwordHash: await bcrypt.hash(password, 12),
    role: 'agent',
  });
  const profile = await Agent.create({
    user: agentUser._id,
    agentCode: `AGN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    businessName: businessName?.trim() || `${name.trim()} Partner Desk`,
    city: city?.trim(),
    state: state?.trim(),
    approvalStatus: 'approved',
    approvedBy: req.user._id,
    approvedAt: new Date(),
    commissionRatePercent: Number(commissionRatePercent) || 12,
  });
  await AgentWallet.create({ agent: profile._id, user: agentUser._id });
  await recordAudit({ actor: req.user, action: 'agent.created', entityType: 'user', entityId: agentUser._id, req });
  res.status(201).json({ agent: { id: agentUser._id, name: agentUser.name, email: agentUser.email, phone: agentUser.phone, isActive: agentUser.isActive, agentProfile: profile } });
}));

router.patch('/agents/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  if (typeof req.body?.isActive !== 'boolean') throw new AppError(400, 'VALIDATION_ERROR', 'Choose whether this agent account is active.');
  const updateOp = req.body.isActive
    ? { $set: { isActive: true } }
    : { $set: { isActive: false, refreshTokens: [] }, $inc: { tokenVersion: 1 } };
  const agent = await User.findOneAndUpdate({ _id: req.params.id, role: 'agent' }, updateOp, { new: true })
    .select('name email phone role isActive');
  if (!agent) throw new AppError(404, 'AGENT_NOT_FOUND', 'Agent not found.');
  await recordAudit({ actor: req.user, action: 'agent.access_changed', entityType: 'user', entityId: agent._id, metadata: { isActive: agent.isActive }, req });
  res.json({ agent });
}));

router.patch('/agents/:id/approval', requireObjectId('id'), asyncHandler(async (req, res) => {
  const { approvalStatus, commissionRatePercent, rejectionReason } = req.body || {};
  if (!['pending', 'approved', 'rejected', 'suspended'].includes(approvalStatus)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid approval status.');
  }
  const update = {
    approvalStatus,
    approvedBy: req.user._id,
    approvedAt: approvalStatus === 'approved' ? new Date() : undefined,
    rejectionReason: rejectionReason ? String(rejectionReason).slice(0, 400) : undefined,
  };
  if (commissionRatePercent !== undefined) {
    const rate = Number(commissionRatePercent);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) throw new AppError(400, 'VALIDATION_ERROR', 'Commission rate must be between 0 and 50%.');
    update.commissionRatePercent = rate;
  }
  const profile = await Agent.findOneAndUpdate({ user: req.params.id }, { $set: update }, { new: true });
  if (!profile) throw new AppError(404, 'AGENT_NOT_FOUND', 'Agent partner profile not found.');

  await createNotification({
    recipient: profile.user,
    type: 'account',
    title: 'Partner application updated',
    body: `Your CHALAN SEVA.org partner status is now ${approvalStatus}.`,
    resourceType: 'user',
    resourceId: profile.user,
  });
  await recordAudit({ actor: req.user, action: 'agent.approval_updated', entityType: 'agent', entityId: profile._id, metadata: { approvalStatus }, req });
  res.json({ agentProfile: profile });
}));

// 3. Vehicle Search Management
router.get('/searches', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (typeof req.query.serviceType === 'string' && req.query.serviceType) filter.serviceType = req.query.serviceType;
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  const regex = searchFilter(req.query.search);
  if (regex) filter.$or = [{ query: regex }, { phone: regex }, { state: regex }];

  const [searches, total] = await Promise.all([
    VehicleSearch.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    VehicleSearch.countDocuments(filter),
  ]);
  res.json({ searches, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.get('/vehicle-reports', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  const regex = searchFilter(req.query.search);
  if (regex) filter.$or = [{ registrationNumber: regex }, { phone: regex }, { stateName: regex }];

  const [reports, total] = await Promise.all([
    VehicleReport.find(filter).populate('user', 'name email phone').sort({ lastLookupAt: -1, updatedAt: -1 }).skip(skip).limit(limit).lean(),
    VehicleReport.countDocuments(filter),
  ]);
  res.json({ reports, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.patch('/vehicle-reports/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const { activeChallanCount, challanStatus, insuranceStatus, insuranceValidUpto } = req.body || {};
  const update = {};
  if (activeChallanCount !== undefined && Number.isFinite(Number(activeChallanCount))) {
    update.activeChallanCount = Math.max(0, Number(activeChallanCount));
  }
  if (typeof challanStatus === 'string' && challanStatus.trim()) {
    update.challanStatus = challanStatus.trim().slice(0, 40);
  }
  if (typeof insuranceStatus === 'string' && insuranceStatus.trim()) {
    update.insuranceStatus = insuranceStatus.trim().slice(0, 40);
  }
  if (insuranceValidUpto) {
    const parsedDate = new Date(insuranceValidUpto);
    if (!Number.isNaN(parsedDate.getTime())) update.insuranceValidUpto = parsedDate;
  }

  const report = await VehicleReport.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
  if (!report) throw new AppError(404, 'REPORT_NOT_FOUND', 'Vehicle report record not found.');
  await recordAudit({ actor: req.user, action: 'vehicle_report.updated', entityType: 'vehicle_report', entityId: report._id, metadata: update, req });
  res.json({ report });
}));

// 4. Challan Management
router.get('/challans', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const regex = searchFilter(req.query.search);
  if (regex) filter.$or = [{ challanNumber: regex }, { vehicleNumber: regex }, { violation: regex }];

  const [challans, total] = await Promise.all([
    Challan.find(filter).populate('owner', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Challan.countDocuments(filter),
  ]);
  res.json({ challans, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.patch('/challans/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const { status, disputeNote } = req.body || {};
  const allowed = ['pending', 'paid', 'processing', 'under_process', 'failed', 'disputed', 'disposed', 'unknown'];
  const update = {};
  if (status && allowed.includes(status)) update.status = status;
  if (typeof disputeNote === 'string') update.disputeNote = disputeNote.trim().slice(0, 1000);
  const challan = await Challan.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
  if (!challan) throw new AppError(404, 'CHALLAN_NOT_FOUND', 'Challan record not found.');
  await recordAudit({ actor: req.user, action: 'challan.updated', entityType: 'challan', entityId: challan._id, metadata: update, req });
  res.json({ challan });
}));

// 5. Case & Lead Management
router.get('/cases', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status && Case.statuses.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.type && ['legal_assistance', 'dispute', 'payment_help', 'other'].includes(req.query.type)) filter.type = req.query.type;
  if (req.query.assigned === 'unassigned') filter.assignedAgent = null;
  const regex = searchFilter(req.query.search);
  if (regex) filter.$or = [{ caseNumber: regex }, { subject: regex }, { vehicleNumber: regex }, { challanNumber: regex }];
  const [cases, total] = await Promise.all([
    Case.find(filter).select('-internalNotes -documents.storedName').populate('owner', 'name email phone').populate('assignedAgent', 'name email')
      .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    Case.countDocuments(filter),
  ]);
  res.json({ cases, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.post('/cases/:id/assign', requireObjectId('id'), asyncHandler(async (req, res) => {
  const agent = await User.findOne({ _id: req.body?.agentId, role: 'agent', isActive: true }).select('name email');
  if (!agent) throw new AppError(400, 'AGENT_NOT_AVAILABLE', 'Choose an active agent.');
  const record = await Case.findById(req.params.id);
  if (!record) throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found.');
  const previousAgent = record.assignedAgent;
  record.assignedAgent = agent._id;
  if (record.status === 'new' || record.status === 'under_review') record.status = 'assigned';
  record.timeline.push({ status: record.status, message: `Assigned to ${agent.name}.`, actor: req.user._id });
  await record.save();
  await createNotification({ recipient: agent._id, type: 'case', title: 'Case assigned', body: `${record.caseNumber}: ${record.subject}`, resourceType: 'case', resourceId: record._id });
  if (String(previousAgent || '') !== String(agent._id)) {
    await createNotification({ recipient: record.owner, type: 'case', title: 'Case assignment updated', body: `A team member is now handling ${record.caseNumber}.`, resourceType: 'case', resourceId: record._id });
  }
  await recordAudit({ actor: req.user, action: 'case.assigned', entityType: 'case', entityId: record._id, metadata: { agentId: agent._id }, req });
  res.json({ case: record });
}));

router.get('/leads', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status && ['new', 'contacted', 'under_review', 'resolved', 'closed'].includes(req.query.status)) filter.status = req.query.status;
  const regex = searchFilter(req.query.search);
  if (regex) filter.$or = [{ name: regex }, { mobile: regex }, { email: regex }, { vehicleNumber: regex }, { challanNumber: regex }];
  const [leads, total] = await Promise.all([
    Lead.find(filter).select('-attachment.storedName').populate('assignedAgent', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Lead.countDocuments(filter),
  ]);
  res.json({ leads, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.get('/leads/:id/attachment', requireObjectId('id'), asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id).select('+attachment.storedName');
  if (!lead?.attachment?.storedName) throw new AppError(404, 'ATTACHMENT_NOT_FOUND', 'This enquiry has no attachment.');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', 'sandbox');
  res.type(lead.attachment.contentType).download(
    resolveSafeUploadPath(privateUploadDirectory, lead.attachment.storedName),
    safeDownloadFilename(lead.attachment.originalName),
  );
}));

router.patch('/leads/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new AppError(404, 'LEAD_NOT_FOUND', 'Lead not found.');
  if (req.body?.status) {
    if (!['new', 'contacted', 'under_review', 'resolved', 'closed'].includes(req.body.status)) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid lead status.');
    lead.status = req.body.status;
  }
  if (req.body?.agentId !== undefined) {
    if (req.body.agentId === null || req.body.agentId === '') lead.assignedAgent = undefined;
    else {
      const agent = await User.findOne({ _id: req.body.agentId, role: 'agent', isActive: true });
      if (!agent) throw new AppError(400, 'AGENT_NOT_AVAILABLE', 'Choose an active agent.');
      lead.assignedAgent = agent._id;
      await createNotification({ recipient: agent._id, type: 'case', title: 'Enquiry assigned', body: `${lead.name}: ${lead.subject || lead.service || 'New enquiry'}`, resourceType: 'user', resourceId: lead._id });
    }
  }
  if (typeof req.body?.internalNote === 'string') lead.internalNote = req.body.internalNote.trim().slice(0, 2000);
  await lead.save();
  await recordAudit({ actor: req.user, action: 'lead.updated', entityType: 'lead', entityId: lead._id, req });
  res.json({ lead });
}));

// 6. Payment & Refund Management
router.get('/payments', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status && ['initiating', 'pending', 'authorized', 'captured', 'refund_pending', 'failed', 'refunded'].includes(req.query.status)) filter.status = req.query.status;
  const [payments, total] = await Promise.all([
    Payment.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments(filter),
  ]);
  res.json({ payments, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.post('/payments/:id/refund', requireObjectId('id'), asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');
  if (!payment.paymentId) throw new AppError(409, 'PAYMENT_REFERENCE_MISSING', 'This transaction has no verified gateway payment reference.');
  if (!['captured', 'refund_pending'].includes(payment.status)) {
    throw new AppError(409, 'PAYMENT_NOT_REFUNDABLE', 'Only a captured payment can be refunded.');
  }
  if (payment.status === 'captured') {
    payment.refundIdempotencyKey = crypto.randomUUID();
    payment.refundReceipt = `RF-${payment.receipt}`.slice(0, 40);
    payment.refundStatus = 'pending';
    payment.status = 'refund_pending';
    await payment.save();
    await recordAudit({ actor: req.user, action: 'payment.refund_requested', entityType: 'payment', entityId: payment._id, metadata: { amountPaisa: payment.amountPaisa }, req });
  }

  const refund = await gateway.createRefund({
    paymentId: payment.paymentId,
    amountPaisa: payment.amountPaisa,
    receipt: payment.refundReceipt,
    idempotencyKey: payment.refundIdempotencyKey,
    gateway: payment.gateway || 'razorpay',
    orderId: payment.orderId,
  });
  if (refund.payment_id !== payment.paymentId || refund.amount !== payment.amountPaisa) {
    throw new AppError(502, 'REFUND_DETAILS_MISMATCH', 'The refund details returned by the payment provider did not match this transaction.');
  }
  payment.refundId = refund.id;
  payment.refundStatus = refund.status;
  if (refund.status === 'processed') {
    payment.status = 'refunded';
    payment.refundedAt = refund.created_at ? new Date(refund.created_at * 1000) : new Date();
  } else if (refund.status === 'failed') {
    payment.status = 'captured';
  }
  await payment.save();
  if (refund.status === 'processed') {
    await createNotification({ recipient: payment.user, type: 'payment', title: 'Refund processed', body: `A refund for ${payment.receipt} has been processed by the payment provider.`, resourceType: 'payment', resourceId: payment._id });
  }
  await recordAudit({ actor: req.user, action: `payment.refund_${refund.status}`, entityType: 'payment', entityId: payment._id, metadata: { refundId: refund.id, amountPaisa: refund.amount }, req });
  res.json({ payment, refund: { id: refund.id, status: refund.status, amountPaisa: refund.amount } });
}));

router.get('/refunds', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const refunds = await Refund.find(filter)
    .populate('user', 'name email phone')
    .populate('payment', 'receipt orderId paymentId gateway amountPaisa status')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ refunds });
}));

router.patch('/refunds/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const { action } = req.body || {};
  const refundDoc = await Refund.findById(req.params.id);
  if (!refundDoc) throw new AppError(404, 'REFUND_NOT_FOUND', 'Refund request not found.');
  if (action === 'reject') {
    refundDoc.status = 'rejected';
    refundDoc.approvedBy = req.user._id;
    refundDoc.failureReason = String(req.body?.reason || 'Rejected by administrator').slice(0, 500);
    await refundDoc.save();
    return res.json({ refund: refundDoc });
  }
  if (action === 'approve') {
    const payment = await Payment.findById(refundDoc.payment);
    if (!payment || !payment.paymentId) throw new AppError(409, 'PAYMENT_REFERENCE_MISSING', 'Payment has no verified gateway reference.');
    const gwRefund = await gateway.createRefund({
      paymentId: payment.paymentId,
      amountPaisa: refundDoc.amountPaisa,
      receipt: `RF-${payment.receipt}`.slice(0, 40),
      idempotencyKey: refundDoc.idempotencyKey,
      gateway: payment.gateway || 'razorpay',
      orderId: payment.orderId,
    });
    refundDoc.approvedBy = req.user._id;
    refundDoc.gatewayRefundId = gwRefund.id;
    refundDoc.status = gwRefund.status === 'processed' ? 'processed' : gwRefund.status === 'failed' ? 'failed' : 'pending';
    if (refundDoc.status === 'processed') refundDoc.processedAt = new Date();
    await refundDoc.save();

    payment.refundId = gwRefund.id;
    payment.refundStatus = gwRefund.status;
    payment.status = refundDoc.status === 'processed' ? 'refunded' : 'refund_pending';
    await payment.save();
    return res.json({ refund: refundDoc });
  }
  throw new AppError(400, 'VALIDATION_ERROR', 'Choose approve or reject.');
}));

// 7. API Provider Management & Usage Logs
router.get('/providers', asyncHandler(async (_req, res) => {
  const providers = await APIProvider.find().sort({ category: 1, priority: 1 }).lean();
  res.json({ providers });
}));

router.patch('/providers/:code', asyncHandler(async (req, res) => {
  const allowedFields = ['isEnabled', 'isAuthorized', 'timeoutMs', 'maxRetries', 'rateLimitPerMinute', 'priority', 'notes', 'baseUrl'];
  const update = {};
  for (const key of allowedFields) {
    if (req.body?.[key] !== undefined) update[key] = req.body[key];
  }
  if (update.baseUrl !== undefined && !isSafeExternalHttpsUrl(update.baseUrl)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Provider baseUrl must be a public HTTPS URL.');
  }
  const provider = await APIProvider.findOneAndUpdate({ code: req.params.code }, { $set: update }, { new: true });
  if (!provider) throw new AppError(404, 'PROVIDER_NOT_FOUND', 'API provider record not found.');
  await recordAudit({ actor: req.user, action: 'provider.updated', entityType: 'api_provider', entityId: provider.code, metadata: update, req });
  res.json({ provider });
}));

router.get('/api-logs', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.providerCode) filter.providerCode = req.query.providerCode;
  if (req.query.status) filter.status = req.query.status;
  const [logs, total] = await Promise.all([
    APIRequestLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    APIRequestLog.countDocuments(filter),
  ]);
  res.json({ logs, page, limit, total, pages: Math.ceil(total / limit) });
}));

// 8. Service & Pricing Management
router.get('/services', asyncHandler(async (_req, res) => {
  const services = await Service.find().sort({ sortOrder: 1, name: 1 }).lean();
  res.json({ services });
}));

router.patch('/services/:key', asyncHandler(async (req, res) => {
  const update = {};
  if (req.body?.name) update.name = String(req.body.name).trim();
  if (req.body?.description) update.description = String(req.body.description).trim();
  if (req.body?.priceRupees !== undefined) update.priceRupees = Math.max(0, Number(req.body.priceRupees));
  if (req.body?.gstPercent !== undefined) update.gstPercent = Math.min(28, Math.max(0, Number(req.body.gstPercent)));
  if (req.body?.commissionRatePercent !== undefined) update.commissionRatePercent = Math.min(50, Math.max(0, Number(req.body.commissionRatePercent)));
  if (typeof req.body?.isActive === 'boolean') update.isActive = req.body.isActive;
  const service = await Service.findOneAndUpdate({ key: req.params.key }, { $set: update }, { new: true });
  if (!service) throw new AppError(404, 'SERVICE_NOT_FOUND', 'Service not found.');
  await recordAudit({ actor: req.user, action: 'service.updated', entityType: 'service', entityId: service.key, metadata: update, req });
  res.json({ service });
}));

// 9. Website Content Management & System Settings
router.get('/content', asyncHandler(async (_req, res) => {
  const items = await SiteContent.find().sort({ section: 1, key: 1 }).lean();
  res.json({ items });
}));

router.put('/content/:key', asyncHandler(async (req, res) => {
  const { section = 'announcement', title, subtitle, body, isActive = true } = req.body || {};
  if (!title) throw new AppError(400, 'VALIDATION_ERROR', 'Content title is required.');
  const item = await SiteContent.findOneAndUpdate(
    { key: req.params.key.toLowerCase() },
    { $set: { section, title, subtitle, body, isActive, updatedBy: req.user._id } },
    { upsert: true, new: true },
  );
  await recordAudit({ actor: req.user, action: 'content.updated', entityType: 'site_content', entityId: item.key, req });
  res.json({ item });
}));

router.get('/settings', asyncHandler(async (_req, res) => {
  const settings = await SystemSetting.find().sort({ category: 1, key: 1 }).lean();
  res.json({ settings });
}));

router.put('/settings/:key', asyncHandler(async (req, res) => {
  const { value, category = 'general', description, isPublic = false } = req.body || {};
  if (value === undefined) throw new AppError(400, 'VALIDATION_ERROR', 'Setting value is required.');
  const setting = await SystemSetting.findOneAndUpdate(
    { key: req.params.key },
    { $set: { value, category, description, isPublic, updatedBy: req.user._id } },
    { upsert: true, new: true },
  );
  await recordAudit({ actor: req.user, action: 'setting.updated', entityType: 'system_setting', entityId: setting.key, req });
  res.json({ setting });
}));

// 10. Reports, Export & Audit Logs
router.get('/reports', asyncHandler(async (req, res) => {
  const months = Math.min(24, Math.max(1, Number.parseInt(req.query.months, 10) || 12));
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  const [cases, payments, leads, newCustomers, searches] = await Promise.all([
    Case.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, status: '$status' }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
    Payment.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, status: '$status' }, count: { $sum: 1 }, revenuePaisa: { $sum: { $cond: [{ $eq: ['$status', 'captured'] }, '$amountPaisa', 0] } } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
    Lead.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, source: '$source' }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
    User.aggregate([{ $match: { createdAt: { $gte: since }, role: 'customer' } }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
    VehicleSearch.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { serviceType: '$serviceType', status: '$status' }, count: { $sum: 1 } } }]),
  ]);
  res.json({ months, since, cases, payments, leads, newCustomers, searches });
}));

router.get('/reports/export', asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'payments');
  let lines = [];

  if (type === 'payments') {
    const rows = await Payment.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(1000).lean();
    lines.push(['Receipt', 'Customer', 'Email', 'Service', 'Gateway', 'AmountINR', 'Status', 'Date'].map(csvCell).join(','));
    for (const r of rows) {
      lines.push([r.receipt, r.user?.name, r.user?.email, r.serviceKey, r.gateway, (r.amountPaisa / 100).toFixed(2), r.status, r.createdAt?.toISOString()].map(csvCell).join(','));
    }
  } else if (type === 'searches') {
    const rows = await VehicleSearch.find().sort({ createdAt: -1 }).limit(1000).lean();
    lines.push(['ServiceType', 'SearchType', 'Query', 'State', 'Status', 'LatencyMs', 'Date'].map(csvCell).join(','));
    for (const r of rows) {
      lines.push([r.serviceType, r.searchType, r.query, r.state, r.status, r.responseTimeMs, r.createdAt?.toISOString()].map(csvCell).join(','));
    }
  } else {
    const rows = await User.find().select('name email phone role isActive createdAt').sort({ createdAt: -1 }).limit(1000).lean();
    lines.push(['Name', 'Email', 'Phone', 'Role', 'Active', 'CreatedAt'].map(csvCell).join(','));
    for (const r of rows) {
      lines.push([r.name, r.email, r.phone, r.role, r.isActive, r.createdAt?.toISOString()].map(csvCell).join(','));
    }
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="chalanseva-${type}-export.csv"`);
  res.send(lines.join('\n'));
}));

router.get('/audit', asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.entityType) filter.entityType = req.query.entityType;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).populate('actor', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ logs, page, limit, total, pages: Math.ceil(total / limit) });
}));

module.exports = router;
