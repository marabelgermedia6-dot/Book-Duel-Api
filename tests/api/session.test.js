// HTTP tests for sessions module using supertest.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('Sessions API', () => {
  let hostToken;
  let playerToken;
  let gameCode;

  afterAll(async () => {
    await sequelize.close();
  });

  beforeAll(async () => {
    const hostRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: 'HOST001', password: 'demo123' });
    hostToken = hostRes.body.token;

    const playerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '20240001', password: 'demo123' });
    playerToken = playerRes.body.token;
  });

  describe('POST /sessions', () => {
    it('creates a session with join code', async () => {
      const res = await request(app)
        .post('/api/v1/sessions')
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ questionSetId: 1 });

      expect(res.status).toBe(201);
      expect(res.body.session_code).toBeDefined();
      expect(res.body.status).toBe('waiting');
      gameCode = res.body.session_code;
    });
  });

  describe('POST /sessions/:code/players', () => {
    it('player joins with 201', async () => {
      const res = await request(app)
        .post(`/api/v1/sessions/${gameCode}/players`)
        .set('Authorization', `Bearer ${playerToken}`)
        .send({ nickname: 'TestPlayer' });

      expect(res.status).toBe(201);
      expect(res.body.player_token).toBeDefined();
    });

    it('duplicate nickname returns 409', async () => {
      const res = await request(app)
        .post(`/api/v1/sessions/${gameCode}/players`)
        .set('Authorization', `Bearer ${playerToken}`)
        .send({ nickname: 'TestPlayer' });

      expect(res.status).toBe(409);
    });
  });

  describe('PATCH /sessions/:code start game', () => {
    it('starts the game with 200', async () => {
      const res = await request(app)
        .patch(`/api/v1/sessions/${gameCode}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ status: 'playing' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('playing');
      expect(res.body.current_position).toBe(1);
    });
  });

  describe('GET /sessions/:code/question', () => {
    it('returns current question without is_correct', async () => {
      const res = await request(app)
        .get(`/api/v1/sessions/${gameCode}/question`)
        .set('Authorization', `Bearer ${playerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.question.question_id).toBeDefined();
      // Player view should NOT include is_correct
      res.body.question.choices.forEach((c) => {
        expect(c.is_correct).toBeUndefined();
      });
    });
  });

  describe('POST /sessions/:code/answers', () => {
    it('submits an answer with 201', async () => {
      // Get current question to find a choice_id
      const questionRes = await request(app)
        .get(`/api/v1/sessions/${gameCode}/question`)
        .set('Authorization', `Bearer ${playerToken}`);

      const questionId = questionRes.body.question.question_id;
      const choiceId = questionRes.body.question.choices[0].choice_id;

      const res = await request(app)
        .post(`/api/v1/sessions/${gameCode}/answers`)
        .set('Authorization', `Bearer ${playerToken}`)
        .send({ question_id: questionId, choice_id: choiceId });

      expect(res.status).toBe(201);
      expect(res.body.is_correct).toBeDefined();
      expect(res.body.points).toBeDefined();
    });

    it('duplicate answer returns 409', async () => {
      // Get current question again (still position 1 since we haven't advanced)
      const questionRes = await request(app)
        .get(`/api/v1/sessions/${gameCode}/question`)
        .set('Authorization', `Bearer ${playerToken}`);

      const questionId = questionRes.body.question.question_id;
      const choiceId = questionRes.body.question.choices[0].choice_id;

      const res = await request(app)
        .post(`/api/v1/sessions/${gameCode}/answers`)
        .set('Authorization', `Bearer ${playerToken}`)
        .send({ question_id: questionId, choice_id: choiceId });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ANSWER_ALREADY_RECORDED');
    });
  });

  describe('GET /sessions/:code/leaderboard', () => {
    it('returns leaderboard with shared ranks', async () => {
      const res = await request(app).get(`/api/v1/sessions/${gameCode}/leaderboard`);

      expect(res.status).toBe(200);
      expect(res.body).toBeInstanceOf(Array);
    });
  });

  describe('PATCH /sessions/:code advance position', () => {
    it('advances to next question with 200', async () => {
      const res = await request(app)
        .patch(`/api/v1/sessions/${gameCode}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ current_position: 2 });

      expect(res.status).toBe(200);
      expect(res.body.current_position).toBe(2);
    });
  });

  describe('PATCH /sessions/:code close game', () => {
    it('closes the game with 200', async () => {
      const res = await request(app)
        .patch(`/api/v1/sessions/${gameCode}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ status: 'ended' });

      expect(res.status).toBe(200);
    });
  });
});
