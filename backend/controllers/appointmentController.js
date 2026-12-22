const { z } = require('zod');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { asyncHandler } = require('../utils/errors');
const { doctorView } = require('../utils/serializers');

const createSchema = z.object({
  doctorId: z.string().regex(/^[a-f\d]{24}$/i),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i),
});

exports.createSchema = createSchema;
exports.createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, time } = req.body;
  const chosenDate = new Date(`${date}T00:00:00Z`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (
    Number.isNaN(chosenDate.getTime())
    || chosenDate.toISOString().slice(0, 10) !== date
    || chosenDate < today
  ) {
    return res.status(400).json({ message: 'Choose a date today or later.' });
  }
  const doctor = await Doctor.findOne({ _id: doctorId, isAvailable: true });
  if (!doctor) return res.status(404).json({ message: 'This doctor is not currently available.' });
  const day = chosenDate.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  if (!doctor.availability.includes(day)) {
    return res.status(400).json({ message: `This doctor is not available on ${day}.` });
  }
  const offeredTimes = ['09:00 AM', '10:00 AM', '11:30 AM', '01:00 PM', '02:30 PM', '04:00 PM'];
  const normalizedTime = time.toUpperCase().replace(/\s/g, '');
  if (!offeredTimes.some((slot) => slot.replace(/\s/g, '') === normalizedTime)) {
    return res.status(400).json({ message: 'Choose one of the available appointment times.' });
  }

  const slotLock = `${doctor._id}:${date}:${normalizedTime}`;
  try {
    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctor._id,
      date,
      time: offeredTimes.find((slot) => slot.replace(/\s/g, '') === normalizedTime),
      amount: doctor.fee,
      slotLock,
    });
    await appointment.populate([
      { path: 'doctor', populate: { path: 'user', select: 'name email' } },
      { path: 'patient', select: 'name email' },
    ]);
    return res.status(201).json({ appointment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'That appointment slot has just been booked. Please choose another time.' });
    }
    throw error;
  }
});

exports.listAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'patient') filter.patient = req.user._id;
  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) return res.json({ appointments: [] });
    filter.doctor = doctor._id;
  }
  const appointments = await Appointment.find(filter)
    .populate('patient', 'name email phone')
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
    .sort({ date: -1, createdAt: -1 });
  return res.json({ appointments: appointments.map((item) => ({
    ...item.toObject(),
    doctor: item.doctor ? doctorView(item.doctor) : null,
  })) });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Choose a valid appointment status.' });
  }
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
  const allowedTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };
  if (!allowedTransitions[appointment.status].includes(status)) {
    return res.status(400).json({ message: `An appointment cannot move from ${appointment.status} to ${status}.` });
  }
  if (req.user.role === 'patient') {
    if (appointment.patient.toString() !== req.user._id.toString() || status !== 'cancelled') {
      return res.status(403).json({ message: 'Patients can only cancel their own appointments.' });
    }
    if (appointment.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Please contact support to cancel a paid appointment.' });
    }
  } else if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor || appointment.doctor.toString() !== doctor._id.toString()) {
      return res.status(403).json({ message: 'You can only manage your own appointments.' });
    }
  }
  appointment.status = status;
  if (status === 'cancelled') appointment.slotLock = undefined;
  await appointment.save();
  return res.json({ appointment });
});

exports.adminStats = asyncHandler(async (_req, res) => {
  const [patientCount, doctorCount, appointments, revenue] = await Promise.all([
    require('../models/User').countDocuments({ role: 'patient' }),
    Doctor.countDocuments(),
    Appointment.countDocuments(),
    Appointment.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  return res.json({
    stats: { patients: patientCount, doctors: doctorCount, appointments, revenue: revenue[0]?.total || 0 },
  });
});

exports.patientList = asyncHandler(async (_req, res) => {
  const patients = await require('../models/User').find({ role: 'patient' }).select('name email phone createdAt').sort({ createdAt: -1 });
  return res.json({ patients });
});

exports.doctorStats = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) return res.status(404).json({ message: 'Doctor profile not found.' });
  const [total, upcoming, completed, earnings] = await Promise.all([
    Appointment.countDocuments({ doctor: doctor._id }),
    Appointment.countDocuments({ doctor: doctor._id, status: { $in: ['pending', 'confirmed'] } }),
    Appointment.countDocuments({ doctor: doctor._id, status: 'completed' }),
    Appointment.aggregate([
      { $match: { doctor: doctor._id, paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  return res.json({
    stats: { total, upcoming, completed, earnings: earnings[0]?.total || 0 },
  });
});
