const { body, param } = require('express-validator');

// School ID pattern: alphanumeric plus hyphen, 3-20 chars (matches the data dictionary format).
const schoolIdRule = body('school_id')
  .exists().withMessage('school_id is required')
  .bail()
  .isString().withMessage('school_id must be text')
  .bail()
  .trim()
  .isLength({ min: 3, max: 20 }).withMessage('school_id must be 3 to 20 characters')
  .bail()
  .matches(/^[A-Za-z0-9-]+$/).withMessage('school_id may only contain letters, numbers and hyphens');

const emailRule = body('email')
  .exists().withMessage('email is required')
  .bail()
  .isString().withMessage('email must be text')
  .bail()
  .trim()
  .isEmail().withMessage('email must be a valid email address')
  .bail()
  .normalizeEmail();

const passwordRule = body('password')
  .exists().withMessage('password is required')
  .bail()
  .isString().withMessage('password must be text')
  .bail()
  .trim()
  .isLength({ min: 8, max: 72 }).withMessage('password must be 8 to 72 characters')
  .bail()
  .matches(/[A-Za-z]/).withMessage('password must contain at least one letter')
  .bail()
  .matches(/\d/).withMessage('password must contain at least one number');

const fullNameRule = body('full_name')
  .exists().withMessage('full_name is required')
  .bail()
  .isString().withMessage('full_name must be text')
  .bail()
  .trim()
  .isLength({ min: 2, max: 120 }).withMessage('full_name must be 2 to 120 characters');

const idParamRule = param('id')
  .exists().withMessage('id is required')
  .bail()
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const roleRule = body('role')
  .exists().withMessage('role is required')
  .bail()
  .isString().withMessage('role must be text')
  .bail()
  .trim()
  .toUpperCase()
  .isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST or ADMIN');

const registerRules = [
  schoolIdRule,
  fullNameRule,
  emailRule,
  passwordRule,
  // Deliberately NO rule for role: register always creates PLAYER,
  // and matchedData strips anything not listed here.
];

const loginRules = [
  schoolIdRule,
  body('password')
    .exists().withMessage('password is required')
    .bail()
    .isString().withMessage('password must be text'),
];

const answerRules = [
  body('question_id')
    .exists().withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice_id')
    .exists().withMessage('choice_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('choice_id must be a positive whole number')
    .toInt(),
];

module.exports = { registerRules, loginRules, idParamRule, roleRule, answerRules };
