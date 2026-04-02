const User = require('../models/User');
const { canAccessUser, canModifyUser } = require('../middleware/authorize');

const getProfile = async (req, res) => {
  res.json({ user: req.user.toJSON() });
};

const updateUser = async (req, res) => {
  const { id } = req.params;
  const { name, role, status } = req.body;

  if (req.body.email) {
    return res.status(400).json({ error: 'Email cannot be updated' });
  }

  let user;

  if (id === 'me') {
    user = req.user;
  } else {
    user = await User.findById(id);
  }

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (!canModifyUser(req.user, user)) {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  if (name) {
    user.name = name;
  }

  if (role && req.user.role === 'admin') {
    user.role = role;
  }

  if (status && req.user.role === 'admin') {
    user.status = status;
  }

  await user.save();

  res.json({ user: user.toJSON() });
};

const getUserById = async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (!canAccessUser(req.user, user)) {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  res.json({ user: user.toJSON() });
};

const deleteUser = async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
  }

  await User.deleteOne({ _id: id });

  res.json({ message: 'User deleted successfully' });
};

module.exports = {
  getProfile,
  updateUser,
  getUserById,
  deleteUser,
};
