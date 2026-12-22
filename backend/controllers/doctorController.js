const { z } = require('zod');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const { asyncHandler } = require('../utils/errors');
const { doctorView } = require('../utils/serializers');

const doctorSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).optional(),
  specialization: z.string().trim().min(2).max(80),
  qualification: z.string().trim().min(2).max(120),
  experience: z.coerce.number().int().min(0).max(70),
  fee: z.coerce.number().min(0).max(1000000),
  about: z.string().trim().min(10).max(1200),
  image: z.string().trim().max(500).optional().default(''),
  availability: z.array(z.string().trim().min(3)).min(1).max(7),
  isAvailable: z.boolean().optional(),
});

exports.validationSchema = doctorSchema;
exports.updateSchema = doctorSchema.omit({ email: true, password: true });
exports.profileSchema = doctorSchema.omit({ email: true, password: true });
exports.listDoctors = asyncHandler(async (req, res) => {
  const queryResult = z.object({
    specialization: z.string().trim().min(1).max(80).optional(),
    search: z.string().trim().max(80).optional(),
  }).strict().safeParse(req.query);
  if (!queryResult.success) {
    return res.status(400).json({ message: 'Search and specialty filters must be plain text up to 80 characters.' });
  }
  const { specialization, search } = queryResult.data;
  const query = { isAvailable: true };
  if (specialization) query.specialization = specialization;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingUsers = await User.find({ name: new RegExp(escaped, 'i') }).select('_id');
    query.$or = [
      { specialization: new RegExp(escaped, 'i') },
      { user: { $in: matchingUsers.map((user) => user._id) } },
    ];
  }
  const doctors = await Doctor.find(query).populate('user', 'name email phone').sort({ rating: -1 });
  return res.json({ doctors: doctors.map(doctorView) });
});

exports.getDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('user', 'name email phone');
  if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });
  return res.json({ doctor: doctorView(doctor) });
});

exports.createDoctor = asyncHandler(async (req, res) => {
  const data = doctorSchema.parse(req.body);
  if (await User.exists({ email: data.email.toLowerCase() })) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }
  const user = await User.create({
    name: data.name,
    email: data.email,
    password: data.password || 'ChangeMe123!',
    role: 'doctor',
  });
  const doctor = await Doctor.create({ ...data, user: user._id });
  await doctor.populate('user', 'name email phone');
  return res.status(201).json({ doctor: doctorView(doctor) });
});

exports.updateDoctor = asyncHandler(async (req, res) => {
  const data = exports.updateSchema.parse(req.body);
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });
  const user = await User.findById(doctor.user);
  user.name = data.name;
  await user.save();
  Object.assign(doctor, data);
  await doctor.save();
  await doctor.populate('user', 'name email phone');
  return res.json({ doctor: doctorView(doctor) });
});

exports.deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });
  await Promise.all([
    Doctor.deleteOne({ _id: doctor._id }),
    User.deleteOne({ _id: doctor.user }),
    Appointment.updateMany(
      { doctor: doctor._id, status: { $in: ['pending', 'confirmed'] } },
      { $set: { status: 'cancelled' }, $unset: { slotLock: 1 } },
    ),
  ]);
  return res.json({ message: 'Doctor profile removed.' });
});

exports.getDoctorForUser = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) return res.status(404).json({ message: 'Doctor profile not found.' });
  return res.json({ doctor });
});

exports.updateOwnProfile = asyncHandler(async (req, res) => {
  const data = exports.profileSchema.parse({
    ...req.body,
    email: req.user.email,
    password: undefined,
  });
  const doctor = await Doctor.findOneAndUpdate({ user: req.user._id }, data, {
    returnDocument: 'after',
    runValidators: true,
  }).populate('user', 'name email phone');
  if (!doctor) return res.status(404).json({ message: 'Doctor profile not found.' });
  req.user.name = data.name;
  await req.user.save();
  return res.json({ doctor: doctorView(doctor) });
});

exports.toggleAvailability = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) return res.status(404).json({ message: 'Doctor profile not found.' });
  doctor.isAvailable = Boolean(req.body.isAvailable);
  doctor.availability = req.body.availability;
  await doctor.save();
  return res.json({ doctor });
});
