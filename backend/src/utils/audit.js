const AuditLog = require('../models/AuditLog');
const { maskSensitivePayload } = require('./masking');

async function recordAudit({ actor, action, entityType, entityId, metadata = {}, req }) {
  return AuditLog.create({
    actor: actor?._id || actor || null,
    action,
    entityType,
    entityId: entityId ? String(entityId) : undefined,
    metadata: maskSensitivePayload(metadata),
    requestId: req?.requestId,
    ipAddress: req?.ip,
    userAgent: req?.get('user-agent'),
  });
}

module.exports = { recordAudit };
