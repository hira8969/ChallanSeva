const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema({
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  serviceOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceOrder', required: true, unique: true },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  grossAmountPaisa: { type: Number, required: true, min: 0 },
  commissionRatePercent: { type: Number, required: true, min: 0, max: 50 },
  commissionAmountPaisa: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'credited', 'reversed', 'paid_out'], default: 'pending', index: true },
  settledAt: { type: Date },
}, { timestamps: true, versionKey: false });

commissionSchema.index({ agent: 1, createdAt: -1 });
module.exports = mongoose.models.Commission || mongoose.model('Commission', commissionSchema);

