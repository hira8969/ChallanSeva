const config = require('../config/env');

function notFound(req, res) {
  res.status(404).json({
    requestId: req.requestId,
    error: { code: 'NOT_FOUND', message: `No API route for ${req.method} ${req.path}.` },
  });
}

function errorHandler(error, req, res, _next) {
  let statusCode = error.statusCode || 500;
  let code = error.code || 'INTERNAL_ERROR';
  let message = error.message || 'An unexpected error occurred.';

  if (error.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = Object.values(error.errors).map((entry) => entry.message).join(' ');
  } else if (error.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RECORD';
    message = 'A record with that value already exists.';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'The requested record identifier is invalid.';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body must contain valid JSON.';
  } else if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    code = error.code || 'UPLOAD_ERROR';
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Files must be 10 MB or smaller.' : 'The file could not be uploaded.';
  }

  if (statusCode >= 500) {
    console.error('[api error]', {
      requestId: req.requestId,
      path: req.originalUrl,
      method: req.method,
      code,
      message: error.message,
    });
    if (config.isProduction) message = 'An unexpected server error occurred.';
  }

  res.status(statusCode).json({
    requestId: req.requestId,
    error: { code, message },
  });
}

module.exports = { notFound, errorHandler };
