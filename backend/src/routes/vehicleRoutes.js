const express = require('express');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const Vehicle = require('../models/Vehicle');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { recordAudit } = require('../utils/audit');

const router = express.Router();
router.use(requireDatabase, requireAuth, requireRoles('customer'));

router.get('/', asyncHandler(async (req, res) => {
  const vehicles = await Vehicle.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ vehicles });
}));

router.post('/', asyncHandler(async (req, res) => {
  const registrationNumber = typeof req.body?.registrationNumber === 'string'
    ? req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase() : '';
  if (!/^[A-Z0-9]{5,20}$/.test(registrationNumber)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid vehicle registration number.');
  }
  const vehicle = await Vehicle.create({
    owner: req.user._id, registrationNumber,
    state: typeof req.body.state === 'string' ? req.body.state.trim().slice(0, 40) : undefined,
    nickname: typeof req.body.nickname === 'string' ? req.body.nickname.trim().slice(0, 50) : undefined,
  });
  await recordAudit({ actor: req.user, action: 'vehicle.created', entityType: 'vehicle', entityId: vehicle._id, req });
  res.status(201).json({ vehicle });
}));

router.delete('/:id', requireObjectId('id'), asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!vehicle) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found.');
  await recordAudit({ actor: req.user, action: 'vehicle.deleted', entityType: 'vehicle', entityId: vehicle._id, req });
  res.json({ ok: true });
}));

module.exports = router;
