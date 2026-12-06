// Runs the express-validator chain results. Throws when any rule failed.
// Called after the validator rules on a route line.
const { validationResult } = require('express-validator');
const { badRequest } = require('../errors/app-error');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((error) => ({
      field: error.path || error.param,
      message: error.msg,
    }));
    return next(badRequest('VALIDATION_FAILED', details[0].message, details));
  }
  return next();
}

module.exports = { validate };
