const mongoose = require('mongoose');
const APIRequestLog = require('../models/APIRequestLog');
const AppError = require('../utils/AppError');
const { maskString } = require('../utils/masking');
const { isSafeExternalHttpsUrl } = require('../utils/fileSecurity');

const rateBuckets = new Map();

function enforceProviderRateLimit(providerCode, limitPerMinute = 60) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const timestamps = (rateBuckets.get(providerCode) || []).filter((ts) => ts > windowStart);
  if (timestamps.length >= limitPerMinute) {
    throw new AppError(429, 'PROVIDER_RATE_LIMITED', 'Provider request limit reached. Please retry shortly.');
  }
  timestamps.push(now);
  rateBuckets.set(providerCode, timestamps);
}

async function logUsage({ requestId, providerCode, adapterName, serviceType, userId, identifier, status, httpStatus, latencyMs, errorCode, errorMessage }) {
  if (mongoose.connection.readyState !== 1) return;
  try {
    await APIRequestLog.create({
      requestId,
      providerCode,
      adapterName,
      serviceType,
      user: userId || undefined,
      maskedIdentifier: identifier ? maskString(identifier, 2, 4) : undefined,
      status,
      httpStatus,
      latencyMs,
      errorCode,
      errorMessage: errorMessage ? String(errorMessage).slice(0, 300) : undefined,
    });
  } catch {
    // Logging must never break the primary request lifecycle.
  }
}

async function executeProviderRequest({
  requestId,
  providerCode,
  adapterName,
  serviceType,
  userId,
  identifier,
  isAuthorized,
  url,
  apiKey,
  headers = {},
  method = 'POST',
  body,
  timeoutMs = 15000,
  maxRetries = 2,
  rateLimitPerMinute = 60,
  unavailableCode = 'PROVIDER_UNAVAILABLE',
  unavailableMessage = 'This authorized verification service is not configured yet.',
}) {
  const startedAt = Date.now();

  if (!isAuthorized || !url || !apiKey) {
    await logUsage({
      requestId,
      providerCode,
      adapterName,
      serviceType,
      userId,
      identifier,
      status: 'unconfigured',
      latencyMs: Date.now() - startedAt,
      errorCode: unavailableCode,
      errorMessage: unavailableMessage,
    });
    throw new AppError(503, unavailableCode, unavailableMessage);
  }

  if (!isSafeExternalHttpsUrl(url)) {
    throw new AppError(400, 'UNSAFE_PROVIDER_URL', 'External provider URL must be a valid public HTTPS endpoint.');
  }

  try {
    enforceProviderRateLimit(providerCode, rateLimitPerMinute);
  } catch (rateError) {
    await logUsage({
      requestId,
      providerCode,
      adapterName,
      serviceType,
      userId,
      identifier,
      status: 'rate_limited',
      httpStatus: 429,
      latencyMs: Date.now() - startedAt,
      errorCode: rateError.code,
      errorMessage: rateError.message,
    });
    throw rateError;
  }

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetch(url, {
        method,
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
          accept: 'application/json',
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.ok) {
        let payload;
        try {
          payload = await response.json();
        } catch {
          throw new AppError(502, 'PROVIDER_INVALID_RESPONSE', 'The authorized provider returned an unreadable response.');
        }

        await logUsage({
          requestId,
          providerCode,
          adapterName,
          serviceType,
          userId,
          identifier,
          status: 'success',
          httpStatus: response.status,
          latencyMs: Date.now() - startedAt,
        });
        return payload;
      }

      if (response.status >= 400 && response.status < 500) {
        const err = new AppError(502, 'PROVIDER_REQUEST_REJECTED', 'The authorized data provider rejected this lookup request.');
        await logUsage({
          requestId,
          providerCode,
          adapterName,
          serviceType,
          userId,
          identifier,
          status: 'failed',
          httpStatus: response.status,
          latencyMs: Date.now() - startedAt,
          errorCode: err.code,
          errorMessage: err.message,
        });
        throw err;
      }

      lastError = new AppError(502, 'PROVIDER_ERROR', 'The authorized data provider returned a server error.');
      lastError.httpStatus = response.status;
    } catch (error) {
      if (error.isOperational) {
        if (error.code === 'PROVIDER_REQUEST_REJECTED' || error.code === 'PROVIDER_INVALID_RESPONSE') throw error;
        lastError = error;
      } else if (error.name === 'TimeoutError' || error.name === 'AbortError') {
        lastError = new AppError(504, 'PROVIDER_TIMEOUT', 'The authorized data provider timed out. Please try again.');
      } else {
        lastError = new AppError(502, 'PROVIDER_UNREACHABLE', 'The authorized data provider could not be reached. Please try again later.');
      }
    }

    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }

  await logUsage({
    requestId,
    providerCode,
    adapterName,
    serviceType,
    userId,
    identifier,
    status: lastError?.code === 'PROVIDER_TIMEOUT' ? 'timeout' : 'failed',
    httpStatus: lastError?.httpStatus,
    latencyMs: Date.now() - startedAt,
    errorCode: lastError?.code || 'PROVIDER_ERROR',
    errorMessage: lastError?.message,
  });

  throw lastError || new AppError(502, 'PROVIDER_ERROR', 'The authorized data provider could not complete this lookup.');
}

module.exports = { executeProviderRequest, enforceProviderRateLimit };

