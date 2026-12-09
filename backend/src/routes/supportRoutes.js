const express = require('express');
const crypto = require('node:crypto');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { validate, requireObjectId } = require('../middleware/validate');
const { supportTicketSchema } = require('../validators/schemas');
const SupportTicket = require('../models/SupportTicket');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notifications');
const { recordAudit } = require('../utils/audit');

const router = express.Router();
router.use(requireDatabase, requireAuth);

function makeTicketNumber() {
  const day = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `TKT-${day}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

router.get('/', asyncHandler(async (req, res) => {
  const filter = ['admin', 'super_admin'].includes(req.user.role) ? {} : { user: req.user._id };
  if (typeof req.query.status === 'string' && ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'].includes(req.query.status)) {
    filter.status = req.query.status;
  }
  const tickets = await SupportTicket.find(filter)
    .populate('user', 'name email phone role')
    .populate('assignedTo', 'name email')
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  res.json({ tickets });
}));

router.post('/', validate(supportTicketSchema), asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.create({
    ticketNumber: makeTicketNumber(),
    user: req.user._id,
    category: req.body.category,
    subject: req.body.subject,
    description: req.body.description,
    vehicleNumber: req.body.vehicleNumber ? req.body.vehicleNumber.replace(/[\s-]/g, '').toUpperCase() : undefined,
    challanNumber: req.body.challanNumber,
    priority: req.body.priority,
    status: 'open',
  });
  await recordAudit({ actor: req.user, action: 'support_ticket.created', entityType: 'support_ticket', entityId: ticket._id, req });
  res.status(201).json({ ticket });
}));

router.get('/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (!['admin', 'super_admin'].includes(req.user.role)) filter.user = req.user._id;
  const ticket = await SupportTicket.findOne(filter)
    .populate('user', 'name email phone')
    .populate('replies.author', 'name role')
    .lean();
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'Support ticket not found.');
  res.json({ ticket });
}));

router.post('/:id/reply', requireObjectId('id'), asyncHandler(async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message || message.length > 2000) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a reply message up to 2,000 characters.');
  }
  const filter = { _id: req.params.id };
  if (!['admin', 'super_admin'].includes(req.user.role)) filter.user = req.user._id;
  const ticket = await SupportTicket.findOne(filter);
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'Support ticket not found.');

  ticket.replies.push({ author: req.user._id, role: req.user.role, message });
  if (['admin', 'super_admin'].includes(req.user.role) && ticket.status === 'open') {
    ticket.status = 'waiting_customer';
  } else if (!['admin', 'super_admin'].includes(req.user.role) && ticket.status === 'waiting_customer') {
    ticket.status = 'in_progress';
  }
  await ticket.save();

  if (String(ticket.user) !== String(req.user._id)) {
    await createNotification({
      recipient: ticket.user,
      type: 'system',
      title: `Ticket ${ticket.ticketNumber} updated`,
      body: 'Support team replied to your ticket.',
      resourceType: 'user',
      resourceId: ticket._id,
    });
  }
  await recordAudit({ actor: req.user, action: 'support_ticket.replied', entityType: 'support_ticket', entityId: ticket._id, req });
  res.status(201).json({ ticket });
}));

router.patch('/:id/status', requireRoles('admin', 'super_admin'), requireObjectId('id'), asyncHandler(async (req, res) => {
  const { status, priority } = req.body || {};
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'Support ticket not found.');
  if (status && ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'].includes(status)) {
    ticket.status = status;
    if (['resolved', 'closed'].includes(status)) ticket.resolvedAt = new Date();
  }
  if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
    ticket.priority = priority;
  }
  await ticket.save();
  await recordAudit({ actor: req.user, action: 'support_ticket.updated', entityType: 'support_ticket', entityId: ticket._id, metadata: { status: ticket.status }, req });
  res.json({ ticket });
}));

module.exports = router;

