const { Router } = require('express');
const { requireUser } = require('../middlewares/require-user');
const { idParamRule, roleRule } = require('../validators/auth.validator');
const { validate } = require('../middlewares/validate');
const ctrl = require('../controllers/user.controller');

const router = Router();

router.use(requireUser('ADMIN'));

router.get('/', ctrl.listUsers);
router.patch('/:id', idParamRule, roleRule, validate, ctrl.changeRole);

module.exports = router;
