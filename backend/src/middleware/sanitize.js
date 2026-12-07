function sanitizeObject(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = sanitizeObject(value[i]);
    }
    return value;
  }
  if (value && typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        delete value[key];
      } else {
        value[key] = sanitizeObject(value[key]);
      }
    }
  }
  return value;
}

function mongoSanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') sanitizeObject(req.body);
  if (req.params && typeof req.params === 'object') sanitizeObject(req.params);
  // Express 5 defines req.query as a getter; sanitize nested object properties safely if present.
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete req.query[key];
      } else if (typeof req.query[key] === 'object' && req.query[key] !== null) {
        sanitizeObject(req.query[key]);
      }
    }
  }
  next();
}

module.exports = { mongoSanitize, sanitizeObject };

