const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { JWT_ISSUER, JWT_AUDIENCE } = require('../services/authTokenService');

function hasValidClaims(payload) {
  if (!payload || payload.type !== 'access' || !payload.sub) return false;
  if (payload.iss && payload.iss !== JWT_ISSUER) return false;
  if (payload.aud && payload.aud !== JWT_AUDIENCE) return false;
  return true;
}

function readToken(req) {
  const authorization = req.get('authorization') || '';
  if (authorization.startsWith('Bearer ')) return authorization.slice(7).trim();

  const cookies = (req.get('cookie') || '').split(';');
  const sessionCookie = cookies.find((cookie) => cookie.trim().startsWith(`${config.cookieName}=`));
  return sessionCookie ? decodeURIComponent(sessionCookie.trim().slice(config.cookieName.length + 1)) : '';
}

async function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], clockTolerance: 5 });
    if (!hasValidClaims(payload)) return next();
    const user = await User.findById(payload.sub).select('name email phone role isActive tokenVersion');
    if (user?.isActive && (payload.tokenVersion ?? 0) === (user.tokenVersion ?? 0)) {
      req.user = user;
    }
  } catch {
    // A public request stays public when an optional session has expired.
  }
  return next();
}

async function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.'));
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], clockTolerance: 5 });
    if (!hasValidClaims(payload)) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Your session is invalid or has expired. Please sign in again.');
    }
    const user = await User.findById(payload.sub).select('name email phone role isActive tokenVersion');
    if (!user || !user.isActive || (payload.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Your session is no longer active. Please sign in again.');
    }
    req.user = user;
    return next();
  } catch (error) {
    if (error.isOperational) return next(error);
    return next(new AppError(401, 'AUTH_REQUIRED', 'Your session is invalid or has expired. Please sign in again.'));
  }
}

function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'));
    }
    return next();
  };
}

module.exports = { optionalAuth, requireAuth, requireRoles, readToken };
