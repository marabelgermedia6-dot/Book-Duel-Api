const { Router } = require('express');
const currentUser = require('../middlewares/current-user');

const healthRoutes = require('./health.routes');
const gameInfoRoutes = require('./gameInfo.routes');
const resultsRoutes = require('./results.routes');
const docsRoutes = require('./docs.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const questionSetRoutes = require('./questionSet.routes');
const sessionRoutes = require('./session.routes');

const router = Router();

// Hub endpoints first - no caller required.
router.use('/health', healthRoutes);
router.use('/game-info', gameInfoRoutes);
router.use('/results', resultsRoutes);

// API documentation (Swagger UI + OpenAPI) - mount BEFORE currentUser so it
// works without a token.
router.use(docsRoutes);

// Who is calling? Sets req.user = null when there is no token; never throws here.
router.use(currentUser);

// Auth: register/login work with no token; /me needs a caller.
router.use('/auth', authRoutes);

// Admin-only account management.
router.use('/users', userRoutes);

// Protected modules (guards are applied inside each route file).
router.use('/question-sets', questionSetRoutes);
router.use('/sessions', sessionRoutes);

module.exports = router;
