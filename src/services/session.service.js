const sessionRepo = require('../repositories/session.repository');
const sessionPlayerRepo = require('../repositories/sessionPlayer.repository');
const roundRepo = require('../repositories/round.repository');
const answerRepo = require('../repositories/answer.repository');
const questionSetRepo = require('../repositories/questionSet.repository');
const { sequelize, Question, Choice, Answer, SessionPlayer, Round } = require('../models');
const { conflict, badRequest, notFound, forbidden, AppError } = require('../errors/app-error');

// Pure scoring function: no models, no req/res.
//   points = round(base * (1 - elapsed / (2 * limit)))
//   wrong or late (> 2 * limit) gives 0.
//   elapsed in milliseconds, limit in seconds.
function pointsFor(question, isCorrect, elapsedMs) {
  if (!isCorrect) return 0;
  const limitMs = Number(question.time_limit_sec) * 1000;
  if (elapsedMs > limitMs * 2) return 0;
  const points = Math.round(
    Number(question.base_points) * (1 - elapsedMs / (2 * limitMs))
  );
  return Math.max(0, points);
}

async function createSession(hostId, { questionSetId }) {
  if (!questionSetId) {
    throw badRequest('VALIDATION_FAILED', 'question_set_id is required');
  }
  const session = await sessionRepo.createSession({ questionSetId: Number(questionSetId), hostId });
  if (!session) {
    throw badRequest('VALIDATION_FAILED', 'Invalid question set or no questions available');
  }
  return session;
}

async function getSessionByCode(code) {
  const session = await sessionRepo.findSessionByCode(code);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  return session;
}

async function startSession(sessionId) {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.status !== 'waiting') {
    throw conflict('SESSION_ALREADY_STARTED', 'Session already started or ended');
  }
  if (!session.questionSet || !session.questionSet.questions || session.questionSet.questions.length === 0) {
    throw conflict('NO_QUESTIONS_LEFT', 'No questions in question set');
  }
  // Setting status to playing sets current_position = 1 and question_started_at = now.
  session.status = 'playing';
  session.current_position = 1;
  session.question_started_at = new Date();
  session.started_at = new Date();

  // Create round 1 for the first question.
  const firstQuestion = session.questionSet.questions[0];
  await roundRepo.createRound({
    sessionId: session.session_id,
    questionId: firstQuestion.question_id,
    roundNo: 1,
  });

  return sessionRepo.startSession(session);
}

async function endSession(sessionId, hostId) {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.host_id !== hostId) {
    throw conflict('NOT_YOUR_SESSION', 'Not your session');
  }
  if (session.status === 'ended') {
    throw conflict('SESSION_ENDED', 'Session already ended');
  }
  return sessionRepo.endSession(session, 'host_ended');
}

async function joinSession(code, nickname, userId) {
  const session = await sessionRepo.findSessionByCodeWithPlayers(code);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.status !== 'waiting' && session.status !== 'playing') {
    throw conflict('SESSION_ENDED', 'Session not joinable');
  }
  if (session.players.length >= 30) {
    throw conflict('SESSION_FULL', 'Session full');
  }
  const result = await sessionPlayerRepo.joinSession(session.session_id, nickname, userId);
  if (result.error) {
    if (result.error === 'NICKNAME_TAKEN') {
      throw conflict('NICKNAME_TAKEN', 'Nickname is already taken');
    }
    throw badRequest('VALIDATION_FAILED', result.error);
  }
  return { session, player: result.player };
}

/**
 * Advance the session to the next question position.
 * Only current_position + 1 is allowed. After the last question → NO_MORE_QUESTIONS.
 * Sets question_started_at = now for the new question.
 */
async function advancePosition(sessionId, actorUserId) {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.status !== 'playing') {
    throw conflict('SESSION_NOT_RUNNING', 'Session is not running');
  }
  const total = session.questionSet.questions.length;
  const next = Number(session.current_position) + 1;
  if (next > total) {
    throw conflict('NO_MORE_QUESTIONS', 'No more questions');
  }
  session.current_position = next;
  session.question_started_at = new Date();

  // Close the previous round before starting the next one.
  const closedCount = await roundRepo.closeOpenRound(session.session_id);

  // Create a round for the new question.
  const nextQuestion = session.questionSet.questions[next - 1];
  await roundRepo.createRound({
    sessionId: session.session_id,
    questionId: nextQuestion.question_id,
    roundNo: next,
  });

  return sessionRepo.updateSessionPosition(session);
}

async function getCurrentRound(sessionId) {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  return sessionRepo.getCurrentRound(session);
}

async function startRound(sessionId) {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.status === 'waiting') {
    // Start the game: position 1, question_started_at = now, create round 1.
    await startSession(sessionId);
    // Return the round that was just created.
    const round = await roundRepo.findOpenRound(sessionId);
    return round;
  }
  if (session.status !== 'playing') {
    throw conflict('SESSION_ENDED', 'Session not in playing state');
  }

  const openRound = await roundRepo.findOpenRound(session.session_id);
  if (openRound) {
    throw conflict('ROUND_IN_PROGRESS', 'Round already in progress');
  }

  const position = Number(session.current_position);
  const question = session.questionSet.questions.find((q) => q.position === position);
  if (!question) {
    throw conflict('NO_QUESTIONS_LEFT', 'No more questions');
  }

  session.question_started_at = new Date();
  await session.save();

  const round = await roundRepo.createRound({
    sessionId: session.session_id,
    questionId: question.question_id,
    roundNo: position,
  });

  round.deadline_at = new Date(Date.now() + question.time_limit_sec * 1000);
  await round.save();

  return round;
}

/**
 * Submit an answer with server-timed scoring.
 * Checks: game RUNNING → caller seated → question_id is current → choice belongs to question.
 * Inserts answer + increments player score in ONE transaction.
 * Unique violation (uq_one_answer) → 409 ANSWER_ALREADY_RECORDED.
 */
async function submitAnswer({ sessionId, playerId, questionId, choiceId }) {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found');
  }
  if (session.status !== 'playing') {
    throw conflict('SESSION_ENDED', 'Session not active');
  }

  const player = await SessionPlayer.findByPk(playerId);
  if (!player || player.session_id !== sessionId) {
    throw new AppError(403, 'PLAYER_ELIMINATED', 'Player not in session');
  }
  if (player.is_eliminated) {
    throw conflict('PLAYER_ELIMINATED', 'Player eliminated');
  }

  // question_id must match the current_position
  if (Number(questionId) !== Number(session.current_position)) {
    throw conflict('NOT_NEXT_QUESTION', 'Not the next question');
  }

  const question = await Question.findByPk(questionId);
  if (!question) {
    throw badRequest('VALIDATION_FAILED', 'Invalid question');
  }

  const choice = await Choice.findByPk(choiceId);
  if (!choice || Number(choice.question_id) !== Number(questionId)) {
    throw badRequest('VALIDATION_FAILED', 'Invalid choice');
  }

  const isCorrect = choice.is_correct === true;

  // Server-timed elapsed: now - question_started_at
  const startedAt = session.question_started_at ? new Date(session.question_started_at).getTime() : Date.now();
  const elapsedMs = Date.now() - startedAt;
  const points = pointsFor(question, isCorrect, elapsedMs);

  // Find the open round for this question
  const openRound = await Round.findOne({
    where: { session_id: session.session_id, status: 'open' },
    include: [{ association: 'question', where: { question_id: questionId } }],
  });
  if (!openRound) {
    throw conflict('NO_OPEN_ROUND', 'No open round');
  }

  // Insert answer + increment score in ONE transaction
  let result;
  try {
    result = await sequelize.transaction(async (t) => {
      const answer = await Answer.create({
        round_id: openRound.round_id,
        session_player_id: playerId,
        question_id: questionId,
        choice_id: choice.choice_id,
        is_correct: isCorrect,
        score_earned: points,
        answered_at: new Date(),
      }, { transaction: t });

      // Increment the player's score
      await player.increment('score', { by: points, transaction: t });

      // Mark player as completed if they answered the last question
      if (Number(session.current_position) === session.questionSet.questions.length) {
        await player.update({ completed: true }, { transaction: t });
      }

      return { answer, isCorrect, points, elapsedMs };
    });
  } catch (error) {
    // Let unique constraint violations propagate → error handler maps uq_one_answer → 409
    throw error;
  }

  return result;
}

async function getLeaderboard(sessionId) {
  const players = await sessionPlayerRepo.getLeaderboard(sessionId);
  // Shared ranks: 1, 2, 2, 4 (competition ranking)
  const ranked = [];
  let prevScore = null;
  let prevRank = 0;
  let count = 0;
  for (const p of players) {
    count += 1;
    if (prevScore === null || Number(p.score) !== prevScore) {
      prevRank = count;
      prevScore = Number(p.score);
    }
    ranked.push({ ...p.toJSON ? p.toJSON() : p, rank: prevRank });
  }
  return ranked;
}

module.exports = {
  createSession,
  getSessionByCode,
  startSession,
  endSession,
  joinSession,
  advancePosition,
  startRound,
  getCurrentRound,
  submitAnswer,
  getLeaderboard,
  pointsFor, // exported for unit testing
};
