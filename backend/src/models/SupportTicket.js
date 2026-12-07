const mongoose = require('mongoose');

const ticketReplySchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['customer', 'agent', 'admin', 'super_admin'], required: true },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const supportTicketSchema = new mongoose.Schema({
  ticketNumber: { type: String, required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  category: {
    type: String,
    enum: ['challan', 'payment', 'refund', 'vehicle_data', 'account', 'agent_portal', 'other'],
    default: 'other',
  },
  subject: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 4000 },
  vehicleNumber: { type: String, uppercase: true, trim: true, maxlength: 20 },
  challanNumber: { type: String, trim: true, maxlength: 80 },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'],
    default: 'open',
    index: true,
  },
  replies: { type: [ticketReplySchema], default: [] },
  resolvedAt: { type: Date },
}, { timestamps: true, versionKey: false });

supportTicketSchema.index({ user: 1, updatedAt: -1 });
module.exports = mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema);

