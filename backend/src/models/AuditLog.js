const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true, maxlength: 100, index: true },
  entityType: { type: String, required: true, maxlength: 80 },
  entityId: { type: String, maxlength: 100 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  requestId: { type: String, maxlength: 100, index: true },
  ipAddress: { type: String, maxlength: 100 },
  userAgent: { type: String, maxlength: 300 },
}, { timestamps: true, versionKey: false });

auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });
module.exports = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
