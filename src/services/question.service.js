const questionRepo = require('../repositories/question.repository');
const choiceRepo = require('../repositories/choice.repository');
const questionSetRepo = require('../repositories/questionSet.repository');
const { sequelize } = require('../models');
const { conflict, badRequest, notFound } = require('../errors/app-error');

// Returns the max position + 1 for a question set, or 1 if empty.
async function nextPosition(questionSetId) {
  const { Question } = require('../models');
  const row = await Question.findOne({
    where: { question_set_id: questionSetId },
    order: [['position', 'DESC']],
    attributes: ['position'],
  });
  return row ? Number(row.position) + 1 : 1;
}

async function listQuestions(questionSetId, actorUserId, { page, limit, sort, order, q }) {
  const questionSet = await questionSetRepo.findQuestionSetById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found');
  }
  return questionRepo.findQuestionsBySet(questionSetId, { page, limit, sort, order, q });
}

async function createQuestionWithChoices(questionSetId, actorUserId, { text, type, time_limit_sec, choices }) {
  const questionSet = await questionSetRepo.findQuestionSetById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found');
  }

  // Frozen set: already used by a game session
  if (await questionSetRepo.isQuestionSetUsedByGame(questionSetId)) {
    throw conflict('QUESTION_SET_FROZEN', 'This question set is already used by a game and cannot be changed.');
  }

  // Exactly one correct choice
  const correctChoices = (choices || []).filter((c) => c.is_correct === true);
  if (correctChoices.length !== 1) {
    throw badRequest('QUESTION_NEEDS_ONE_CORRECT', 'A question must have exactly one correct choice.');
  }

  const position = await nextPosition(questionSetId);

  return sequelize.transaction(async (t) => {
    const question = await questionRepo.createQuestion({
      question_set_id: questionSetId,
      text: text.trim(),
      type: type || 'multiple_choice',
      time_limit_sec: time_limit_sec || 20,
      position,
    }, { transaction: t });

    const choiceRows = [];
    let pos = 0;
    for (const c of choices || []) {
      choiceRows.push(await choiceRepo.createChoice({
        question_id: question.question_id,
        text: c.text.trim(),
        position: pos,
        is_correct: c.is_correct === true,
      }, { transaction: t }));
      pos += 1;
    }

    return { ...question.toJSON(), choices: choiceRows };
  });
}

async function updateQuestion(questionSetId, questionId, actorUserId, data) {
  const question = await questionRepo.findQuestionById(questionId);
  if (!question || Number(question.question_set_id) !== Number(questionSetId)) {
    throw notFound('QUESTION_NOT_FOUND', 'Question not found');
  }

  const questionSet = await questionSetRepo.findQuestionSetById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found');
  }

  if (await questionSetRepo.isQuestionSetUsedByGame(questionSetId)) {
    throw conflict('QUESTION_SET_FROZEN', 'This question set is already used by a game and cannot be changed.');
  }

  return questionRepo.updateQuestion(questionId, questionSetId, data);
}

async function deleteQuestion(questionSetId, questionId, actorUserId) {
  const question = await questionRepo.findQuestionById(questionId);
  if (!question || Number(question.question_set_id) !== Number(questionSetId)) {
    throw notFound('QUESTION_NOT_FOUND', 'Question not found');
  }

  const questionSet = await questionSetRepo.findQuestionSetById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found');
  }

  if (await questionSetRepo.isQuestionSetUsedByGame(questionSetId)) {
    throw conflict('QUESTION_SET_FROZEN', 'This question set is already used by a game and cannot be changed.');
  }

  return questionRepo.deleteQuestion(questionId, questionSetId);
}

module.exports = {
  listQuestions,
  createQuestionWithChoices,
  updateQuestion,
  deleteQuestion,
};
