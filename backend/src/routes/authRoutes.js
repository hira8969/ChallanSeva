const express = require('express');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireDatabase } = require('../config/db');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth, optionalAuth, readToken } = require('../middleware/auth');
const { isDatabaseReady } = require('../config/db');
const { authLimiter, registerLimiter, otpLimiter } = require('../middleware/rateLimiters');
const { validate } = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  profileUpdateSchema,
  strongPasswordSchema,
} = require('../validators/schemas');
const { recordAudit } = require('../utils/audit');
const { dispatchEmail, dispatchSms, createNotification } = require('../services/notifications');
const {
  hashToken,
  generateOtpCode,
  publicUser,
  createTokens,
  attachSessionCookies,
  clearSessionCookies,
} = require('../services/authTokenService');

const router = express.Router();

const normalizePhone = (value = '') => String(value).replace(/[\s()-]/g, '');
// Valid bcryptjs cost-12 hash used strictly to equalize timing when account is missing.
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7e1k1Qqv1d6X2qQ5d8m8iZ3o8p9L1yW';
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000;

async function issueUserSession(user, res, req) {
  const { accessToken, refreshToken, refreshEntry } = createTokens(user, req.get('user-agent'));
  await User.updateOne(
    { _id: user._id },
    {
      $set: { lastLoginAt: new Date(), failedLoginAttempts: 0, lockUntil: null },
      $push: { refreshTokens: { $each: [refreshEntry], $slice: -5 } },
    },
  );
  attachSessionCookies(res, accessToken, refreshToken);
  if (req.get('x-client-type') === 'mobile') {
    return { accessToken, refreshToken };
  }
  return {};
}

router.post('/register', registerLimiter, requireDatabase, validate(registerSchema), asyncHandler(async (req, res) => {
  const { name, email, phone, password, city, state } = req.body;
  const normalizedEmail = email.toLowerCase();
  const normalizedPhone = normalizePhone(phone);

  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account with that email already exists.');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'customer',
    city,
    state,
  });

  const mobileSession = await issueUserSession(user, res, req);
  await createNotification({
    recipient: user._id,
    type: 'account',
    title: 'Welcome to CHALAN SEVA.org',
    body: 'Your account is active. Add vehicles to your garage or check pending challans.',
    resourceType: 'user',
    resourceId: user._id,
  });
  await recordAudit({ actor: user, action: 'user.registered', entityType: 'user', entityId: user._id, req });
  res.status(201).json({ user: publicUser(user), ...mobileSession });
}));

router.post('/login', authLimiter, requireDatabase, validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, phone, password } = req.body;
  const query = email
    ? { email: email.toLowerCase() }
    : { phone: normalizePhone(phone) };

  const user = await User.findOne(query).select('+passwordHash +failedLoginAttempts +lockUntil');
  if (user && user.lockUntil && user.lockUntil > new Date()) {
    await recordAudit({ actor: user, action: 'user.login_locked', entityType: 'user', entityId: user._id, req }).catch(() => {});
    throw new AppError(429, 'ACCOUNT_LOCKED', 'Too many failed sign-in attempts. Please wait 15 minutes before trying again.');
  }

  const passwordValid = await bcrypt.compare(password, user?.passwordHash || DUMMY_BCRYPT_HASH);
  if (!user || !user.isActive || !passwordValid) {
    if (user && user.isActive) {
      const nextAttempts = Number(user.failedLoginAttempts || 0) + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            failedLoginAttempts: shouldLock ? 0 : nextAttempts,
            lockUntil: shouldLock ? new Date(Date.now() + LOGIN_LOCK_DURATION_MS) : null,
          },
        },
      );
      await recordAudit({ actor: user, action: shouldLock ? 'user.account_locked' : 'user.login_failed', entityType: 'user', entityId: user._id, req }).catch(() => {});
    }
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/mobile or password is incorrect.');
  }

  const mobileSession = await issueUserSession(user, res, req);
  await recordAudit({ actor: user, action: 'user.login', entityType: 'user', entityId: user._id, req });
  res.json({ user: publicUser(user), ...mobileSession });
}));

router.post('/refresh', authLimiter, requireDatabase, asyncHandler(async (req, res) => {
  const cookies = (req.get('cookie') || '').split(';');
  const cookiePair = cookies.find((c) => c.trim().startsWith(`${config.refreshCookieName}=`));
  const rawRefresh = req.body?.refreshToken || (cookiePair ? decodeURIComponent(cookiePair.trim().slice(config.refreshCookieName.length + 1)) : '');
  if (!rawRefresh || typeof rawRefresh !== 'string') {
    throw new AppError(401, 'REFRESH_TOKEN_MISSING', 'Session refresh token is required.');
  }

  let payload;
  try {
    payload = jwt.verify(rawRefresh, config.jwtRefreshSecret, { algorithms: ['HS256'] });
  } catch {
    clearSessionCookies(res);
    throw new AppError(401, 'REFRESH_TOKEN_INVALID', 'Your session has expired. Please sign in again.');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    clearSessionCookies(res);
    throw new AppError(401, 'REFRESH_TOKEN_INVALID', 'Your session has expired. Please sign in again.');
  }

  const tokenHash = hashToken(rawRefresh);
  const user = await User.findOne({ _id: payload.sub, isActive: true }).select('+refreshTokens');
  const versionMatch = user && (payload.tokenVersion ?? 0) === (user.tokenVersion ?? 0);
  const existing = versionMatch && user.refreshTokens?.find((entry) => entry.tokenHash === tokenHash && entry.expiresAt > new Date());
  if (!user || !existing) {
    // Possible stolen refresh token replay: revoke all sessions for safety.
    if (user) {
      await User.updateOne({ _id: user._id }, { $set: { refreshTokens: [] }, $inc: { tokenVersion: 1 } }).catch(() => {});
      await recordAudit({ actor: user, action: 'user.refresh_token_reuse_detected', entityType: 'user', entityId: user._id, req }).catch(() => {});
    }
    clearSessionCookies(res);
    throw new AppError(401, 'REFRESH_TOKEN_REVOKED', 'Session is no longer valid. Please sign in again.');
  }

  const { accessToken, refreshToken, refreshEntry } = createTokens(user, req.get('user-agent'));
  await User.updateOne(
    { _id: user._id },
    { $pull: { refreshTokens: { tokenHash } } },
  );
  await User.updateOne(
    { _id: user._id },
    { $push: { refreshTokens: { $each: [refreshEntry], $slice: -5 } } },
  );
  attachSessionCookies(res, accessToken, refreshToken);

  const mobilePayload = req.get('x-client-type') === 'mobile' ? { accessToken, refreshToken } : {};
  res.json({ user: publicUser(user), ...mobilePayload });
}));

router.post('/otp/request', otpLimiter, requireDatabase, validate(otpRequestSchema), asyncHandler(async (req, res) => {
  if (!config.smsConfigured) {
    throw new AppError(503, 'SMS_PROVIDER_UNAVAILABLE', 'Mobile OTP delivery requires an authorized SMS gateway configuration.');
  }
  const phone = normalizePhone(req.body.phone);
  const user = await User.findOne({ phone, isActive: true });
  if (!user) {
    // Prevent account enumeration while failing safely.
    return res.json({ sent: true, message: 'If an account matches this mobile number, an OTP has been queued.' });
  }

  const otp = generateOtpCode();
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        otpCodeHash: hashToken(otp),
        otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        otpAttempts: 0,
        otpPurpose: req.body.purpose,
      },
    },
  );
  const smsResult = await dispatchSms({
    phone,
    message: `Your CHALAN SEVA.org verification code is ${otp}. Valid for 10 minutes.`,
  });
  if (!smsResult.delivered) {
    throw new AppError(502, 'OTP_DELIVERY_FAILED', 'Could not send OTP via the configured SMS provider.');
  }
  await recordAudit({ actor: user, action: 'user.otp_requested', entityType: 'user', entityId: user._id, metadata: { purpose: req.body.purpose }, req });
  return res.json({ sent: true, expiresInSeconds: 600, message: 'OTP sent to your registered mobile number.' });
}));

router.post('/otp/verify', otpLimiter, requireDatabase, validate(otpVerifySchema), asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const user = await User.findOne({ phone, isActive: true }).select('+otpCodeHash +otpExpiresAt +otpAttempts +otpPurpose');
  if (!user || !user.otpCodeHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw new AppError(400, 'OTP_INVALID_OR_EXPIRED', 'The verification code is invalid or has expired.');
  }
  if (user.otpAttempts >= 5) {
    throw new AppError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect OTP attempts. Request a new code.');
  }
  if (user.otpPurpose !== req.body.purpose || user.otpCodeHash !== hashToken(req.body.otp)) {
    await User.updateOne({ _id: user._id, otpAttempts: { $lt: 5 } }, { $inc: { otpAttempts: 1 } });
    throw new AppError(400, 'OTP_INCORRECT', 'The OTP code entered is incorrect.');
  }

  const verifiedUser = await User.findOneAndUpdate(
    { _id: user._id, otpCodeHash: user.otpCodeHash, otpAttempts: { $lt: 5 } },
    {
      $set: { phoneVerified: true, otpAttempts: 0 },
      $unset: { otpCodeHash: '', otpExpiresAt: '', otpPurpose: '' },
    },
    { new: true },
  );
  if (!verifiedUser) {
    throw new AppError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect OTP attempts. Request a new code.');
  }
  user.phoneVerified = true;

  let mobileSession = {};
  if (req.body.purpose === 'login') {
    mobileSession = await issueUserSession(user, res, req);
  }
  await recordAudit({ actor: user, action: 'user.otp_verified', entityType: 'user', entityId: user._id, req });
  res.json({ verified: true, user: publicUser(user), ...mobileSession });
}));

router.post('/verify-email/request', otpLimiter, requireDatabase, requireAuth, asyncHandler(async (req, res) => {
  if (!config.emailConfigured) {
    throw new AppError(503, 'EMAIL_PROVIDER_UNAVAILABLE', 'Email verification delivery requires an authorized email service configuration.');
  }
  const rawToken = crypto.randomBytes(32).toString('hex');
  await User.updateOne(
    { _id: req.user._id },
    { $set: { emailVerifyTokenHash: hashToken(rawToken), emailVerifyExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } },
  );
  const verifyUrl = `${config.allowedOrigins[0] || 'http://localhost:5173'}/verify-email?token=${rawToken}`;
  await dispatchEmail({
    to: req.user.email,
    subject: 'Verify your CHALAN SEVA.org email address',
    text: `Verify your email address by visiting: ${verifyUrl}`,
  });
  res.json({ sent: true, message: 'Verification email sent.' });
}));

router.post('/verify-email', authLimiter, requireDatabase, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '').trim();
  if (!token) throw new AppError(400, 'VALIDATION_ERROR', 'Verification token is required.');
  const user = await User.findOne({
    emailVerifyTokenHash: hashToken(token),
    emailVerifyExpiresAt: { $gt: new Date() },
  });
  if (!user) throw new AppError(400, 'TOKEN_INVALID', 'Email verification link is invalid or expired.');
  await User.updateOne(
    { _id: user._id },
    { $set: { emailVerified: true }, $unset: { emailVerifyTokenHash: '', emailVerifyExpiresAt: '' } },
  );
  res.json({ verified: true });
}));

router.post('/forgot-password', otpLimiter, requireDatabase, validate(forgotPasswordSchema), asyncHandler(async (req, res) => {
  if (!config.emailConfigured) {
    throw new AppError(503, 'EMAIL_PROVIDER_UNAVAILABLE', 'Password reset email delivery requires an email service configuration. Contact support for manual recovery.');
  }
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email, isActive: true });
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    await User.updateOne(
      { _id: user._id },
      { $set: { resetPasswordTokenHash: hashToken(rawToken), resetPasswordExpiresAt: new Date(Date.now() + 30 * 60 * 1000) } },
    );
    const resetUrl = `${config.allowedOrigins[0] || 'http://localhost:5173'}/reset-password?token=${rawToken}`;
    await dispatchEmail({
      to: user.email,
      subject: 'CHALAN SEVA.org Password Reset',
      text: `Reset your password within 30 minutes using this link: ${resetUrl}`,
    });
    await recordAudit({ actor: user, action: 'user.password_reset_requested', entityType: 'user', entityId: user._id, req });
  }
  res.json({ sent: true, message: 'If an account exists for this email, password reset instructions have been sent.' });
}));

router.post('/reset-password', authLimiter, requireDatabase, validate(resetPasswordSchema), asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetPasswordTokenHash: hashToken(req.body.token),
    resetPasswordExpiresAt: { $gt: new Date() },
    isActive: true,
  });
  if (!user) {
    throw new AppError(400, 'RESET_TOKEN_INVALID', 'Password reset token is invalid or has expired.');
  }
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  user.refreshTokens = [];
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();
  clearSessionCookies(res);
  await recordAudit({ actor: user, action: 'user.password_reset', entityType: 'user', entityId: user._id, req });
  res.json({ ok: true, message: 'Your password has been reset. Please sign in.' });
}));

router.get('/session', asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.json({ authenticated: false, user: null });
  if (!isDatabaseReady()) return res.json({ authenticated: false, user: null });
  return optionalAuth(req, res, () => {
    res.json({ authenticated: Boolean(req.user), user: req.user ? publicUser(req.user) : null });
  });
}));

router.get('/me', requireDatabase, requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch('/profile', requireDatabase, requireAuth, validate(profileUpdateSchema), asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name) updates.name = req.body.name;
  if (req.body.phone) updates.phone = normalizePhone(req.body.phone);
  if (req.body.city !== undefined) updates.city = req.body.city;
  if (req.body.state !== undefined) updates.state = req.body.state;

  const updated = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
  await recordAudit({ actor: req.user, action: 'user.profile_updated', entityType: 'user', entityId: req.user._id, req });
  res.json({ user: publicUser(updated) });
}));

router.post('/logout', optionalAuth, asyncHandler(async (req, res) => {
  const cookies = (req.get('cookie') || '').split(';');
  const cookiePair = cookies.find((c) => c.trim().startsWith(`${config.refreshCookieName}=`));
  const rawRefresh = req.body?.refreshToken || (cookiePair ? decodeURIComponent(cookiePair.trim().slice(config.refreshCookieName.length + 1)) : '');
  let targetUserId = req.user?._id;
  if (!targetUserId && typeof rawRefresh === 'string' && rawRefresh) {
    try {
      const payload = jwt.verify(rawRefresh, config.jwtRefreshSecret, { algorithms: ['HS256'] });
      if (payload.type === 'refresh' && payload.sub) targetUserId = payload.sub;
    } catch {
      // Ignore expired/invalid refresh cookie during logout cleanup.
    }
  }
  if (rawRefresh && targetUserId && isDatabaseReady()) {
    await User.updateOne({ _id: targetUserId }, { $pull: { refreshTokens: { tokenHash: hashToken(rawRefresh) } } }).catch(() => {});
  }
  clearSessionCookies(res);
  res.json({ ok: true });
}));

router.post('/change-password', requireDatabase, requireAuth, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const parsed = strongPasswordSchema.safeParse(newPassword);
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Use a stronger password (min 10 chars, upper, lower, number).');
  }
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Your current password is incorrect.');
  }
  user.passwordHash = await bcrypt.hash(parsed.data, 12);
  user.refreshTokens = [];
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await recordAudit({ actor: req.user, action: 'user.password_changed', entityType: 'user', entityId: req.user._id, req });
  clearSessionCookies(res);
  res.json({ ok: true, message: 'Password updated. Please sign in again with your new password.' });
}));

module.exports = router;
