// Unit tests for question service with mocked repositories.
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/choice.repository');
jest.mock('../../src/repositories/questionSet.repository');

const questionRepo = require('../../src/repositories/question.repository');
const choiceRepo = require('../../src/repositories/choice.repository');
const questionSetRepo = require('../../src/repositories/questionSet.repository');
const questionService = require('../../src/services/question.service');
const choiceService = require('../../src/services/choice.service');

describe('question service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createQuestionWithChoices', () => {
    it('throws when two correct choices are given', async () => {
      questionSetRepo.findQuestionSetById.mockResolvedValue({
        question_set_id: 1,
        host_id: 1,
      });
      questionSetRepo.isQuestionSetUsedByGame.mockResolvedValue(false);
      questionRepo.nextPosition = jest.fn().mockResolvedValue(1);

      let err = null;
      try {
        await questionService.createQuestionWithChoices(1, 1, {
          text: 'Test question?',
          type: 'multiple_choice',
          time_limit_sec: 20,
          choices: [
            { text: 'Choice A', is_correct: true },
            { text: 'Choice B', is_correct: true },
          ],
        });
      } catch (e) {
        err = e;
      }

      expect(err.code).toBe('QUESTION_NEEDS_ONE_CORRECT');
      expect(err.status).toBe(400);
    });

    it('throws when no correct choice is given', async () => {
      questionSetRepo.findQuestionSetById.mockResolvedValue({
        question_set_id: 1,
        host_id: 1,
      });
      questionSetRepo.isQuestionSetUsedByGame.mockResolvedValue(false);
      questionRepo.nextPosition = jest.fn().mockResolvedValue(1);

      let err = null;
      try {
        await questionService.createQuestionWithChoices(1, 1, {
          text: 'Test question?',
          type: 'multiple_choice',
          time_limit_sec: 20,
          choices: [
            { text: 'Choice A', is_correct: false },
            { text: 'Choice B', is_correct: false },
          ],
        });
      } catch (e) {
        err = e;
      }

      expect(err.code).toBe('QUESTION_NEEDS_ONE_CORRECT');
      expect(err.status).toBe(400);
    });

    it('throws QUESTION_SET_FROZEN when set is used by a game', async () => {
      questionSetRepo.findQuestionSetById.mockResolvedValue({
        question_set_id: 1,
        host_id: 1,
      });
      questionSetRepo.isQuestionSetUsedByGame.mockResolvedValue(true);

      let err = null;
      try {
        await questionService.createQuestionWithChoices(1, 1, {
          text: 'Test question?',
          type: 'multiple_choice',
          time_limit_sec: 20,
          choices: [{ text: 'Choice A', is_correct: true }],
        });
      } catch (e) {
        err = e;
      }

      expect(err.code).toBe('QUESTION_SET_FROZEN');
      expect(err.status).toBe(409);
    });
  });
});

describe('choice service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('updateChoice', () => {
    it('throws QUESTION_SET_FROZEN when set is used by a game', async () => {
      questionRepo.findQuestionById.mockResolvedValue({
        question_id: 1,
        question_set_id: 1,
      });
      questionSetRepo.findQuestionSetById.mockResolvedValue({
        question_set_id: 1,
        host_id: 1,
      });
      questionSetRepo.isQuestionSetUsedByGame.mockResolvedValue(true);
      choiceRepo.findChoiceById.mockResolvedValue({
        choice_id: 1,
        question_id: 1,
        is_correct: false,
      });

      let err = null;
      try {
        await choiceService.updateChoice(1, 1, 1, 1, { text: 'New text' });
      } catch (e) {
        err = e;
      }

      expect(err.code).toBe('QUESTION_SET_FROZEN');
      expect(err.status).toBe(409);
    });
  });
});
