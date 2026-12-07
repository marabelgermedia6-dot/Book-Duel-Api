// HTTP tests for admin user management using supertest.
const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('Admin API', () => {
  let adminToken;

  afterAll(async () => {
    await sequelize.close();
  });

  beforeAll(async () => {
    // Login as admin (HOST001 is promoted to ADMIN by demo-passwords seeder)
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: 'HOST001', password: 'demo123' });
    adminToken = res.body.token;
  });

  describe('GET /users', () => {
    it('admin can list all users with 200', async () => {
      const res = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.users).toBeInstanceOf(Array);
      expect(res.body.users.length).toBeGreaterThan(0);
    });

    it('player cannot list users with 403', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ school_id: '20240001', password: 'demo123' });
      const playerToken = res.body.token;

      const res2 = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${playerToken}`);

      expect(res2.status).toBe(403);
    });
  });

  describe('PATCH /users/:id', () => {
    let adminUserId;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ school_id: 'HOST001', password: 'demo123' });
      adminToken = res.body.token;
      adminUserId = res.body.user.user_id;
    });

    it('admin can change role with 200', async () => {
      // First register a new user to change
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          school_id: `2099-${Date.now()}`,
          full_name: 'Change Target',
          email: `change-${Date.now()}@example.com`,
          password: 'Change-Pass-2026',
        });
      const userId = regRes.body.user.user_id;

      const res = await request(app)
        .patch(`/api/v1/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'HOST' });

      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('HOST');
    });

    it('admin cannot change own role with 409', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${adminUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'PLAYER' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
    });
  });
});
