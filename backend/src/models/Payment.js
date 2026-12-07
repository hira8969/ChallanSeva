const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', index: true },
  case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
  serviceOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceOrder', index: true },
  receipt: { type: String, required: true, unique: true },
  invoiceNumber: { type: String, unique: true, sparse: true },
  orderId: { type: String, unique: true, sparse: true },
  paymentId: { type: String, unique: true, sparse: true },
  serviceKey: { type: String, required: true, trim: true, maxlength: 60 },
  amountPaisa: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'INR', enum: ['INR'] },
  status: {
    type: String,
    enum: ['initiating', 'pending', 'authorized', 'captured', 'refund_pending', 'failed', 'refunded'],
    default: 'initiating',
    index: true,
  },
  refundId: { type: String, unique: true, sparse: true },
  refundStatus: { type: String, enum: ['pending', 'processed', 'failed'] },
  refundIdempotencyKey: { type: String },
  refundReceipt: { type: String },
  refundedAt: { type: Date },
  gateway: { type: String, enum: ['razorpay', 'cashfree'], default: 'razorpay' },
  gatewayStatus: { type: String },
  paymentSessionId: { type: String },
  verifiedAt: { type: Date },
}, { timestamps: true, versionKey: false });

paymentSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
