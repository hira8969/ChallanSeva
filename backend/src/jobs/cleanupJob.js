const mongoose = require('mongoose');
const User = require('../models/User');

async function purgeExpiredTokensAndOtps() {
  if (mongoose.connection.readyState !== 1) return { skipped: true };
  const now = new Date();
  const refreshResult = await User.updateMany(
    { 'refreshTokens.expiresAt': { $lt: now } },
    { $pull: { refreshTokens: { expiresAt: { $lt: now } } } },
  );
  const otpResult = await User.updateMany(
    { otpExpiresAt: { $lt: now } },
    { $unset: { otpCodeHash: '', otpExpiresAt: '', otpPurpose: '' }, $set: { otpAttempts: 0 } },
  );
  return {
    cleanedRefreshTokens: refreshResult.modifiedCount || 0,
    cleanedOtps: otpResult.modifiedCount || 0,
  };
}

function startCleanupSchedule() {
  const interval = setInterval(() => {
    purgeExpiredTokensAndOtps().catch(() => {});
  }, 60 * 60 * 1000);
  if (typeof interval.unref === 'function') interval.unref();
  return interval;
}

module.exports = { purgeExpiredTokensAndOtps, startCleanupSchedule };

