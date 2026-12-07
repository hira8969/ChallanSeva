const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 60 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, enum: ['vehicle', 'challan', 'rto', 'legal', 'fastag'], required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 600 },
  priceRupees: { type: Number, required: true, min: 0 },
  gstPercent: { type: Number, default: 18, min: 0, max: 28 },
  commissionRatePercent: { type: Number, default: 10, min: 0, max: 50 },
  providerCode: { type: String, trim: true, maxlength: 60 },
  slaText: { type: String, trim: true, maxlength: 100 },
  requiresConsent: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.Service || mongoose.model('Service', serviceSchema);

