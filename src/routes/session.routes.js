const { Router } = require('express');
const ctrl = require('../controllers/session.controller');
const { requireUser } = require('../middlewares/require-user');
const { requireHubKey } = require('../middlewares/hubKey');
const { answerRules } = require('../validators/auth.validator');
const { validate } = require('../middlewares/validate');

const router = Router();

// Host routes - require a host or admin account
router.post('/', requireUser('HOST', 'ADMIN'), ctrl.createSession);
router.get('/:code', requireUser('HOST', 'ADMIN'), ctrl.getSession);
router.patch('/:code', requireUser('HOST', 'ADMIN'), ctrl.endSession);

// Player join - any logged-in account
router.post('/:code/players', requireUser(), ctrl.joinSession);

// Host round management
router.post('/:code/rounds', requireUser('HOST', 'ADMIN'), ctrl.startRound);

// Current round: host or seated player
router.get('/:code/rounds/current', requireUser(), ctrl.getCurrentRound);

// Player answer submission
router.post('/:code/answers', requireUser(), answerRules, validate, ctrl.submitAnswer);

// Public leaderboard
router.get('/:code/leaderboard', ctrl.getLeaderboard);

// Hub endpoint for results
router.get('/:code/results', requireHubKey, ctrl.getLeaderboard);

module.exports = router;
