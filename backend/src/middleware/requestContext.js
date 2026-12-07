const crypto = require('node:crypto');

function requestContext(req, res, next) {
  const incomingId = req.get('x-request-id');
  const requestId = incomingId && /^[a-zA-Z0-9_-]{8,80}$/.test(incomingId)
    ? incomingId
    : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

module.exports = { requestContext };

