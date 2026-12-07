const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['credit', 'debit', 'payout', 'adjustment'], required: true },
  amountPaisa: { type: Number, required: true, min: 1 },
  description: { type: String, required: true, trim: true, maxlength: 250 },
  referenceId: { type: String, trim: true, maxlength: 100 },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const agentWalletSchema = new mongoose.Schema({
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  availableBalancePaisa: { type: Number, default: 0, min: 0 },
  pendingBalancePaisa: { type: Number, default: 0, min: 0 },
  totalEarnedPaisa: { type: Number, default: 0, min: 0 },
  totalWithdrawnPaisa: { type: Number, default: 0, min: 0 },
  transactions: { type: [walletTransactionSchema], default: [] },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.AgentWallet || mongoose.model('AgentWallet', agentWalletSchema);

