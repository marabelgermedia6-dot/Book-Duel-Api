// HTTP tests for question-sets module using supertest.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('Question Sets API', () => {
  let hostToken;
  let setId;

  afterAll(async () => {
    await sequelize.close();
  });

  beforeAll(async () => {
    // Login as host
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: 'HOST001', password: 'demo123' });
    hostToken = res.body.token;
  });

  describe('GET /question-sets', () => {
    it('lists question sets with paging envelope', async () => {
      const res = await request(app)
        .get('/api/v1/question-sets?page=1&limit=10')
        .set('Authorization', `Bearer ${hostToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(10);
    });

    it('rejects bad sort with 400', async () => {
      const res = await request(app)
        .get('/api/v1/question-sets?sort=password_hash')
        .set('Authorization', `Bearer ${hostToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_FAILED');
    });

    it('rejects player access with 403', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ school_id: '20240001', password: 'demo123' });
      const playerToken = res.body.token;

      const res2 = await request(app)
        .get('/api/v1/question-sets')
        .set('Authorization', `Bearer ${playerToken}`);

      expect(res2.status).toBe(403);
    });
  });

  describe('POST /question-sets', () => {
    it('creates a question set with 201', async () => {
      const res = await request(app)
        .post('/api/v1/question-sets')
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          title: 'Test Question Set',
          description: 'A test set',
          subject: 'Literature',
          grade_level: 'College',
        });

      expect(res.status).toBe(201);
      expect(res.body.question_set_id).toBeDefined();
      setId = res.body.question_set_id;
    });
  });

  describe('GET /question-sets/:id', () => {
    it('reads one question set with 200', async () => {
      const res = await request(app)
        .get(`/api/v1/question-sets/${setId}`)
        .set('Authorization', `Bearer ${hostToken}`);

      expect(res.status).toBe(200);
      expect(res.body.question_set_id).toBe(setId);
    });
  });

  describe('PATCH /question-sets/:id', () => {
    it('updates a question set with 200', async () => {
      const res = await request(app)
        .patch(`/api/v1/question-sets/${setId}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ title: 'Updated Title' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated Title');
    });
  });

  describe('DELETE /question-sets/:id', () => {
    it('deletes a question set with 204', async () => {
      const res = await request(app)
        .delete(`/api/v1/question-sets/${setId}`)
        .set('Authorization', `Bearer ${hostToken}`);

      expect(res.status).toBe(204);
    });
  });
});
