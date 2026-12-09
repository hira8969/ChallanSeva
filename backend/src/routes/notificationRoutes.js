const express = require('express');
const { requireDatabase } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireObjectId } = require('../middleware/validate');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(requireDatabase, requireAuth);

router.get('/', asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(100).lean(),
    Notification.countDocuments({ recipient: req.user._id, readAt: null }),
  ]);
  res.json({ notifications, unreadCount });
}));

router.patch('/:id/read', requireObjectId('id'), asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { $set: { readAt: new Date() } },
    { new: true },
  );
  if (!notification) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  res.json({ notification });
}));

router.post('/read-all', asyncHandler(async (req, res) => {
  const result = await Notification.updateMany({ recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ updated: result.modifiedCount });
}));

module.exports = router;
