// Week 12: role-based guard, runs BEFORE validation on protected routes.
//   requireUser()              -> any logged-in account (401 if none)
//   requireUser('HOST', 'ADMIN') -> only those roles (401 if none, 403 if wrong role)
const { unauthorized, forbidden } = require('../errors/app-error');

function requireUser(...allowedRoles) {
  return function requireUserMiddleware(req, res, next) {
    if (!req.user) {
      return next(unauthorized('Log in first: send the header Authorization: Bearer <token>.'));
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role.toUpperCase())) {
      return next(forbidden('Your account role is not allowed to do that.'));
    }
    return next();
  };
}

module.exports = { requireUser };
