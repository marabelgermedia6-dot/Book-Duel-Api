const password = require('../security/password');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { unauthorized, conflict } = require('../errors/app-error');

// Always create accounts as PLAYER, no matter what the client sends.
const DEFAULT_ROLE = 'PLAYER';

async function register({ school_id, full_name, email, password: plainPassword }) {
  const existing = await userRepository.findBySchoolId(school_id);
  if (existing) {
    throw conflict('SCHOOL_ID_TAKEN', 'An account with this school ID already exists.');
  }
  const { User } = require('../models');
  const emailTaken = await User.findOne({ where: { email } });
  if (emailTaken) {
    throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
  }

  const passwordHash = await password.hash(plainPassword);
  const user = await userRepository.create({
    school_id,
    full_name,
    email,
    role: DEFAULT_ROLE,
    password_hash: passwordHash,
  });
  return { user };
}

async function login({ school_id, password: plainPassword }) {
  // findForLogin reads the hash with scope('withPassword'). Use a dummy hash when the
  // account does not exist, so a missing account and a wrong password take the same time.
  const user = await userRepository.findForLogin(school_id);
  const ok = await password.matches(plainPassword, user ? user.password_hash : null);
  if (!ok) {
    throw unauthorized('Invalid school ID or password.', 'INVALID_CREDENTIALS');
  }
  const accessToken = token.issue(user);
  return {
    token: accessToken,
    token_type: 'Bearer',
    expires_in: 3600,
    user: { user_id: user.user_id, school_id: user.school_id, email: user.email, role: user.role },
  };
}

async function me(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw unauthorized('This account no longer exists.', 'INVALID_TOKEN');
  }
  return { user: { user_id: user.user_id, school_id: user.school_id, email: user.email, role: user.role } };
}

module.exports = { register, login, me };
