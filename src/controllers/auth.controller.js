const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');

function toJson(user) {
  return {
    user_id: user.user_id,
    school_id: user.school_id,
    email: user.email,
    role: user.role,
  };
}

async function register(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const result = await authService.register(data);
  res.status(201).json({ user: toJson(result.user) });
}

async function login(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const result = await authService.login(data);
  res.status(200).json({
    token: result.token,
    token_type: result.token_type,
    expires_in: result.expires_in,
    user: toJson(result.user),
  });
}

async function me(req, res) {
  const result = await authService.me(req.user.user_id);
  res.status(200).json({ user: result.user });
}

module.exports = { register, login, me };
