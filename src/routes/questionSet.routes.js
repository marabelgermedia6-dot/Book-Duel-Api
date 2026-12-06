const { Router } = require('express');
const ctrl = require('../controllers/questionSet.controller');
const questionRoutes = require('./question.routes');
const { requireUser } = require('../middlewares/require-user');
const uploadCoverMiddleware = require('../middlewares/upload-cover');
const { uploadCover: uploadCoverController } = require('../controllers/uploadCover.controller');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));

router.post('/', ctrl.createQuestionSet);
router.get('/', ctrl.listQuestionSets);
router.get('/:id', ctrl.getQuestionSet);
router.patch('/:id', ctrl.updateQuestionSet);
router.delete('/:id', ctrl.deleteQuestionSet);
router.put('/:id/cover', uploadCoverMiddleware, uploadCoverController);

// Nested questions under a question set
router.use('/:setId/questions', questionRoutes);

module.exports = router;
