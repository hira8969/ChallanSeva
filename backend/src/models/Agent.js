const mongoose = require('mongoose');

const agentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  agentCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
  businessName: { type: String, required: true, trim: true, minlength: 2, maxlength: 140 },
  businessType: {
    type: String,
    enum: ['individual', 'fleet_agency', 'rto_consultant', 'dealership', 'legal_partner'],
    default: 'individual',
  },
  gstNumber: { type: String, uppercase: true, trim: true, maxlength: 20 },
  panNumber: { type: String, uppercase: true, trim: true, maxlength: 12, select: false },
  city: { type: String, trim: true, maxlength: 80 },
  state: { type: String, trim: true, maxlength: 80 },
  address: { type: String, trim: true, maxlength: 300 },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'suspended'],
    default: 'pending',
    index: true,
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  rejectionReason: { type: String, trim: true, maxlength: 400 },
  commissionRatePercent: { type: Number, default: 12, min: 0, max: 50 },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.Agent || mongoose.model('Agent', agentSchema);

