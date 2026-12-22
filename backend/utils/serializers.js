function doctorView(doctor) {
  const value = doctor.toObject ? doctor.toObject() : doctor;
  const user = value.user || {};
  return {
    ...value,
    name: user.name || value.name,
    email: user.email,
    phone: user.phone,
  };
}

module.exports = { doctorView };
