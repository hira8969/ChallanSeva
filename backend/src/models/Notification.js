const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['case', 'payment', 'account', 'system'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  body: { type: String, required: true, trim: true, maxlength: 500 },
  resourceType: { type: String, enum: ['case', 'payment', 'user'] },
  resourceId: { type: mongoose.Schema.Types.ObjectId },
  readAt: { type: Date },
}, { timestamps: true, versionKey: false });

notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
