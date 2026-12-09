const config = require('../config/env');
const AppError = require('../utils/AppError');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE']);
const VALID_HOST_PATTERN = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

const BLOCKED_PROBE_PATTERNS = [
  /\/\.(env|git|hg|svn|htaccess|htpasswd|aws|docker)/i,
  /\/(wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma|phpinfo|adminer|actuator|server-status)/i,
];

function scannerAndMethodGuard(req, res, next) {
  if (!ALLOWED_METHODS.has(req.method)) {
    return next(new AppError(405, 'METHOD_NOT_ALLOWED', 'HTTP method not allowed.'));
  }

  const rawUrl = String(req.originalUrl || req.url || '');
  if (rawUrl.includes('..') || /%2e%2e|%252e|\\|\0/i.test(rawUrl)) {
    return res.status(400).json({ error: { code: 'INVALID_PATH', message: 'Malformed request path rejected.' } });
  }

  if (BLOCKED_PROBE_PATTERNS.some((re) => re.test(rawUrl))) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resource not found.' } });
  }

  return next();
}

function hostHeaderGuard(req, _res, next) {
  const host = req.get('host');
  if (host && (!VALID_HOST_PATTERN.test(host) || host.includes('..'))) {
    return next(new AppError(400, 'INVALID_HOST_HEADER', 'Invalid Host header.'));
  }
  return next();
}

function enforceJsonContentType(req, _res, next) {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();
  if (req.path.startsWith('/api/payments/webhook')) return next();
  if (req.path === '/api/contact' || /^\/api\/cases\/[^/]+\/documents$/.test(req.path)) return next();

  const contentLength = Number(req.get('content-length') || 0);
  const hasBody = contentLength > 0 || Boolean(req.get('transfer-encoding'));
  if (!hasBody) return next();

  const contentType = String(req.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.'));
  }
  return next();
}

function csrfOriginGuard(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  // Payment gateway server-to-server webhooks authenticate via HMAC signatures.
  if (req.path.startsWith('/api/payments/webhook')) return next();

  const origin = req.get('origin');
  if (origin) {
    if (!config.allowedOrigins.includes(origin)) {
      return next(new AppError(403, 'CSRF_ORIGIN_REJECTED', 'Untrusted cross-origin request rejected.'));
    }
    return next();
  }

  const secFetchSite = String(req.get('sec-fetch-site') || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    return next(new AppError(403, 'CSRF_CROSS_SITE_REJECTED', 'Cross-site request blocked by security policy.'));
  }

  const referer = req.get('referer');
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!config.allowedOrigins.includes(refOrigin) && refOrigin !== `${req.protocol}://${req.get('host')}`) {
        return next(new AppError(403, 'CSRF_REFERER_REJECTED', 'Untrusted request referer rejected.'));
      }
    } catch {
      return next(new AppError(403, 'CSRF_REFERER_INVALID', 'Invalid request referer header.'));
    }
  }

  return next();
}

module.exports = {
  scannerAndMethodGuard,
  hostHeaderGuard,
  enforceJsonContentType,
  csrfOriginGuard,
};
