// HTTP tests for health module using supertest.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('Health API', () => {
  afterAll(async () => {
    await sequelize.close();
  });

  describe('GET /health', () => {
    it('answers 200 with database "up"', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.database).toBe('up');
      expect(res.body.status).toBe('ok');
    });
  });

  describe('GET /game-info', () => {
    it('answers 200 with build info', async () => {
      const res = await request(app).get('/api/v1/game-info');

      expect(res.status).toBe(200);
      expect(res.body.slug).toBe('book-duel');
      expect(res.body.developer).toBeDefined();
    });
  });

  describe('GET unknown route', () => {
    it('answers 404 in error format', async () => {
      const res = await request(app).get('/api/v1/no-such-route');

      expect(res.status).toBe(404);
      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBeDefined();
      expect(res.body.error.message).toBeDefined();
    });
  });
});
