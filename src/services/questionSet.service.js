const repo = require('../repositories/questionSet.repository');
const { badRequest } = require('../errors/app-error');
const allowedSortColumns = ['title', 'subject', 'grade_level', 'created_at'];

async function createQuestionSet(hostId, { title, description, subject, grade_level }) {
  if (!title || title.trim().length < 3) {
    const err = new Error('Title must be at least 3 characters');
    err.status = 400;
    err.code = 'VALIDATION_FAILED';
    throw err;
  }
  return repo.createQuestionSet({ host_id: hostId, title: title.trim(), description: description?.trim(), subject: subject?.trim(), grade_level: grade_level?.trim() });
}

async function listQuestionSets(hostId, isAdmin, { page, limit, sort, order, q }) {
  // Validate sort column
  if (sort && !allowedSortColumns.includes(sort)) {
    throw badRequest('VALIDATION_FAILED', `sort must be one of: ${allowedSortColumns.join(', ')}`);
  }
  if (order && !['asc', 'desc'].includes(order)) {
    throw badRequest('VALIDATION_FAILED', 'order must be asc or desc');
  }

  if (isAdmin) {
    return repo.findAllQuestionSets({ page, limit, sort, order, q });
  }
  return repo.findQuestionSetsByHost(hostId, { page, limit, sort, order, q });
}

async function getQuestionSet(questionSetId, hostId, isAdmin, include) {
  const includeQuestions = include === 'questions';
  return repo.findQuestionSetById(questionSetId, includeQuestions);
}

async function updateQuestionSet(questionSetId, hostId, { title, description, subject, grade_level }) {
  if (title !== undefined && title.trim().length < 3) {
    const err = new Error('Title must be at least 3 characters');
    err.status = 400;
    err.code = 'VALIDATION_FAILED';
    throw err;
  }
  return repo.updateQuestionSet(questionSetId, hostId, { title: title?.trim(), description: description?.trim(), subject: subject?.trim(), grade_level: grade_level?.trim() });
}

async function deleteQuestionSet(questionSetId, hostId) {
  return repo.deleteQuestionSet(questionSetId, hostId);
}

module.exports = { createQuestionSet, listQuestionSets, getQuestionSet, updateQuestionSet, deleteQuestionSet };
