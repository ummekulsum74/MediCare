const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: String, required: true, trim: true, maxlength: 80 },
    qualification: { type: String, required: true, trim: true, maxlength: 120 },
    experience: { type: Number, required: true, min: 0, max: 70 },
    fee: { type: Number, required: true, min: 0, max: 1000000 },
    rating: { type: Number, min: 0, max: 5, default: 4.8 },
    about: { type: String, required: true, trim: true, maxlength: 1200 },
    image: { type: String, default: '' },
    availability: { type: [String], default: ['Monday', 'Wednesday', 'Friday'] },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Doctor', doctorSchema);
