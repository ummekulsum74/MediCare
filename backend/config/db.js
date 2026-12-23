const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

const sampleDoctors = [
  {
    name: 'Dr. Sam',
    email: 'olivia.bennett@medicare.test',
    specialization: 'Cardiology',
    qualification: 'MD, FACC',
    experience: 12,
    fee: 1200,
    rating: 4.9,
    about: 'Compassionate heart care with a focus on prevention, diagnosis, and long-term wellness.',
    availability: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=640&q=85',
  },
  {
    name: 'Dr. John',
    email: 'ethan.cole@medicare.test',
    specialization: 'Neurology',
    qualification: 'MD, FAAN',
    experience: 9,
    fee: 1000,
    rating: 4.8,
    about: 'Helping patients find answers and a clear path forward for neurological health.',
    availability: ['Monday', 'Wednesday', 'Thursday', 'Saturday'],
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=640&q=85',
  },
  {
    name: 'Dr. Maya',
    email: 'maya.patel@medicare.test',
    specialization: 'Dermatology',
    qualification: 'MD, FAAD',
    experience: 8,
    fee: 900,
    rating: 4.9,
    about: 'Evidence-based skin care tailored to your needs, from routine concerns to complex conditions.',
    availability: ['Tuesday', 'Wednesday', 'Friday', 'Saturday'],
    image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=640&q=85',
  },
  {
    name: 'Dr. Subramanyam',
    email: 'noah.williams@medicare.test',
    specialization: 'Pediatrics',
    qualification: 'MD, FAAP',
    experience: 11,
    fee: 800,
    rating: 4.9,
    about: 'Friendly, thoughtful care for children and support for every stage of growing up.',
    availability: ['Monday', 'Tuesday', 'Wednesday', 'Friday'],
    image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=640&q=85',
  },
  {
    name: 'Dr. Sophia',
    email: 'sophia.chen@medicare.test',
    specialization: 'Orthopedics',
    qualification: 'MD, FAAOS',
    experience: 14,
    fee: 1300,
    rating: 4.8,
    about: 'Personalized treatment plans to restore movement and help you get back to what you love.',
    availability: ['Monday', 'Thursday', 'Friday', 'Saturday'],
    image: 'https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=640&q=85',
  },
  {
    name: 'Dr. Lucas',
    email: 'lucas.morgan@medicare.test',
    specialization: 'Psychiatry',
    qualification: 'MD, MPH',
    experience: 10,
    fee: 1100,
    rating: 4.9,
    about: 'A supportive, patient-first approach to mental health and emotional wellbeing.',
    availability: ['Tuesday', 'Wednesday', 'Thursday', 'Saturday'],
    image: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=640&q=85',
  },
];

async function seedData() {
  if (process.env.SEED_SAMPLE_DATA !== 'true') return;
  for (const profile of sampleDoctors) {
    let user = await User.findOne({ email: profile.email });
    if (!user) {
      user = await User.create({
        name: profile.name,
        email: profile.email,
        password: 'ChangeMe123!',
        role: 'doctor',
      });
    } else if (user.name !== profile.name) {
      user.name = profile.name;
      await user.save();
    }
    await Doctor.updateOne(
      { user: user._id },
      { $setOnInsert: { ...profile, user: user._id } },
      { upsert: true },
    );
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword && !(await User.exists({ email: adminEmail.toLowerCase() }))) {
    await User.create({
      name: process.env.ADMIN_NAME || 'Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
    });
  }
}

async function connectDatabase() {
  await mongoose.connect(process.env.MONGODB_URI);
  await seedData();
  console.log('MongoDB connected; sample doctor profiles are ready.');
}

module.exports = connectDatabase;
