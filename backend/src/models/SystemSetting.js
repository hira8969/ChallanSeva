const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  category: {
    type: String,
    enum: ['general', 'payments', 'providers', 'security', 'notifications', 'agents'],
    default: 'general',
    index: true,
  },
  description: { type: String, trim: true, maxlength: 300 },
  isPublic: { type: Boolean, default: false },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.SystemSetting || mongoose.model('SystemSetting', systemSettingSchema);

