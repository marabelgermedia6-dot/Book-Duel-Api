const choiceRepo = require('../repositories/choice.repository');
const questionRepo = require('../repositories/question.repository');
const questionSetRepo = require('../repositories/questionSet.repository');
const { conflict, badRequest, notFound } = require('../errors/app-error');

async function listChoices(questionSetId, questionId, actorUserId) {
  const question = await questionRepo.findQuestionById(questionId);
  if (!question || Number(question.question_set_id) !== Number(questionSetId)) {
    throw notFound('QUESTION_NOT_FOUND', 'Question not found');
  }
  return choiceRepo.findChoicesByQuestion(questionId);
}

async function updateChoice(questionSetId, questionId, choiceId, actorUserId, data) {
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

  const choice = await choiceRepo.findChoiceById(choiceId);
  if (!choice || Number(choice.question_id) !== Number(questionId)) {
    throw notFound('CHOICE_NOT_FOUND', 'Choice not found');
  }

  // If marking this choice correct, ensure exactly one correct choice remains
  if (data.is_correct === true) {
    const correctCount = await choiceRepo.countCorrectChoices(questionId);
    const currentlyCorrect = choice.is_correct === true;
    if (correctCount > 0 && !currentlyCorrect) {
      throw badRequest('QUESTION_NEEDS_ONE_CORRECT', 'A question must have exactly one correct choice.');
    }
  }

  return choiceRepo.updateChoice(choiceId, questionId, data);
}

async function deleteChoice(questionSetId, questionId, choiceId, actorUserId) {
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

  const choice = await choiceRepo.findChoiceById(choiceId);
  if (!choice || Number(choice.question_id) !== Number(questionId)) {
    throw notFound('CHOICE_NOT_FOUND', 'Choice not found');
  }

  return choiceRepo.deleteChoice(choiceId, questionId);
}

module.exports = {
  listChoices,
  updateChoice,
  deleteChoice,
};
