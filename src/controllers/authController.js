const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/index');

const generateToken = (userId) => {
  return jwt.sign({ userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'viewer',
  });

  const token = generateToken(user._id);

  res.status(201).json({
    user: user.toJSON(),
    token,
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'Account is inactive' });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = generateToken(user._id);

  res.json({
    user: user.toJSON(),
    token,
  });
};

module.exports = {
  register,
  login,
  generateToken,
};
