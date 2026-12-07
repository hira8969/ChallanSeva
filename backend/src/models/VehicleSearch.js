const mongoose = require('mongoose');

const vehicleSearchSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', index: true },
  serviceType: {
    type: String,
    enum: ['vehicle_info', 'rc_info', 'challan', 'tax_receipt', 'insurance', 'puc', 'fitness', 'driving_licence', 'vehicle_history', 'fastag'],
    required: true,
    index: true,
  },
  searchType: { type: String, enum: ['vehicle', 'licence', 'challan', 'tax_receipt', 'fastag'], required: true },
  query: { type: String, required: true, uppercase: true, trim: true, maxlength: 40, index: true },
  phone: { type: String, trim: true, maxlength: 20, index: true },
  otpVerified: { type: Boolean, default: false },
  state: { type: String, trim: true, maxlength: 40 },
  consentGiven: { type: Boolean, default: false },
  consentAt: { type: Date },
  providerCode: { type: String, trim: true, maxlength: 60 },
  status: { type: String, enum: ['success', 'empty', 'unavailable', 'error'], required: true, index: true },
  resultCount: { type: Number, default: 0, min: 0 },
  vehicleDetails: { type: mongoose.Schema.Types.Mixed, default: null },
  activeChallanCount: { type: Number, default: 0, min: 0 },
  challanStatus: { type: String, trim: true, maxlength: 40 },
  insuranceStatus: { type: String, trim: true, maxlength: 40 },
  insuranceValidUpto: { type: Date },
  resultSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
  responseTimeMs: { type: Number, min: 0 },
  errorCode: { type: String, trim: true, maxlength: 80 },
  ipAddress: { type: String, maxlength: 100 },
}, { timestamps: true, versionKey: false });

vehicleSearchSchema.index({ user: 1, createdAt: -1 });
vehicleSearchSchema.index({ phone: 1, createdAt: -1 });
vehicleSearchSchema.index({ createdAt: -1 });
module.exports = mongoose.models.VehicleSearch || mongoose.model('VehicleSearch', vehicleSearchSchema);
