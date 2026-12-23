const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    paymentStatus: { type: String, enum: ['unpaid', 'pending', 'paid', 'failed'], default: 'unpaid' },
    amount: { type: Number, required: true, min: 0 },
    slotLock: { type: String, unique: true, sparse: true, select: false },
    paymentMethod: { type: String, default: '' },
    transactionReference: { type: String, default: '' },
    paymentProcessedAt: { type: Date, default: null },
    paymentFailureReason: { type: String, default: '' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Appointment', appointmentSchema);
