const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { asyncHandler } = require('../utils/errors');

function createToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function userView(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
  };
}

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '' } = req.body;
  if (await User.exists({ email: email.toLowerCase() })) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }
  const user = await User.create({ name, email, password, phone, role: 'patient' });
  return res.status(201).json({ token: createToken(user), user: userView(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password)) || (role && user.role !== role)) {
    return res.status(401).json({ message: 'Email, password, or account type is incorrect.' });
  }
  return res.json({ token: createToken(user), user: userView(user) });
});

exports.me = asyncHandler(async (req, res) => {
  const doctor = req.user.role === 'doctor' ? await Doctor.findOne({ user: req.user._id }) : null;
  return res.json({ user: userView(req.user), doctor });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  req.user.name = name;
  req.user.phone = phone || '';
  await req.user.save();
  return res.json({ user: userView(req.user) });
});
