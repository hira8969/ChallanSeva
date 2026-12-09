const express = require('express');
const { requireDatabase } = require('../config/db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const Challan = require('../models/Challan');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.get('/', requireDatabase, requireAuth, requireRoles('customer'), asyncHandler(async (req, res) => {
  const challans = await Challan.find({ owner: req.user._id }).sort({ issuedAt: -1, createdAt: -1 }).lean();
  res.json({ challans });
}));

router.get('/:id', requireDatabase, requireAuth, requireObjectId('id'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (!['admin', 'super_admin'].includes(req.user.role)) {
    filter.owner = req.user._id;
  }
  const challan = await Challan.findOne(filter).lean();
  if (!challan) throw new AppError(404, 'CHALLAN_NOT_FOUND', 'Challan not found.');
  res.json({ challan });
}));

module.exports = router;
