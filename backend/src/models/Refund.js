const mongoose = require('mongoose');

const refundSchema = new mongoose.Schema({
  refundNumber: { type: String, required: true, unique: true, index: true },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  amountPaisa: { type: Number, required: true, min: 1 },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  gateway: { type: String, enum: ['razorpay', 'cashfree'], required: true },
  gatewayRefundId: { type: String, sparse: true },
  idempotencyKey: { type: String, required: true, unique: true },
  status: {
    type: String,
    enum: ['requested', 'pending', 'processed', 'failed', 'rejected'],
    default: 'requested',
    index: true,
  },
  failureReason: { type: String, trim: true, maxlength: 500 },
  processedAt: { type: Date },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.Refund || mongoose.model('Refund', refundSchema);

