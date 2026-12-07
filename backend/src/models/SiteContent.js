const mongoose = require('mongoose');

const siteContentSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80 },
  section: {
    type: String,
    enum: ['announcement', 'faq', 'banner', 'legal_notice', 'rto_tip'],
    required: true,
    index: true,
  },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  subtitle: { type: String, trim: true, maxlength: 400 },
  body: { type: String, trim: true, maxlength: 5000 },
  items: { type: mongoose.Schema.Types.Mixed, default: [] },
  isActive: { type: Boolean, default: true, index: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.SiteContent || mongoose.model('SiteContent', siteContentSchema);

