const { Router } = require('express');
const { requireUser } = require('../middlewares/require-user');
const { registerRules, loginRules } = require('../validators/auth.validator');
const { validate } = require('../middlewares/validate');
const ctrl = require('../controllers/auth.controller');

const router = Router();

// No token needed for register and login.
router.post('/register', registerRules, validate, ctrl.register);
router.post('/login', loginRules, validate, ctrl.login);

// Token required.
router.get('/me', requireUser(), ctrl.me);

module.exports = router;
