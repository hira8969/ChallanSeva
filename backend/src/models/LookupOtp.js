const mongoose = require('mongoose');

const lookupOtpSchema = new mongoose.Schema({
  registrationNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 25, index: true },
  phone: { type: String, required: true, trim: true, maxlength: 20, index: true },
  otpHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true, versionKey: false });

lookupOtpSchema.index({ registrationNumber: 1, phone: 1, createdAt: -1 });
module.exports = mongoose.models.LookupOtp || mongoose.model('LookupOtp', lookupOtpSchema);

