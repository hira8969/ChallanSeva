const mongoose = require('mongoose');

const CASE_STATUSES = ['new', 'under_review', 'documents_required', 'assigned', 'in_progress', 'legal_review', 'response_ready', 'resolved', 'rejected', 'closed'];

const timelineSchema = new mongoose.Schema({
  status: { type: String, enum: CASE_STATUSES, required: true },
  message: { type: String, trim: true, maxlength: 1000 },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, _id: true });

const documentSchema = new mongoose.Schema({
  originalName: { type: String, required: true, maxlength: 255 },
  storedName: { type: String, required: true, select: false },
  contentType: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

const caseSchema = new mongoose.Schema({
  caseNumber: { type: String, unique: true, required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  challan: { type: mongoose.Schema.Types.ObjectId, ref: 'Challan' },
  vehicleNumber: { type: String, uppercase: true, trim: true, maxlength: 20 },
  challanNumber: { type: String, trim: true, maxlength: 80 },
  type: { type: String, enum: ['legal_assistance', 'dispute', 'payment_help', 'other'], required: true },
  subject: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  status: { type: String, enum: CASE_STATUSES, default: 'new', index: true },
  priority: { type: String, enum: ['normal', 'high'], default: 'normal' },
  consentAt: { type: Date, required: true },
  documents: [documentSchema],
  timeline: [timelineSchema],
  internalNotes: [{
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  }],
  closedAt: { type: Date },
}, { timestamps: true, versionKey: false });

caseSchema.index({ owner: 1, updatedAt: -1 });
caseSchema.index({ assignedAgent: 1, status: 1, updatedAt: -1 });
caseSchema.statics.statuses = CASE_STATUSES;
module.exports = mongoose.models.Case || mongoose.model('Case', caseSchema);
