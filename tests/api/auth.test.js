// HTTP tests for auth module using supertest.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('Auth API', () => {
  const baseUrl = '/api/v1';

  afterAll(async () => {
    await sequelize.close();
  });

  describe('POST /auth/register', () => {
    it('registers a new user as PLAYER with status 201', async () => {
      const res = await request(app)
        .post(`${baseUrl}/auth/register`)
        .send({
          school_id: `2099-${Date.now()}`,
          full_name: 'Test User',
          email: `test-${Date.now()}@example.com`,
          password: 'Test-Pass-2026',
          role: 'ADMIN',
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('PLAYER');
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('returns 409 for duplicate school ID', async () => {
      const schoolId = `2099-${Date.now()}`;
      const email = `test-${Date.now()}@example.com`;

      await request(app)
        .post(`${baseUrl}/auth/register`)
        .send({ school_id: schoolId, full_name: 'User 1', email, password: 'Test-Pass-2026' });

      const res = await request(app)
        .post(`${baseUrl}/auth/register`)
        .send({ school_id: schoolId, full_name: 'User 2', email: 'other@example.com', password: 'Test-Pass-2026' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
    });

    it('returns 400 for weak password', async () => {
      const res = await request(app)
        .post(`${baseUrl}/auth/register`)
        .send({
          school_id: `2099-${Date.now()}`,
          full_name: 'Weak User',
          email: `weak-${Date.now()}@example.com`,
          password: 'abc',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_FAILED');
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      // Ensure a test account exists with the demo password
      await request(app).post(`${baseUrl}/auth/register`).send({
        school_id: `2099-${Date.now() - 1000}`,
        full_name: 'Login User',
        email: `login-${Date.now()}@example.com`,
        password: 'Test-Pass-2026',
      });
    });

    it('returns 200 with token for correct credentials', async () => {
      // Use the demo password which is set on all seeded accounts
      const res = await request(app)
        .post(`${baseUrl}/auth/login`)
        .send({ school_id: 'HOST001', password: 'demo123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.token.split('.').length).toBe(3);
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app)
        .post(`${baseUrl}/auth/login`)
        .send({ school_id: 'HOST001', password: 'wrong-password' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('returns 401 for unknown school ID with same body as wrong password', async () => {
      const wrongRes = await request(app)
        .post(`${baseUrl}/auth/login`)
        .send({ school_id: 'HOST001', password: 'wrong-password' });

      const unknownRes = await request(app)
        .post(`${baseUrl}/auth/login`)
        .send({ school_id: '2099-99999', password: 'wrong-password' });

      expect(wrongRes.status).toBe(401);
      expect(unknownRes.status).toBe(401);
      expect(wrongRes.body.error.code).toBe(unknownRes.body.error.code);
      expect(wrongRes.body.error.message).toBe(unknownRes.body.error.message);
    });
  });

  describe('GET /auth/me', () => {
    let token;

    beforeEach(async () => {
      const loginRes = await request(app)
        .post(`${baseUrl}/auth/login`)
        .send({ school_id: 'HOST001', password: 'demo123' });
      token = loginRes.body.token;
    });

    it('returns 200 with account when token is valid', async () => {
      const res = await request(app)
        .get(`${baseUrl}/auth/me`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.school_id).toBe('HOST001');
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('returns 401 with no token', async () => {
      const res = await request(app).get(`${baseUrl}/auth/me`);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('AUTH_REQUIRED');
    });

    it('returns 401 with changed token', async () => {
      const res = await request(app)
        .get(`${baseUrl}/auth/me`)
        .set('Authorization', 'Bearer invalid-token-xxx');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_TOKEN');
    });

    it('returns 401 with X-Demo-User header only', async () => {
      const res = await request(app)
        .get(`${baseUrl}/auth/me`)
        .set('X-Demo-User', '2099-0001');
      expect(res.status).toBe(401);
    });
  });
});
