const AppError = require('../utils/AppError');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return next(new AppError(400, 'VALIDATION_ERROR', firstIssue?.message || 'Invalid request data.'));
    }
    if (source === 'body') req.body = parsed.data;
    else req.validated = { ...(req.validated || {}), [source]: parsed.data };
    return next();
  };
}

module.exports = { validate };

