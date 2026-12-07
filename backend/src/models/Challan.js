const mongoose = require('mongoose');

const challanSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  providerId: { type: String, trim: true },
  challanNumber: { type: String, required: true, trim: true, maxlength: 80 },
  vehicleNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 20 },
  state: { type: String, trim: true, maxlength: 40 },
  issuedAt: { type: Date },
  issuingAuthority: { type: String, trim: true, maxlength: 160 },
  location: { type: String, trim: true, maxlength: 250 },
  violation: { type: String, trim: true, maxlength: 250 },
  legalSection: { type: String, trim: true, maxlength: 100 },
  amount: { type: Number, min: 0, required: true },
  status: {
    type: String,
    enum: ['pending', 'paid', 'processing', 'under_process', 'failed', 'disputed', 'disposed', 'unknown'],
    default: 'unknown',
    index: true,
  },
  officialPaymentUrl: { type: String, trim: true, maxlength: 1000 },
  receiptUrl: { type: String, trim: true, maxlength: 1000 },
  disputeNote: { type: String, trim: true, maxlength: 1000 },
  paidAt: { type: Date },
  dataSource: { type: String, required: true, default: 'authorized_provider' },
  sourceRetrievedAt: { type: Date, default: Date.now },
}, { timestamps: true, versionKey: false });

challanSchema.index({ owner: 1, challanNumber: 1 }, { unique: true, partialFilterExpression: { owner: { $exists: true } } });
challanSchema.index({ vehicleNumber: 1, issuedAt: -1 });
module.exports = mongoose.models.Challan || mongoose.model('Challan', challanSchema);
