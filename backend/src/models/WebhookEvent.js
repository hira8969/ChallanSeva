const mongoose = require('mongoose');

const webhookEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  eventType: { type: String, required: true },
  status: { type: String, enum: ['processing', 'processed', 'failed'], default: 'processing', index: true },
  errorMessage: { type: String, maxlength: 500 },
  processedAt: { type: Date },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.WebhookEvent || mongoose.model('WebhookEvent', webhookEventSchema);
