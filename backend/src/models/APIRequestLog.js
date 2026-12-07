const mongoose = require('mongoose');

const apiRequestLogSchema = new mongoose.Schema({
  requestId: { type: String, trim: true, maxlength: 100, index: true },
  providerCode: { type: String, required: true, trim: true, maxlength: 60, index: true },
  adapterName: { type: String, required: true, trim: true, maxlength: 80 },
  serviceType: { type: String, required: true, trim: true, maxlength: 60, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  maskedIdentifier: { type: String, trim: true, maxlength: 60 },
  status: {
    type: String,
    enum: ['success', 'failed', 'timeout', 'unconfigured', 'rate_limited'],
    required: true,
    index: true,
  },
  httpStatus: { type: Number },
  latencyMs: { type: Number, min: 0 },
  errorCode: { type: String, trim: true, maxlength: 80 },
  errorMessage: { type: String, trim: true, maxlength: 300 },
}, { timestamps: true, versionKey: false });

apiRequestLogSchema.index({ createdAt: -1 });
module.exports = mongoose.models.APIRequestLog || mongoose.model('APIRequestLog', apiRequestLogSchema);

