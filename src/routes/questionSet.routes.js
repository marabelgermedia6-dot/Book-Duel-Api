const { Router } = require('express');
const ctrl = require('../controllers/questionSet.controller');
const { requireUser } = require('../middlewares/require-user');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));

router.post('/', ctrl.createQuestionSet);
router.get('/', ctrl.listQuestionSets);
router.get('/:id', ctrl.getQuestionSet);
router.patch('/:id', ctrl.updateQuestionSet);
router.delete('/:id', ctrl.deleteQuestionSet);

module.exports = router;
