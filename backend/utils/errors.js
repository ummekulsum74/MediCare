function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        message: result.error.issues[0]?.message || 'Please check the information you entered.',
        errors: result.error.issues,
      });
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = { asyncHandler, validate };
