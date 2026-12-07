// HTTP tests for questions and choices using supertest.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('Questions API', () => {
  let hostToken;
  let setId;
  let questionId;

  afterAll(async () => {
    await sequelize.close();
  });

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: 'HOST001', password: 'demo123' });
    hostToken = res.body.token;

    // Create a question set
    const setRes = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ title: 'Q Test Set', description: 'Test', subject: 'Lit', grade_level: 'College' });
    setId = setRes.body.question_set_id;
  });

  describe('POST /question-sets/:setId/questions', () => {
    it('creates a question with choices', async () => {
      const res = await request(app)
        .post(`/api/v1/question-sets/${setId}/questions`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          text: 'Test question?',
          type: 'multiple_choice',
          time_limit_sec: 20,
          choices: [
            { text: 'Choice A', is_correct: true },
            { text: 'Choice B', is_correct: false },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.question_id).toBeDefined();
      expect(res.body.choices).toHaveLength(2);
      questionId = res.body.question_id;
    });

    it('rejects two correct choices with 400', async () => {
      const res = await request(app)
        .post(`/api/v1/question-sets/${setId}/questions`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          text: 'Bad question?',
          type: 'multiple_choice',
          time_limit_sec: 20,
          choices: [
            { text: 'A', is_correct: true },
            { text: 'B', is_correct: true },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('QUESTION_NEEDS_ONE_CORRECT');
    });
  });

  describe('GET /question-sets/:setId/questions', () => {
    it('lists questions with paging envelope', async () => {
      const res = await request(app)
        .get(`/api/v1/question-sets/${setId}/questions`)
        .set('Authorization', `Bearer ${hostToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.meta).toBeDefined();
    });
  });

  describe('GET /question-sets/:setId/questions/:questionId/choices', () => {
    it('lists choices for a question', async () => {
      const res = await request(app)
        .get(`/api/v1/question-sets/${setId}/questions/${questionId}/choices`)
        .set('Authorization', `Bearer ${hostToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toBeInstanceOf(Array);
      expect(res.body.length).toBeGreaterThan(0);
    });
  });

  describe('PATCH /question-sets/:setId/questions/:questionId', () => {
    it('updates a question', async () => {
      const res = await request(app)
        .patch(`/api/v1/question-sets/${setId}/questions/${questionId}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ text: 'Updated question?' });

      expect(res.status).toBe(200);
      expect(res.body.text).toBe('Updated question?');
    });
  });

  describe('PATCH /question-sets/:setId/questions/:questionId/choices/:choiceId', () => {
    it('updates a choice', async () => {
      // Get choices to find one to update
      const choicesRes = await request(app)
        .get(`/api/v1/question-sets/${setId}/questions/${questionId}/choices`)
        .set('Authorization', `Bearer ${hostToken}`);
      const choiceId = choicesRes.body[0].choice_id;

      const res = await request(app)
        .patch(`/api/v1/question-sets/${setId}/questions/${questionId}/choices/${choiceId}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ text: 'Updated choice' });

      expect(res.status).toBe(200);
      expect(res.body.text).toBe('Updated choice');
    });
  });
});
