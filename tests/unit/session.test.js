// Unit tests for session service with mocked repositories.
jest.mock('../../src/repositories/session.repository');
jest.mock('../../src/repositories/sessionPlayer.repository');
jest.mock('../../src/repositories/round.repository');
jest.mock('../../src/models');

const sessionRepo = require('../../src/repositories/session.repository');
const sessionPlayerRepo = require('../../src/repositories/sessionPlayer.repository');
const roundRepo = require('../../src/repositories/round.repository');
const { Question, Choice, Answer, SessionPlayer, sequelize } = require('../../src/models');
const sessionService = require('../../src/services/session.service');

describe('session service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('submitAnswer', () => {
    const session = {
      session_id: 1,
      status: 'playing',
      current_position: 1,
      question_started_at: new Date(),
      questionSet: { questions: [{ question_id: 1, position: 1 }] },
    };

    it('refuses answer when caller is not seated', async () => {
      sessionRepo.findSessionById.mockResolvedValue(session);
      // SessionPlayer.findByPk returns undefined (automocked) → player not found → PLAYER_ELIMINATED
      SessionPlayer.findByPk.mockResolvedValue(null);

      let err = null;
      try {
        await sessionService.submitAnswer({
          sessionId: 1,
          playerId: 999,
          questionId: 1,
          choiceId: 1,
        });
      } catch (e) {
        err = e;
      }

      expect(err.code).toBe('PLAYER_ELIMINATED');
      expect(err.status).toBe(403);
    });

    it('throws NOT_NEXT_QUESTION when question_id does not match current position', async () => {
      const seatedPlayer = { session_player_id: 5, session_id: 1, is_eliminated: false };
      sessionRepo.findSessionById.mockResolvedValue(session);
      SessionPlayer.findByPk.mockResolvedValue(seatedPlayer);

      let err = null;
      try {
        await sessionService.submitAnswer({
          sessionId: 1,
          playerId: 5,
          questionId: 2, // not the current position (1)
          choiceId: 1,
        });
      } catch (e) {
        err = e;
      }

      expect(err.code).toBe('NOT_NEXT_QUESTION');
      expect(err.status).toBe(409);
    });
  });
});
