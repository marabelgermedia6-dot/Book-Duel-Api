const { Router } = require('express');
const ctrl = require('../controllers/question.controller');
const { requireUser } = require('../middlewares/require-user');
const {
  listQuestionsRules,
  createQuestionRules,
  updateQuestionRules,
  updateChoiceRules,
  setIdParamRule,
  questionIdParamRule,
  choiceIdParamRule,
} = require('../validators/question.validator');
const { validate } = require('../middlewares/validate');

const router = Router({ mergeParams: true });

// All question/choice routes require a logged-in host or admin.
router.use(requireUser('HOST', 'ADMIN'));

// Questions under a question set
router.get('/', listQuestionsRules, validate, ctrl.listQuestions);
router.post('/', createQuestionRules, validate, ctrl.createQuestionWithChoices);
router.patch('/:questionId', updateQuestionRules, validate, ctrl.updateQuestion);
router.delete('/:questionId', questionIdParamRule, validate, ctrl.deleteQuestion);

// Choices under a question
router.get('/:questionId/choices', setIdParamRule, questionIdParamRule, validate, ctrl.listChoices);
router.patch('/:questionId/choices/:choiceId', setIdParamRule, updateChoiceRules, validate, ctrl.updateChoice);
router.delete('/:questionId/choices/:choiceId', setIdParamRule, choiceIdParamRule, validate, ctrl.deleteChoice);

module.exports = router;
