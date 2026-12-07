const sessionService = require('../services/session.service');
const sessionPlayerRepo = require('../repositories/sessionPlayer.repository');
const sessionRepo = require('../repositories/session.repository');
const hostRepo = require('../repositories/host.repository');
const { forbidden } = require('../errors/app-error');
const { matchedData } = require('express-validator');
const { answerRules } = require('../validators/auth.validator');
const { sessionStatusRules } = require('../validators/session.validator');
const { notFound, conflict } = require('../errors/app-error');
const { Question } = require('../models');

// Resolve the calling user's host record (sessions are owned by a host row linked
// to the user account). Throws 403 when the caller has no host record.
async function resolveHostId(userId) {
  const host = await hostRepo.findByUserId(userId);
  if (!host) {
    throw forbidden('A host account is required to do that.', 'HOST_REQUIRED');
  }
  return host.host_id;
}

// Resolve the calling user's player seat in a session. Throws 403 when the user
// has no seat in that session.
async function resolvePlayerSeat(sessionId, userId) {
  const seat = await sessionPlayerRepo.findPlayerBySessionAndUser(sessionId, userId);
  if (!seat) {
    throw forbidden('You are not seated in this game.', 'NOT_SEATED');
  }
  return seat;
}

async function createSession(req, res) {
  const hostId = await resolveHostId(req.user.user_id);
  const { questionSetId } = req.body;
  const session = await sessionService.createSession(hostId, { questionSetId });
  res.status(201).json({ session_code: session.join_code, status: session.status });
}

async function getSession(req, res) {
  const { code } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const session = await sessionService.getSessionByCode(code);
  if (session.host_id !== hostId) {
    return res.status(403).json({ error: { code: 'NOT_YOUR_SESSION', message: 'Not your session' } });
  }
  const players = session.players.map(p => ({
    session_player_id: p.session_player_id,
    user_id: p.user_id,
    nickname: p.nickname,
    hp: p.hp,
    score: p.score,
    is_eliminated: p.is_eliminated,
    is_winner: p.is_winner,
    joined_at: p.joined_at,
  }));
  const rounds = session.rounds.map(r => ({
    round_id: r.round_id,
    round_no: r.round_no,
    question_id: r.question_id,
    status: r.status,
    is_voided: r.is_voided,
    started_at: r.started_at,
    deadline_at: r.deadline_at,
    closed_at: r.closed_at,
  }));
  res.json({ ...session.toJSON(), players, rounds, question_started_at: session.question_started_at });
}

async function updateSession(req, res) {
  const { code } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const session = await sessionService.getSessionByCode(code);
  if (session.host_id !== hostId) {
    return res.status(403).json({ error: { code: 'NOT_YOUR_SESSION', message: 'Not your session' } });
  }
  const data = matchedData(req, { locations: ['body'] });

  if (data.status === 'ended') {
    const updated = await sessionService.endSession(session.session_id, hostId);
    return res.json(updated);
  }

  if (data.status === 'playing') {
    if (session.status !== 'waiting') {
      return res.status(409).json({ error: { code: 'SESSION_ALREADY_STARTED', message: 'Session already started or ended' } });
    }
    const started = await sessionService.startSession(session.session_id);
    return res.json({ session_code: started.join_code, status: started.status, current_position: started.current_position, question_started_at: started.question_started_at });
  }

  if (data.current_position !== undefined) {
    const advanced = await sessionService.advancePosition(session.session_id, req.user.user_id);
    return res.json({ session_code: advanced.join_code, status: advanced.status, current_position: advanced.current_position, question_started_at: advanced.question_started_at });
  }

  return res.status(400).json({ error: { code: 'VALIDATION_FAILED', message: 'status or current_position is required' } });
}

async function endSession(req, res) {
  const { code } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const session = await sessionService.getSessionByCode(code);
  if (session.host_id !== hostId) {
    return res.status(403).json({ error: { code: 'NOT_YOUR_SESSION', message: 'Not your session' } });
  }
  const { status } = req.body;
  if (status !== 'ended') {
    return res.status(400).json({ error: { code: 'VALIDATION_FAILED', message: 'status must be "ended"' } });
  }
  const updated = await sessionService.endSession(session.session_id, hostId);
  res.json(updated);
}

async function joinSession(req, res) {
  const { code } = req.params;
  const { nickname } = req.body;
  if (!nickname || nickname.trim().length < 2) {
    return res.status(400).json({ error: { code: 'VALIDATION_FAILED', message: 'nickname required (2-20 chars)' } });
  }
  const result = await sessionService.joinSession(code, nickname.trim(), req.user.user_id);
  res.status(201).json({ session_code: result.session.join_code, player_token: result.player.session_player_id });
}

async function startRound(req, res) {
  const { code } = req.params;
  const hostId = await resolveHostId(req.user.user_id);
  const session = await sessionService.getSessionByCode(code);
  if (session.host_id !== hostId) {
    return res.status(403).json({ error: { code: 'NOT_YOUR_SESSION', message: 'Not your session' } });
  }
  const round = await sessionService.startRound(session.session_id);
  const roundWithQuestion = await sessionRepo.findRoundWithQuestion(round.round_id);
  const question = roundWithQuestion.question;
  res.status(201).json({ round_id: roundWithQuestion.round_id, round_no: roundWithQuestion.round_no, question: { question_id: question.question_id, text: question.text, type: question.type, time_limit_sec: question.time_limit_sec, choices: question.choices.map(c => ({ choice_id: c.choice_id, text: c.text, position: c.position })) }, deadline_at: roundWithQuestion.deadline_at });
}

async function getCurrentQuestion(req, res) {
  const { code } = req.params;
  const session = await sessionService.getSessionByCode(code);
  if (!session) {
    return res.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found' } });
  }

  // Host or seated player can view
  let isHost = false;
  let isSeated = false;
  if (req.user) {
    try {
      const hId = await resolveHostId(req.user.user_id);
      if (session.host_id === hId) isHost = true;
    } catch {
      // Not a host
    }
    try {
      await resolvePlayerSeat(session.session_id, req.user.user_id);
      isSeated = true;
    } catch {
      // Not seated
    }
  }
  if (!isHost && !isSeated) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not part of this game.' } });
  }

  if (session.status !== 'playing') {
    return res.status(409).json({ error: { code: 'SESSION_NOT_RUNNING', message: 'The game is not running.' } });
  }

  const currentQuestionData = session.questionSet.questions.find(
    (q) => q.position === Number(session.current_position)
  );
  if (!currentQuestionData) {
    return res.status(404).json({ error: { code: 'NO_CURRENT_QUESTION', message: 'No current question.' } });
  }

  // Load the question with its choices
  const question = await Question.findByPk(currentQuestionData.question_id, {
    include: [{ association: 'choices' }],
  });

  // NEVER send is_correct to non-owners
  res.json({
    session_code: session.join_code,
    current_position: session.current_position,
    question: {
      question_id: question.question_id,
      text: question.text,
      type: question.type,
      time_limit_sec: question.time_limit_sec,
      position: question.position,
      choices: question.choices.map(c => ({
        choice_id: c.choice_id,
        text: c.text,
        position: c.position,
      })),
    },
    question_started_at: session.question_started_at,
  });
}

async function getCurrentRound(req, res) {
  const { code } = req.params;
  const session = await sessionService.getSessionByCode(code);
  if (!session) {
    return res.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found' } });
  }
  // Host view
  if (req.user) {
    try {
      const hostId = await resolveHostId(req.user.user_id);
      if (session.host_id === hostId) {
        const round = await sessionService.getCurrentRound(session.session_id);
        if (!round) {
          return res.status(404).json({ error: { code: 'NO_OPEN_ROUND', message: 'No current round' } });
        }
        const question = round.question;
        return res.json({
          round_id: round.round_id,
          round_no: round.round_no,
          status: round.status,
          is_voided: round.is_voided,
          started_at: round.started_at,
          deadline_at: round.deadline_at,
          question: {
            question_id: question.question_id,
            text: question.text,
            type: question.type,
            time_limit_sec: question.time_limit_sec,
            choices: question.choices.map(c => ({ choice_id: c.choice_id, text: c.text, position: c.position, is_correct: c.is_correct })),
          },
        });
      }
    } catch {
      // Not a host, fall through to player view below
    }
  }
  // Player view: find the player seat for this user
  const seat = await resolvePlayerSeat(session.session_id, req.user.user_id);
  const round = await sessionService.getCurrentRound(session.session_id);
  if (!round) {
    return res.status(404).json({ error: { code: 'NO_OPEN_ROUND', message: 'No current round' } });
  }
  const question = round.question;
  res.json({
    round_id: round.round_id,
    round_no: round.round_no,
    status: round.status,
    is_voided: round.is_voided,
    started_at: round.started_at,
    deadline_at: round.deadline_at,
    question: {
      question_id: question.question_id,
      text: question.text,
      type: question.type,
      time_limit_sec: question.time_limit_sec,
      choices: question.choices.map(c => ({ choice_id: c.choice_id, text: c.text, position: c.position })),
    },
  });
}

async function submitAnswer(req, res) {
  const { code } = req.params;
  const data = matchedData(req, { locations: ['body'] });
  const session = await sessionService.getSessionByCode(code);
  if (!session) {
    return res.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found' } });
  }
  const seat = await resolvePlayerSeat(session.session_id, req.user.user_id);
  try {
    const result = await sessionService.submitAnswer({
      sessionId: session.session_id,
      playerId: seat.session_player_id,
      questionId: data.question_id,
      choiceId: data.choice_id,
    });
    res.status(201).json({
      answer_id: result.answer.answer_id,
      is_correct: result.isCorrect,
      points: result.points,
      elapsed_ms: result.elapsedMs,
    });
  } catch (error) {
    // AppError from the service (e.g. NOT_NEXT_QUESTION, SESSION_ENDED)
    if (error.status && error.code) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message } });
    }
    // Database unique constraint violation → 409 ANSWER_ALREADY_RECORDED
    if (error.name === 'SequelizeUniqueConstraintError' || (error.parent && error.parent.code === '23505')) {
      const constraint = error.parent && error.parent.constraint ? error.parent.constraint : (error.fields ? Object.keys(error.fields)[0] : null);
      const mapped = {
        uq_one_answer: { status: 409, code: 'ANSWER_ALREADY_RECORDED', message: 'You have already answered this question.' },
      }[constraint] || { status: 409, code: 'CONSTRAINT_VIOLATION', message: 'The request conflicts with a database constraint.' };
      return res.status(mapped.status).json({ error: { code: mapped.code, message: mapped.message } });
    }
    throw error;
  }
}

async function getLeaderboard(req, res) {
  const { code } = req.params;
  const session = await sessionService.getSessionByCode(code);
  if (!session) {
    return res.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found' } });
  }
  const leaderboard = await sessionService.getLeaderboard(session.session_id);
  res.json(leaderboard.map(p => ({
    session_player_id: p.session_player_id,
    nickname: p.nickname,
    score: p.score,
    completed: p.completed,
    rank: p.rank,
  })));
}

module.exports = { createSession, getSession, updateSession, endSession, joinSession, startRound, getCurrentQuestion, getCurrentRound, submitAnswer, getLeaderboard };
