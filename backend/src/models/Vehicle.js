const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  registrationNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 20 },
  state: { type: String, trim: true, maxlength: 40 },
  nickname: { type: String, trim: true, maxlength: 50 },
  vehicleClass: { type: String, trim: true, maxlength: 80 },
  manufacturer: { type: String, trim: true, maxlength: 80 },
  model: { type: String, trim: true, maxlength: 80 },
  fuelType: { type: String, trim: true, maxlength: 40 },
  registrationDate: { type: Date },
  registrationAuthority: { type: String, trim: true, maxlength: 120 },
  rcStatus: { type: String, trim: true, maxlength: 40 },
  rcValidUpto: { type: Date },
  insuranceValidUpto: { type: Date },
  pucValidUpto: { type: Date },
  fitnessValidUpto: { type: Date },
  dataSource: { type: String, trim: true, maxlength: 60 },
  lastVerifiedAt: { type: Date },
}, { timestamps: true, versionKey: false });

vehicleSchema.index({ owner: 1, registrationNumber: 1 }, { unique: true });
module.exports = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
