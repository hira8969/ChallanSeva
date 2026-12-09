const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const Case = require('../models/Case');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notifications');
const { recordAudit } = require('../utils/audit');
const { verifyUploadedFileSignature, safeDownloadFilename, resolveSafeUploadPath } = require('../utils/fileSecurity');

const router = express.Router();
const privateUploadDirectory = path.resolve(__dirname, '../../private-uploads');
fs.mkdirSync(privateUploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, privateUploadDirectory),
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});
const allowedFiles = new Map([
  ['.pdf', ['application/pdf']],
  ['.jpg', ['image/jpeg']],
  ['.jpeg', ['image/jpeg']],
  ['.png', ['image/png']],
]);
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedFiles.get(extension)?.includes(file.mimetype)) return callback(new AppError(400, 'FILE_TYPE_NOT_ALLOWED', 'Upload a PDF, JPG, or PNG document.'));
    return callback(null, true);
  },
});

router.use(requireDatabase, requireAuth);

function canView(user, record) {
  if (['admin', 'super_admin'].includes(user.role)) return true;
  if (user.role === 'agent') return String(record.assignedAgent || '') === String(user._id);
  return String(record.owner) === String(user._id);
}

function makeCaseNumber() {
  const day = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `CS-${day}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') filter.owner = req.user._id;
  if (req.user.role === 'agent') filter.assignedAgent = req.user._id;
  if (req.query.status && Case.statuses.includes(req.query.status)) filter.status = req.query.status;
  const cases = await Case.find(filter)
    .select('-internalNotes -documents.storedName')
    .populate('owner', 'name email phone')
    .populate('assignedAgent', 'name email')
    .sort({ updatedAt: -1 }).limit(100).lean();
  res.json({ cases });
}));

router.post('/', requireRoles('customer'), asyncHandler(async (req, res) => {
  const { type, subject, description, vehicleNumber, challanNumber, consent } = req.body || {};
  if (!['legal_assistance', 'dispute', 'payment_help', 'other'].includes(type)) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a request type.');
  if (typeof subject !== 'string' || subject.trim().length < 4 || subject.trim().length > 140) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a short subject for your request.');
  if (typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 5000) throw new AppError(400, 'VALIDATION_ERROR', 'Describe the issue in at least 10 characters.');
  if (consent !== true) throw new AppError(400, 'CONSENT_REQUIRED', 'Confirm that you understand the assistance and eligibility terms.');

  const record = await Case.create({
    caseNumber: makeCaseNumber(), owner: req.user._id, type,
    subject: subject.trim(), description: description.trim(),
    vehicleNumber: typeof vehicleNumber === 'string' ? vehicleNumber.replace(/[\s-]/g, '').toUpperCase().slice(0, 20) : undefined,
    challanNumber: typeof challanNumber === 'string' ? challanNumber.trim().slice(0, 80) : undefined,
    consentAt: new Date(), status: 'new',
    timeline: [{ status: 'new', message: 'Request received.', actor: req.user._id }],
  });
  await createNotification({ recipient: req.user._id, type: 'case', title: 'Request received', body: `Your case ${record.caseNumber} has been created.`, resourceType: 'case', resourceId: record._id });
  await recordAudit({ actor: req.user, action: 'case.created', entityType: 'case', entityId: record._id, req });
  res.status(201).json({ case: record });
}));

router.get('/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const record = await Case.findById(req.params.id)
    .select('+documents.storedName')
    .populate('owner', 'name email phone')
    .populate('assignedAgent', 'name email').lean();
  if (!record || !canView(req.user, record)) throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found.');
  if (req.user.role === 'customer') delete record.internalNotes;
  if (record.documents) record.documents = record.documents.map(({ storedName, ...document }) => document);
  res.json({ case: record });
}));

router.patch('/:id/status', requireRoles('agent', 'admin', 'super_admin'), requireObjectId('id'), asyncHandler(async (req, res) => {
  const { status, message } = req.body || {};
  if (!Case.statuses.includes(status)) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid case status.');
  const record = await Case.findById(req.params.id);
  if (!record || !canView(req.user, record)) throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found.');
  const previousStatus = record.status;
  record.status = status;
  if (['resolved', 'rejected', 'closed'].includes(status)) record.closedAt = new Date();
  record.timeline.push({ status, message: typeof message === 'string' ? message.trim().slice(0, 1000) : '', actor: req.user._id });
  await record.save();
  await createNotification({ recipient: record.owner, type: 'case', title: 'Case updated', body: `${record.caseNumber} moved from ${previousStatus.replaceAll('_', ' ')} to ${status.replaceAll('_', ' ')}.`, resourceType: 'case', resourceId: record._id });
  await recordAudit({ actor: req.user, action: 'case.status_changed', entityType: 'case', entityId: record._id, metadata: { from: previousStatus, to: status }, req });
  res.json({ case: record });
}));

router.post('/:id/notes', requireRoles('agent', 'admin', 'super_admin'), requireObjectId('id'), asyncHandler(async (req, res) => {
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  if (!body || body.length > 2000) throw new AppError(400, 'VALIDATION_ERROR', 'Enter an internal note (up to 2,000 characters).');
  const record = await Case.findById(req.params.id);
  if (!record || !canView(req.user, record)) throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found.');
  record.internalNotes.push({ author: req.user._id, body });
  await record.save();
  await recordAudit({ actor: req.user, action: 'case.note_added', entityType: 'case', entityId: record._id, req });
  res.status(201).json({ notes: record.internalNotes });
}));

router.post('/:id/documents', requireRoles('customer'), requireObjectId('id'), upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'FILE_REQUIRED', 'Choose a document to upload.');
  if (!(await verifyUploadedFileSignature(req.file))) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    throw new AppError(400, 'INVALID_FILE_SIGNATURE', 'The uploaded file content does not match an allowed PDF, JPG, or PNG document.');
  }
  const record = await Case.findOne({ _id: req.params.id, owner: req.user._id });
  if (!record) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found.');
  }
  const safeOriginal = safeDownloadFilename(req.file.originalname);
  record.documents.push({
    originalName: safeOriginal,
    storedName: req.file.filename, contentType: req.file.mimetype,
    size: req.file.size, uploadedBy: req.user._id,
  });
  const document = record.documents[record.documents.length - 1];
  await record.save();
  await recordAudit({ actor: req.user, action: 'case.document_uploaded', entityType: 'case', entityId: record._id, metadata: { documentId: document?._id }, req });
  res.status(201).json({ document: { id: document?._id, originalName: safeOriginal, contentType: req.file.mimetype, size: req.file.size } });
}));

router.get('/:id/documents/:documentId', requireObjectId('id', 'documentId'), asyncHandler(async (req, res) => {
  const record = await Case.findById(req.params.id).select('+documents.storedName');
  if (!record || !canView(req.user, record)) throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found.');
  const document = record.documents.id(req.params.documentId);
  if (!document) throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');
  const diskPath = resolveSafeUploadPath(privateUploadDirectory, document.storedName);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', 'sandbox');
  res.type(document.contentType).download(diskPath, safeDownloadFilename(document.originalName));
}));

module.exports = router;
