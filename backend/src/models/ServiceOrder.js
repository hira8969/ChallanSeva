const mongoose = require('mongoose');

const serviceOrderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', index: true },
  agentCustomer: { type: mongoose.Schema.Types.ObjectId, ref: 'AgentCustomer' },
  serviceKey: { type: String, required: true, trim: true, maxlength: 60, index: true },
  serviceName: { type: String, required: true, trim: true, maxlength: 120 },
  vehicleNumber: { type: String, uppercase: true, trim: true, maxlength: 20 },
  challanNumber: { type: String, trim: true, maxlength: 80 },
  identifier: { type: String, trim: true, maxlength: 80 },
  amountPaisa: { type: Number, required: true, min: 0 },
  taxPaisa: { type: Number, default: 0, min: 0 },
  totalPaisa: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['created', 'payment_pending', 'paid', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'created',
    index: true,
  },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  notes: { type: String, trim: true, maxlength: 1000 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  completedAt: { type: Date },
}, { timestamps: true, versionKey: false });

serviceOrderSchema.index({ agent: 1, createdAt: -1 });
module.exports = mongoose.models.ServiceOrder || mongoose.model('ServiceOrder', serviceOrderSchema);

