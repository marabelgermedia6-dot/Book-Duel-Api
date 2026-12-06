const userRepository = require('../repositories/user.repository');
const { conflict, notFound } = require('../errors/app-error');

async function listUsers() {
  return userRepository.findAll();
}

async function changeRole(targetUserId, newRole, actorUserId) {
  if (Number(targetUserId) === Number(actorUserId)) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'You cannot change your own role.');
  }
  const target = await userRepository.findById(targetUserId);
  if (!target) {
    const { notFound } = require('../errors/app-error');
    throw notFound('USER_NOT_FOUND', 'No account with that id exists.');
  }
  return userRepository.update(target, { role: newRole });
}

module.exports = { listUsers, changeRole };
