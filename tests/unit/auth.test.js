// Unit tests for auth service with mocked repository.
jest.mock('../../src/repositories/user.repository');
jest.mock('../../src/security/password');
jest.mock('../../src/security/token');

const { User } = require('../../src/models');
const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const authService = require('../../src/services/auth.service');

describe('auth service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login failures', () => {
    it('throws the same error for unknown school ID and wrong password', async () => {
      // Unknown school ID: no user found
      userRepository.findForLogin.mockResolvedValue(null);
      password.matches.mockResolvedValue(false);

      let unknownIdError = null;
      try {
        await authService.login({ school_id: '2099-9999', password: 'wrong-pass' });
      } catch (err) {
        unknownIdError = err;
      }

      // Wrong password: user found but password doesn't match
      const fakeUser = { user_id: 1, school_id: '2099-9901', password_hash: '$2b$10$dummy' };
      userRepository.findForLogin.mockResolvedValue(fakeUser);
      password.matches.mockResolvedValue(false);

      let wrongPwError = null;
      try {
        await authService.login({ school_id: '2099-9901', password: 'wrong-pass' });
      } catch (err) {
        wrongPwError = err;
      }

      expect(unknownIdError).toBeDefined();
      expect(wrongPwError).toBeDefined();
      expect(unknownIdError.code).toBe(wrongPwError.code);
      expect(unknownIdError.status).toBe(wrongPwError.status);
      expect(unknownIdError.message).toBe(wrongPwError.message);
    });

    it('throws INVALID_CREDENTIALS with status 401', async () => {
      userRepository.findForLogin.mockResolvedValue(null);
      password.matches.mockResolvedValue(false);

      let err = null;
      try {
        await authService.login({ school_id: '2099-9999', password: 'anything' });
      } catch (e) {
        err = e;
      }
      expect(err.code).toBe('INVALID_CREDENTIALS');
      expect(err.status).toBe(401);
    });
  });

  describe('register', () => {
    it('always creates PLAYER role even when body asks for ADMIN', async () => {
      userRepository.findBySchoolId.mockResolvedValue(null);
      jest.spyOn(User, 'findOne').mockResolvedValue(null); // email not taken
      userRepository.create.mockResolvedValue({
        user_id: 1,
        school_id: '2099-9901',
        email: 'test@test.com',
        role: 'PLAYER',
      });

      const result = await authService.register({
        school_id: '2099-9901',
        full_name: 'Test User',
        email: 'test@test.com',
        password: 'Test-Pass-2026',
        role: 'ADMIN', // client asks for ADMIN but should be ignored
      });

      expect(result.user.role).toBe('PLAYER');
    });
  });
});
