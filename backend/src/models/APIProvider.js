const mongoose = require('mongoose');

const apiProviderSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 60 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: {
    type: String,
    enum: ['rc_vehicle', 'challan', 'tax_receipt', 'insurance', 'puc', 'fitness', 'driving_licence', 'fastag', 'payment'],
    required: true,
    index: true,
  },
  baseUrl: { type: String, trim: true, maxlength: 500 },
  isEnabled: { type: Boolean, default: false, index: true },
  isAuthorized: { type: Boolean, default: false },
  timeoutMs: { type: Number, default: 15000, min: 1000, max: 60000 },
  maxRetries: { type: Number, default: 2, min: 0, max: 5 },
  rateLimitPerMinute: { type: Number, default: 60, min: 1, max: 5000 },
  priority: { type: Number, default: 1, min: 1, max: 100 },
  supportedStates: [{ type: String, trim: true, maxlength: 60 }],
  notes: { type: String, trim: true, maxlength: 600 },
  lastHealthCheckAt: { type: Date },
  lastHealthStatus: { type: String, enum: ['unknown', 'healthy', 'degraded', 'unconfigured'], default: 'unconfigured' },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.APIProvider || mongoose.model('APIProvider', apiProviderSchema);

