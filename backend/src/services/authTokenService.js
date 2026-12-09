const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    phoneVerified: Boolean(user.phoneVerified),
    emailVerified: Boolean(user.emailVerified),
    city: user.city || '',
    state: user.state || '',
  };
}

const JWT_ISSUER = 'challanseva.org';
const JWT_AUDIENCE = 'challanseva-clients';

function createTokens(user, userAgent = '') {
  const tokenVersion = Number(user.tokenVersion || 0);
  const accessToken = jwt.sign(
    { sub: String(user._id), role: user.role, type: 'access', tokenVersion },
    config.jwtSecret,
    { algorithm: 'HS256', issuer: JWT_ISSUER, audience: JWT_AUDIENCE, expiresIn: config.jwtExpiresIn },
  );
  const refreshToken = jwt.sign(
    { sub: String(user._id), jti: crypto.randomUUID(), type: 'refresh', tokenVersion },
    config.jwtRefreshSecret,
    { algorithm: 'HS256', issuer: JWT_ISSUER, audience: JWT_AUDIENCE, expiresIn: config.jwtRefreshExpiresIn },
  );
  const refreshEntry = {
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: String(userAgent || '').slice(0, 300),
  };
  return { accessToken, refreshToken, refreshEntry };
}

function attachSessionCookies(res, accessToken, refreshToken) {
  res.cookie(config.cookieName, accessToken, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/api',
    maxAge: 60 * 60 * 1000,
  });
  if (refreshToken) {
    res.cookie(config.refreshCookieName, refreshToken, {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: config.cookieSameSite,
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}

function clearSessionCookies(res) {
  res.clearCookie(config.cookieName, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/api',
  });
  res.clearCookie(config.refreshCookieName, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/api/auth',
  });
}

module.exports = {
  JWT_ISSUER,
  JWT_AUDIENCE,
  hashToken,
  generateOtpCode,
  publicUser,
  createTokens,
  attachSessionCookies,
  clearSessionCookies,
};

