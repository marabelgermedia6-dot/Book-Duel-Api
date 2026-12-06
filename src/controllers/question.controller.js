const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const choiceService = require('../services/choice.service');
const { envelope } = require('../utils/paginate');

function toJson(question) {
  return {
    question_id: question.question_id,
    text: question.text,
    type: question.type,
    time_limit_sec: question.time_limit_sec,
    position: question.position,
  };
}

async function listQuestions(req, res) {
  const { setId } = matchedData(req, { locations: ['params'] });
  const { page, limit, sort, order, q } = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionService.listQuestions(setId, req.user.user_id, { page, limit, sort, order, q });
  res.json(envelope(rows.map(toJson), count, { page: page || 1, limit: limit || 10 }));
}

async function createQuestionWithChoices(req, res) {
  const { setId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const result = await questionService.createQuestionWithChoices(setId, req.user.user_id, data);
  res.status(201).json({
    question_id: result.question_id,
    text: result.text,
    type: result.type,
    time_limit_sec: result.time_limit_sec,
    position: result.position,
    choices: result.choices.map(c => ({
      choice_id: c.choice_id,
      text: c.text,
      position: c.position,
      is_correct: c.is_correct,
    })),
  });
}

async function updateQuestion(req, res) {
  const { setId, questionId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const result = await questionService.updateQuestion(setId, questionId, req.user.user_id, data);
  if (!result) {
    return res.status(404).json({ error: { code: 'QUESTION_NOT_FOUND', message: 'Question not found' } });
  }
  res.json(toJson(result));
}

async function deleteQuestion(req, res) {
  const { setId, questionId } = matchedData(req, { locations: ['params'] });
  const ok = await questionService.deleteQuestion(setId, questionId, req.user.user_id);
  if (!ok) {
    return res.status(404).json({ error: { code: 'QUESTION_NOT_FOUND', message: 'Question not found' } });
  }
  res.status(204).end();
}

async function listChoices(req, res) {
  const { setId, questionId } = matchedData(req, { locations: ['params'] });
  const choices = await choiceService.listChoices(setId, questionId, req.user.user_id);
  res.json(choices.map(c => ({
    choice_id: c.choice_id,
    text: c.text,
    position: c.position,
    is_correct: c.is_correct,
  })));
}

async function updateChoice(req, res) {
  const { setId, questionId, choiceId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const result = await choiceService.updateChoice(setId, questionId, choiceId, req.user.user_id, data);
  if (!result) {
    return res.status(404).json({ error: { code: 'CHOICE_NOT_FOUND', message: 'Choice not found' } });
  }
  res.json({
    choice_id: result.choice_id,
    text: result.text,
    position: result.position,
    is_correct: result.is_correct,
  });
}

async function deleteChoice(req, res) {
  const { setId, questionId, choiceId } = matchedData(req, { locations: ['params'] });
  const ok = await choiceService.deleteChoice(setId, questionId, choiceId, req.user.user_id);
  if (!ok) {
    return res.status(404).json({ error: { code: 'CHOICE_NOT_FOUND', message: 'Choice not found' } });
  }
  res.status(204).end();
}

module.exports = {
  listQuestions,
  createQuestionWithChoices,
  updateQuestion,
  deleteQuestion,
  listChoices,
  updateChoice,
  deleteChoice,
};
