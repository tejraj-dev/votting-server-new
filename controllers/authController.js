const jwt = require('jsonwebtoken');
const User = require('../models/User');

function register(req, res) {
  const { username, email, password } = req.body;

  if (User.findByEmail(email)) {
    return res.status(409).json({ error: 'Email already in use' });
  }
  if (User.findByUsername(username)) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  try {
    const user = User.create({ username, email, password });
    const token = generateToken(user.id);
    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user' });
  }
}

function login(req, res) {
  const { email, password } = req.body;

  const user = User.findByEmail(email);
  if (!user || !User.verifyPassword(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const { password: _, ...safeUser } = user;
  const token = generateToken(user.id);
  res.json({ user: safeUser, token });
}

function me(req, res) {
  res.json({ user: req.user });
}

function generateToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = { register, login, me };
