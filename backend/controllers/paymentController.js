const crypto = require('crypto');
const Razorpay = require('razorpay');
const Appointment = require('../models/Appointment');
const { asyncHandler } = require('../utils/errors');

function getGateway() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    const error = new Error('Online payments are not configured. Please contact the clinic.');
    error.status = 503;
    throw error;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

exports.createOrder = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findOne({ _id: req.params.id, patient: req.user._id });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
  if (appointment.status === 'cancelled') return res.status(400).json({ message: 'Cancelled appointments cannot be paid.' });
  if (appointment.paymentStatus === 'paid') return res.status(409).json({ message: 'This appointment has already been paid.' });
  const order = await getGateway().orders.create({
    amount: Math.round(appointment.amount * 100),
    currency: 'INR',
    receipt: `mc_${appointment._id.toString()}`,
    notes: { appointmentId: appointment._id.toString() },
  });
  appointment.razorpayOrderId = order.id;
  await appointment.save();
  return res.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const { appointmentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return res.status(503).json({ message: 'Online payments are not configured. Please contact the clinic.' });
  }
  const appointment = await Appointment.findOne({ _id: appointmentId, patient: req.user._id });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
  if (appointment.status === 'cancelled') {
    return res.status(400).json({ message: 'Cancelled appointments cannot be paid.' });
  }
  if (!appointment.razorpayOrderId || appointment.razorpayOrderId !== razorpay_order_id) {
    return res.status(400).json({ message: 'Payment order does not match this appointment.' });
  }
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');
  const received = Buffer.from(razorpay_signature || '', 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (received.length !== expectedBuffer.length || !crypto.timingSafeEqual(received, expectedBuffer)) {
    return res.status(400).json({ message: 'Payment signature could not be verified.' });
  }
  appointment.paymentStatus = 'paid';
  appointment.razorpayPaymentId = razorpay_payment_id;
  await appointment.save();
  return res.json({ message: 'Payment verified successfully.', appointment });
});

exports.paymentConfig = (_req, res) => {
  res.json({ enabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) });
};
