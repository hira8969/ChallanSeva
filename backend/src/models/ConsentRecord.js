const mongoose = require('mongoose');

const consentRecordSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  registrationNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 25, index: true },
  purpose: { type: String, required: true, trim: true, maxlength: 80 },
  scopes: [{ type: String, trim: true, maxlength: 50 }],
  consentGiven: { type: Boolean, required: true, default: true },
  consentedAt: { type: Date, required: true, default: Date.now },
  requestId: { type: String, trim: true, maxlength: 80 },
  ipAddress: { type: String, maxlength: 100 },
  userAgent: { type: String, maxlength: 300 },
}, { timestamps: true, versionKey: false });

consentRecordSchema.index({ registrationNumber: 1, consentedAt: -1 });
module.exports = mongoose.models.ConsentRecord || mongoose.model('ConsentRecord', consentRecordSchema);

