const { body, param } = require('express-validator');

const codeParamRule = param('code')
  .exists().withMessage('code is required')
  .bail()
  .isString().withMessage('code must be text')
  .bail()
  .trim()
  .isLength({ min: 6, max: 6 }).withMessage('code must be a six-digit join code')
  .bail()
  .matches(/^[1-9]\d{5}$/).withMessage('code must be a six-digit number with no leading zero');

const sessionStatusRules = [
  codeParamRule,
  body('status')
    .optional()
    .isString().withMessage('status must be text')
    .bail()
    .trim()
    .isIn(['playing', 'ended']).withMessage('status must be "playing" or "ended"'),
  body('current_position')
    .optional()
    .isInt({ min: 1 }).withMessage('current_position must be a positive whole number')
    .toInt(),
];

module.exports = { codeParamRule, sessionStatusRules };
