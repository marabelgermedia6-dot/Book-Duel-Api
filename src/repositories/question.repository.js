const { Question, Choice } = require('../models');
const { Op } = require('sequelize');

async function findQuestionsBySet(questionSetId, { page, limit, sort, order, q }) {
  const where = { question_set_id: questionSetId };
  if (q) {
    where.text = { [Op.iLike]: `%${q}%` };
  }
  const orderClause = sort ? [[sort, order || 'ASC']] : [['position', 'ASC']];
  const result = await Question.findAndCountAll({
    where,
    order: orderClause,
    limit,
    offset: page ? (page - 1) * limit : undefined,
  });
  return { rows: result.rows, count: result.count, page: page || 1, limit: limit || 10 };
}

async function findQuestionById(questionId) {
  return Question.findByPk(questionId);
}

async function createQuestion(data) {
  return Question.create(data);
}

async function updateQuestion(questionId, questionSetId, data) {
  const question = await Question.findOne({
    where: { question_id: questionId, question_set_id: questionSetId },
  });
  if (!question) return null;
  return question.update(data);
}

async function deleteQuestion(questionId, questionSetId) {
  const question = await Question.findOne({
    where: { question_id: questionId, question_set_id: questionSetId },
  });
  if (!question) return null;
  await question.destroy();
  return true;
}

module.exports = {
  findQuestionsBySet,
  findQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
