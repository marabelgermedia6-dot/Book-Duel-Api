const { QuestionSet, Question, Choice } = require('../models');
const { Op } = require('sequelize');

async function createQuestionSet(data) {
  return QuestionSet.create(data);
}

async function findQuestionSetsByHost(hostId, { page, limit, sort, order, q }) {
  const where = { host_id: hostId };
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { description: { [Op.iLike]: `%${q}%` } },
      { subject: { [Op.iLike]: `%${q}%` } },
    ];
  }
  const orderClause = sort ? [[sort, order || 'DESC']] : [['created_at', 'DESC']];
  const result = await QuestionSet.findAndCountAll({
    where,
    order: orderClause,
    limit,
    offset: page ? (page - 1) * limit : undefined,
  });
  return { rows: result.rows, count: result.count, page: page || 1, limit: limit || 10 };
}

async function findAllQuestionSets({ page, limit, sort, order, q }) {
  const where = {};
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { description: { [Op.iLike]: `%${q}%` } },
      { subject: { [Op.iLike]: `%${q}%` } },
    ];
  }
  const orderClause = sort ? [[sort, order || 'DESC']] : [['created_at', 'DESC']];
  const result = await QuestionSet.findAndCountAll({
    where,
    order: orderClause,
    limit,
    offset: page ? (page - 1) * limit : undefined,
  });
  return { rows: result.rows, count: result.count, page: page || 1, limit: limit || 10 };
}

async function findQuestionSetById(questionSetId, includeQuestions = false) {
  const include = [];
  if (includeQuestions) {
    include.push({
      association: 'questions',
      include: [{ association: 'choices' }],
    });
  }
  return QuestionSet.findByPk(questionSetId, { include });
}

async function updateQuestionSet(questionSetId, hostId, data) {
  const questionSet = await QuestionSet.findOne({
    where: { question_set_id: questionSetId, host_id: hostId },
  });
  if (!questionSet) return null;
  return questionSet.update(data);
}

async function deleteQuestionSet(questionSetId, hostId) {
  const questionSet = await QuestionSet.findOne({
    where: { question_set_id: questionSetId, host_id: hostId },
  });
  if (!questionSet) return null;
  await questionSet.destroy();
  return true;
}

async function isQuestionSetUsedByGame(questionSetId) {
  const { Session } = require('../models');
  const session = await Session.findOne({ where: { question_set_id: questionSetId } });
  return Boolean(session);
}

module.exports = {
  createQuestionSet,
  findQuestionSetsByHost,
  findAllQuestionSets,
  findQuestionSetById,
  updateQuestionSet,
  deleteQuestionSet,
  isQuestionSetUsedByGame,
};
