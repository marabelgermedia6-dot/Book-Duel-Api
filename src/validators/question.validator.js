const { body, param, query } = require('express-validator');

const idParamRule = param('id')
  .exists().withMessage('id is required')
  .bail()
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const setIdParamRule = param('setId')
  .exists().withMessage('setId is required')
  .bail()
  .isInt({ min: 1 }).withMessage('setId must be a positive whole number')
  .toInt();

const questionIdParamRule = param('questionId')
  .exists().withMessage('questionId is required')
  .bail()
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

const choiceIdParamRule = param('choiceId')
  .exists().withMessage('choiceId is required')
  .bail()
  .isInt({ min: 1 }).withMessage('choiceId must be a positive whole number')
  .toInt();

const createQuestionRules = [
  setIdParamRule,
  body('text')
    .exists().withMessage('text is required')
    .bail()
    .isString().withMessage('text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 1000 }).withMessage('text must be 1 to 1000 characters'),
  body('type')
    .optional()
    .isString().withMessage('type must be text')
    .bail()
    .trim()
    .isIn(['multiple_choice', 'true_false']).withMessage('type must be multiple_choice or true_false'),
  body('time_limit_sec')
    .optional()
    .isInt({ min: 5, max: 60 }).withMessage('time_limit_sec must be 5 to 60 seconds')
    .toInt(),
  body('choices')
    .exists().withMessage('choices is required')
    .bail()
    .isArray({ min: 2, max: 6 }).withMessage('choices must be 2 to 6 items'),
  body('choices.*.text')
    .exists().withMessage('choice text is required')
    .bail()
    .isString().withMessage('choice text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 120 }).withMessage('choice text must be 1 to 120 characters'),
  body('choices.*.is_correct')
    .optional()
    .isBoolean().withMessage('is_correct must be a boolean'),
];

const updateQuestionRules = [
  setIdParamRule,
  questionIdParamRule,
  body('text')
    .optional()
    .isString().withMessage('text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 1000 }).withMessage('text must be 1 to 1000 characters'),
  body('type')
    .optional()
    .isString().withMessage('type must be text')
    .bail()
    .trim()
    .isIn(['multiple_choice', 'true_false']).withMessage('type must be multiple_choice or true_false'),
  body('time_limit_sec')
    .optional()
    .isInt({ min: 5, max: 60 }).withMessage('time_limit_sec must be 5 to 60 seconds')
    .toInt(),
];

const updateChoiceRules = [
  setIdParamRule,
  questionIdParamRule,
  choiceIdParamRule,
  body('text')
    .optional()
    .isString().withMessage('text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 120 }).withMessage('choice text must be 1 to 120 characters'),
  body('is_correct')
    .optional()
    .isBoolean().withMessage('is_correct must be a boolean'),
];

const listQuestionsRules = [
  setIdParamRule,
  ...require('./list.validator').pageRules,
  ...require('./list.validator').sortRules(['position', 'text', 'type', 'time_limit_sec']),
  query('q')
    .optional()
    .isString().withMessage('q must be text')
    .bail()
    .trim(),
];

module.exports = {
  idParamRule,
  setIdParamRule,
  questionIdParamRule,
  choiceIdParamRule,
  createQuestionRules,
  updateQuestionRules,
  updateChoiceRules,
  listQuestionsRules,
};
