// Last stop for any error thrown in a route. Four arguments = error handler.
// The client gets clean JSON; the stack trace stays in the server log.
//
// Order:
//   1. Database constraint -> translated through constraint-map.js
//   2. Invalid JSON        -> 400 INVALID_JSON
//   3. AppError below 500  -> sent with its own status and code (and details)
//   4. Anything else       -> 500 INTERNAL_ERROR, fixed message, stack in terminal only
const constraintMap = require('../errors/constraint-map');

function isConstraintError(error) {
  return error && error.name === 'SequelizeUniqueConstraintError' || (error && error.parent && error.parent.code === '23505');
}

function errorHandler(err, req, res, next) {
  console.error(err);

  // (1) Database unique constraint violation
  if (isConstraintError(err)) {
    const fields = err.fields || {};
    const constraint = err.parent && err.parent.constraint
      ? err.parent.constraint
      : Object.keys(fields)[0];
    const mapped = constraintMap[constraint] || constraintMap.__default;
    return res.status(mapped.status).json({
      error: { code: mapped.code, message: mapped.message },
    });
  }

  // (2) Invalid JSON (Express / body-parser throws SyntaxError)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' },
    });
  }

  // (3) AppError below 500
  if (err.name === 'AppError' && err.status < 500) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.status).json(body);
  }

  // (4) Anything else -> 500, no stack trace to client
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' },
  });
}

module.exports = errorHandler;
