const crypto = require('crypto');
const Appointment = require('../models/Appointment');
const { asyncHandler } = require('../utils/errors');

exports.processDemoPayment = asyncHandler(async (req, res) => {
  const { method, simulateFailure } = req.body;
  const appointment = await Appointment.findOne({
    _id: req.params.id,
    patient: req.user._id,
  });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
  if (appointment.paymentStatus === 'paid') {
    return res.status(409).json({ message: 'This appointment has already been paid.' });
  }
  if (appointment.status === 'cancelled' || appointment.status === 'completed') {
    return res.status(400).json({ message: 'This appointment can no longer be paid.' });
  }
  if (!Number.isFinite(appointment.amount) || appointment.amount < 0) {
    return res.status(400).json({ message: 'This appointment has an invalid payment amount.' });
  }

  const paymentStatus = simulateFailure ? 'failed' : 'paid';
  const transactionReference = `DEMO-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  const updated = await Appointment.findOneAndUpdate(
    {
      _id: appointment._id,
      patient: req.user._id,
      paymentStatus: { $ne: 'paid' },
      status: { $nin: ['cancelled', 'completed'] },
    },
    {
      $set: {
        paymentStatus,
        paymentMethod: method,
        transactionReference,
        paymentProcessedAt: new Date(),
        paymentFailureReason: simulateFailure ? 'Simulated payment failure (demo mode).' : '',
      },
    },
    { new: true, runValidators: true },
  );
  if (updated) {
    return res.json({
      message: simulateFailure
        ? 'Demo payment failed. No real money was transferred.'
        : 'Demo payment successful. No real money was transferred.',
      appointment: updated,
    });
  }

  const latest = await Appointment.findOne({ _id: req.params.id, patient: req.user._id });
  if (!latest) return res.status(404).json({ message: 'Appointment not found.' });
  if (latest.paymentStatus === 'paid') {
    return res.status(409).json({ message: 'This appointment has already been paid.' });
  }
  return res.status(400).json({ message: 'This appointment can no longer be paid.' });
});
