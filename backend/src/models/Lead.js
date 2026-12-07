const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  mobile: { type: String, required: true, trim: true, maxlength: 20 },
  email: { type: String, lowercase: true, trim: true, maxlength: 254 },
  subject: { type: String, trim: true, maxlength: 100 },
  service: { type: String, trim: true, maxlength: 100 },
  vehicleNumber: { type: String, uppercase: true, trim: true, maxlength: 20 },
  challanNumber: { type: String, trim: true, maxlength: 80 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  attachment: {
    originalName: { type: String, maxlength: 255 },
    storedName: { type: String, select: false },
    contentType: { type: String },
    size: { type: Number },
  },
  status: { type: String, enum: ['new', 'contacted', 'under_review', 'resolved', 'closed'], default: 'new', index: true },
  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  internalNote: { type: String, trim: true, maxlength: 2000 },
  source: { type: String, enum: ['contact_form', 'challan_search', 'whatsapp'], default: 'contact_form' },
}, { timestamps: true, versionKey: false });

leadSchema.index({ createdAt: -1 });
module.exports = mongoose.models.Lead || mongoose.model('Lead', leadSchema);
