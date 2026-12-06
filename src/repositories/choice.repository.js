const { Choice } = require('../models');

async function findChoicesByQuestion(questionId) {
  return Choice.findAll({
    where: { question_id: questionId },
    order: [['position', 'ASC']],
  });
}

async function findChoiceById(choiceId) {
  return Choice.findByPk(choiceId);
}

async function createChoice(data) {
  return Choice.create(data);
}

async function updateChoice(choiceId, questionId, data) {
  const choice = await Choice.findOne({
    where: { choice_id: choiceId, question_id: questionId },
  });
  if (!choice) return null;
  return choice.update(data);
}

async function deleteChoice(choiceId, questionId) {
  const choice = await Choice.findOne({
    where: { choice_id: choiceId, question_id: questionId },
  });
  if (!choice) return null;
  await choice.destroy();
  return true;
}

async function countCorrectChoices(questionId) {
  return Choice.count({ where: { question_id: questionId, is_correct: true } });
}

module.exports = {
  findChoicesByQuestion,
  findChoiceById,
  createChoice,
  updateChoice,
  deleteChoice,
  countCorrectChoices,
};
