const express = require('express');
const { z } = require('zod');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler, validate } = require('../utils/errors');
const authController = require('../controllers/authController');
const doctorController = require('../controllers/doctorController');
const appointmentController = require('../controllers/appointmentController');
const paymentController = require('../controllers/paymentController');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

const router = express.Router();
const emailPassword = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(['patient', 'doctor', 'admin']).optional(),
});

router.post('/auth/register', validate(z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(30).optional(),
})), authController.register);
router.post('/auth/login', validate(emailPassword), authController.login);
router.get('/auth/me', authenticate, authController.me);
router.patch('/auth/profile', authenticate, authorize('patient'), validate(z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).optional(),
})), authController.updateProfile);

router.get('/doctors', doctorController.listDoctors);
router.get('/doctors/:id', doctorController.getDoctor);
router.post('/doctors', authenticate, authorize('admin'), validate(doctorController.validationSchema), doctorController.createDoctor);
router.put('/doctors/:id', authenticate, authorize('admin'), validate(doctorController.updateSchema), doctorController.updateDoctor);
router.delete('/doctors/:id', authenticate, authorize('admin'), doctorController.deleteDoctor);
router.get('/doctor/profile', authenticate, authorize('doctor'), doctorController.getDoctorForUser);
router.put('/doctor/profile', authenticate, authorize('doctor'), validate(doctorController.profileSchema), doctorController.updateOwnProfile);
router.put('/doctor/availability', authenticate, authorize('doctor'), validate(z.object({
  isAvailable: z.boolean(),
  availability: z.array(z.string().trim().min(3)).min(1).max(7),
})), doctorController.toggleAvailability);

router.post('/appointments', authenticate, authorize('patient'), validate(appointmentController.createSchema), appointmentController.createAppointment);
router.get('/appointments', authenticate, appointmentController.listAppointments);
router.patch('/appointments/:id/status', authenticate, authorize('patient', 'doctor', 'admin'), validate(z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled']),
})), appointmentController.updateStatus);
router.get('/admin/stats', authenticate, authorize('admin'), appointmentController.adminStats);
router.get('/admin/patients', authenticate, authorize('admin'), appointmentController.patientList);
router.get('/doctor/stats', authenticate, authorize('doctor'), appointmentController.doctorStats);
router.get('/admin/payments', authenticate, authorize('admin'), asyncHandler(async (_req, res) => {
  const appointments = await require('../models/Appointment').find({ paymentStatus: 'paid' })
    .populate('patient', 'name email')
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
    .sort({ updatedAt: -1 });
  res.json({ payments: appointments });
}));
router.get('/payments/config', paymentController.paymentConfig);
router.post('/payments/:id/order', authenticate, authorize('patient'), paymentController.createOrder);
router.post('/payments/verify', authenticate, authorize('patient'), validate(z.object({
  appointmentId: z.string().regex(/^[a-f\d]{24}$/i),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
})), paymentController.verifyPayment);

router.get('/admin/doctors', authenticate, authorize('admin'), asyncHandler(async (_req, res) => {
  const doctors = await Doctor.find().populate('user', 'name email phone').sort({ createdAt: -1 });
  res.json({ doctors: doctors.map(require('../utils/serializers').doctorView) });
}));
router.get('/admin/users', authenticate, authorize('admin'), asyncHandler(async (_req, res) => {
  const users = await User.find().select('name email role phone createdAt').sort({ createdAt: -1 });
  res.json({ users });
}));

module.exports = router;
