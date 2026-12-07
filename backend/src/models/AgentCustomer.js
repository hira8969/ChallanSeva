const mongoose = require('mongoose');

const agentCustomerSchema = new mongoose.Schema({
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  email: { type: String, lowercase: true, trim: true, maxlength: 254 },
  city: { type: String, trim: true, maxlength: 80 },
  state: { type: String, trim: true, maxlength: 80 },
  vehicles: [{ type: String, uppercase: true, trim: true, maxlength: 20 }],
  notes: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true, versionKey: false });

agentCustomerSchema.index({ agent: 1, phone: 1 }, { unique: true });
module.exports = mongoose.models.AgentCustomer || mongoose.model('AgentCustomer', agentCustomerSchema);

