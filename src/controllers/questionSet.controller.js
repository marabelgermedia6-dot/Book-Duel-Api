const service = require('../services/questionSet.service');
const hostRepo = require('../repositories/host.repository');
const { envelope } = require('../utils/paginate');
const { forbidden } = require('../errors/app-error');

// Resolve the calling user's host record (question sets and sessions are owned
// by a host row linked to the user account). Throws 403 when the caller has no
// host record (for example a PLAYER trying to create a question set).
async function resolveHostId(userId) {
  const host = await hostRepo.findByUserId(userId);
  if (!host) {
    throw forbidden('A host account is required to do that.', 'HOST_REQUIRED');
  }
  return host.host_id;
}

async function createQuestionSet(req, res) {
  const hostId = await resolveHostId(req.user.user_id);
  const { title, description, subject, grade_level } = req.body;
  const result = await service.createQuestionSet(hostId, { title, description, subject, grade_level });
  res.status(201).json(result);
}

async function listQuestionSets(req, res) {
  const hostId = await resolveHostId(req.user.user_id);
  const isAdmin = req.user.role === 'ADMIN';
  const { page, limit, sort, order, q } = req.query;
  const result = await service.listQuestionSets(hostId, isAdmin, {
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : undefined,
    sort,
    order,
    q,
  });
  res.json(envelope(result.rows.map(r => r.toJSON()), result.count, {
    page: result.page || 1,
    limit: result.limit || 10,
  }));
}

async function getQuestionSet(req, res) {
  const { id } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const isAdmin = req.user.role === 'ADMIN';
  const result = await service.getQuestionSet(Number(id), hostId, isAdmin, req.query.include);
  if (!result) {
    return res.status(404).json({ error: { code: 'QUESTION_SET_NOT_FOUND', message: 'Question set not found' } });
  }
  const safeQuestions = (result.questions || []).map(q => ({
    question_id: q.question_id,
    text: q.text,
    type: q.type,
    time_limit_sec: q.time_limit_sec,
    position: q.position,
    choices: q.choices.map(c => ({ choice_id: c.choice_id, text: c.text, position: c.position })),
  }));
  res.json({ ...result.toJSON(), questions: safeQuestions });
}

async function updateQuestionSet(req, res) {
  const { id } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const { title, description, subject, grade_level } = req.body;
  const result = await service.updateQuestionSet(Number(id), hostId, { title: title?.trim(), description: description?.trim(), subject: subject?.trim(), grade_level: grade_level?.trim() });
  if (!result) {
    return res.status(404).json({ error: { code: 'QUESTION_SET_NOT_FOUND', message: 'Question set not found' } });
  }
  res.json(result);
}

async function deleteQuestionSet(req, res) {
  const { id } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const result = await service.deleteQuestionSet(Number(id), hostId);
  if (!result) {
    return res.status(404).json({ error: { code: 'QUESTION_SET_NOT_FOUND', message: 'Question set not found' } });
  }
  res.status(200).json({ message: 'Question set deleted' });
}

module.exports = { createQuestionSet, listQuestionSets, getQuestionSet, updateQuestionSet, deleteQuestionSet };
