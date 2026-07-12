const User = require('../models/User');

// @route GET /api/users/:id
const getUserProfile = async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
};

// @route PUT /api/users/me
const updateMyProfile = async (req, res) => {
  const allowedFields = [
    'name', 'bio', 'avatarUrl',
    'investmentHistory', 'investmentPreferences',
    'startupHistory', 'currentStartup'
  ];

  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true
  }).select('-password');

  res.json(user);
};

// @route GET /api/users?role=investor
const listUsers = async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  const users = await User.find(filter).select('-password');
  res.json(users);
};

module.exports = { getUserProfile, updateMyProfile, listUsers };
