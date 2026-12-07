const mongoose = require('mongoose');

const moduleStateSchema = new mongoose.Schema({
  moduleKey: { type: String, required: true },
  title: { type: String, required: true },
  status: {
    type: String,
    enum: [
      'Verified',
      'Expired',
      'Pending',
      'Not Connected',
      'Approval Required',
      'Service Unavailable',
      'Verification Failed',
    ],
    required: true,
  },
  authorized: { type: Boolean, default: false },
  dataSource: { type: String, default: 'Not Connected' },
  lastCheckedAt: { type: Date },
  message: { type: String, maxlength: 400 },
  errorCode: { type: String, maxlength: 80 },
  data: { type: mongoose.Schema.Types.Mixed, default: null },
}, { _id: false });

const vehicleReportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  registrationNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 25, index: true },
  phone: { type: String, trim: true, maxlength: 20, index: true },
  otpVerified: { type: Boolean, default: false },
  stateCode: { type: String, trim: true, maxlength: 10 },
  stateName: { type: String, trim: true, maxlength: 80 },
  rtoCode: { type: String, trim: true, maxlength: 12 },
  consentRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'ConsentRecord' },
  activeChallanCount: { type: Number, default: 0, min: 0 },
  challanStatus: { type: String, trim: true, maxlength: 40, default: 'Not Connected' },
  insuranceStatus: { type: String, trim: true, maxlength: 40, default: 'Not Connected' },
  insuranceValidUpto: { type: Date },
  summary: { type: mongoose.Schema.Types.Mixed, default: {} },
  modules: { type: [moduleStateSchema], default: [] },
  lastLookupAt: { type: Date, default: Date.now },
}, { timestamps: true, versionKey: false });

vehicleReportSchema.index({ registrationNumber: 1, updatedAt: -1 });
vehicleReportSchema.index({ phone: 1, updatedAt: -1 });
vehicleReportSchema.index({ user: 1, updatedAt: -1 });
module.exports = mongoose.models.VehicleReport || mongoose.model('VehicleReport', vehicleReportSchema);
