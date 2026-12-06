const { matchedData } = require('express-validator');
const userService = require('../services/user.service');

function toJson(user) {
  return {
    user_id: user.user_id,
    school_id: user.school_id,
    email: user.email,
    role: user.role,
  };
}

async function listUsers(req, res) {
  const users = await userService.listUsers();
  res.status(200).json({ users: users.map(toJson) });
}

async function changeRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const updated = await userService.changeRole(id, data.role, req.user.user_id);
  res.status(200).json({ user: toJson(updated) });
}

module.exports = { listUsers, changeRole };
