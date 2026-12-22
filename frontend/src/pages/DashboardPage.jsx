import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, CheckCircle2, CircleDollarSign, Clock3, Edit3, Plus, Stethoscope, Trash2, Users } from 'lucide-react'
import { api, loadRazorpay } from '../services/api'
import { useAuth } from '../context/useAuth'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function StatCard({ icon: Icon, label, value, note }) {
  return <div className="stat-card"><span className="stat-icon"><Icon size={20} /></span><div><small>{label}</small><strong>{value}</strong><span>{note}</span></div></div>
}

function AppointmentList({ items, role, refresh, setNotice }) {
  const [busy, setBusy] = useState('')
  async function changeStatus(id, status) {
    setBusy(id)
    try {
      await api(`/appointments/${id}/status`, { method: 'PATCH', body: { status } })
      await refresh()
      setNotice(status === 'cancelled' ? 'Appointment cancelled.' : `Appointment ${status}.`)
    } catch (error) {
      setNotice(error.message, 'error')
    } finally {
      setBusy('')
    }
  }

  async function pay(appointment) {
    setBusy(appointment._id)
    setNotice('')
    try {
      const config = await api('/payments/config')
      if (!config.enabled) throw new Error('Online payments are not configured. Please contact the clinic.')
      const loaded = await loadRazorpay()
      if (!loaded) throw new Error('Unable to load the payment service. Please try again.')
      const order = await api(`/payments/${appointment._id}/order`, { method: 'POST' })
      const gateway = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'MediCare',
        description: `Appointment with ${appointment.doctor?.name || 'your doctor'}`,
        order_id: order.orderId,
        handler: async (response) => {
          try {
            await api('/payments/verify', {
              method: 'POST',
              body: { appointmentId: appointment._id, ...response },
            })
            setNotice('Payment verified. Your appointment is paid.', 'success')
            await refresh()
          } catch (error) {
            setNotice(error.message, 'error')
          } finally {
            setBusy('')
          }
        },
        modal: { ondismiss: () => setBusy('') },
        theme: { color: '#6c4ab6' },
      })
      gateway.open()
    } catch (error) {
      setNotice(error.message, 'error')
      setBusy('')
    }
  }

  if (!items.length) return <div className="empty-state compact-empty"><span className="empty-icon"><CalendarDays /></span><h3>No appointments yet</h3><p>When you book or receive appointments, they’ll show up here.</p></div>
  return <div className="appointment-list">{items.map((item) => {
    const doctor = item.doctor || {}
    const patient = item.patient || {}
    const person = role === 'patient' ? doctor.name : patient.name
    const subline = role === 'patient' ? doctor.specialization : patient.email
    return <article className="appointment-item" key={item._id}>
      <div className="appointment-date"><strong>{new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', { day: '2-digit' })}</strong><span>{new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short' })}</span></div>
      <div className="appointment-person"><strong>{person || 'Care appointment'}</strong><span>{subline || ''}</span><small><Clock3 size={14} /> {item.time} · {new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric' })}</small></div>
      <div className="appointment-meta"><span className={`status-badge status-${item.status}`}>{item.status}</span><span className={`payment-badge payment-${item.paymentStatus}`}>{item.paymentStatus === 'paid' ? 'Paid' : `₹${item.amount?.toLocaleString('en-IN')} due`}</span></div>
      <div className="appointment-actions">
        {role === 'patient' && item.status !== 'cancelled' && item.status !== 'completed' && item.paymentStatus !== 'paid' && <button className="button button-small" disabled={busy === item._id} onClick={() => pay(item)}>{busy === item._id ? 'Please wait...' : 'Pay now'}</button>}
        {role === 'patient' && ['pending', 'confirmed'].includes(item.status) && item.paymentStatus !== 'paid' && <button className="icon-action danger" aria-label="Cancel appointment" disabled={busy === item._id} onClick={() => changeStatus(item._id, 'cancelled')}><Trash2 size={16} /></button>}
        {role === 'doctor' && item.status === 'pending' && <button className="button button-small" disabled={busy === item._id} onClick={() => changeStatus(item._id, 'confirmed')}>Accept</button>}
        {role === 'doctor' && item.status === 'confirmed' && <button className="button button-small button-outline" disabled={busy === item._id} onClick={() => changeStatus(item._id, 'completed')}>Complete</button>}
        {role === 'admin' && ['pending', 'confirmed'].includes(item.status) && <button className="button button-small button-outline" disabled={busy === item._id} onClick={() => changeStatus(item._id, item.status === 'pending' ? 'confirmed' : 'completed')}>{item.status === 'pending' ? 'Confirm' : 'Complete'}</button>}
      </div>
    </article>
  })}</div>
}

function PatientDashboard({ user }) {
  const [appointments, setAppointments] = useState([])
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' })
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { updateUser } = useAuth()
  const refresh = useCallback(() => api('/appointments').then(({ appointments: records }) => setAppointments(records)), [])
  const notify = useCallback((message, type = 'success') => { setNotice(message); setNoticeType(type) }, [])

  useEffect(() => { refresh().catch((error) => notify(error.message, 'error')).finally(() => setLoading(false)) }, [refresh, notify])
  const upcoming = appointments.filter((item) => ['pending', 'confirmed'].includes(item.status))
  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const { user: updatedUser } = await api('/auth/profile', { method: 'PATCH', body: form })
      updateUser(updatedUser)
      notify('Profile updated.')
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }
  return <><DashboardIntro greeting={`Welcome back, ${user.name.split(' ')[0]}`} description="Your health, appointments, and care details in one place." />
    <div className="dashboard-stats"><StatCard icon={CalendarDays} label="Total visits" value={appointments.length} note="Across your care journey" /><StatCard icon={Clock3} label="Upcoming" value={upcoming.length} note="Appointments to look forward to" /><StatCard icon={CircleDollarSign} label="Paid visits" value={appointments.filter((item) => item.paymentStatus === 'paid').length} note="Securely paid online" /></div>
    <DashboardPanel title="Your appointments" subtitle="Keep track of your visits and payments." action={<a className="button button-small" href="/doctors">Find a doctor</a>}><Notice message={notice} type={noticeType} onClose={() => setNotice('')} />{loading ? <Loading /> : <AppointmentList items={appointments} role="patient" refresh={refresh} setNotice={notify} />}</DashboardPanel>
    <DashboardPanel title="Your profile" subtitle="Keep your contact details up to date."><form className="profile-edit-form" onSubmit={saveProfile}><label>Full name<input required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Email address<input disabled value={user.email} /></label><label>Phone number<input maxLength="30" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Add a phone number" /></label><button className="button button-small" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button></form></DashboardPanel>
  </>
}

function DoctorDashboard({ user }) {
  const [appointments, setAppointments] = useState([])
  const [stats, setStats] = useState({ total: 0, upcoming: 0, completed: 0, earnings: 0 })
  const [profile, setProfile] = useState(null)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const notify = useCallback((message, type = 'success') => { setNotice(message); setNoticeType(type) }, [])
  const refresh = useCallback(async () => {
    const [appointmentResult, statsResult, profileResult] = await Promise.all([api('/appointments'), api('/doctor/stats'), api('/doctor/profile')])
    setAppointments(appointmentResult.appointments)
    setStats(statsResult.stats)
    setProfile(profileResult.doctor)
  }, [])
  useEffect(() => { refresh().catch((error) => notify(error.message, 'error')).finally(() => setLoading(false)) }, [refresh, notify])

  async function saveDoctor(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await api('/doctor/profile', { method: 'PUT', body: { ...profile, name: user.name } })
      notify('Your profile has been updated.')
      await refresh()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggleAvailability(event) {
    const isAvailable = event.target.checked
    setProfile({ ...profile, isAvailable })
    try {
      const result = await api('/doctor/availability', { method: 'PUT', body: { isAvailable, availability: profile.availability } })
      setProfile(result.doctor)
      notify(isAvailable ? 'You are now accepting appointments.' : 'You are no longer accepting new appointments.')
    } catch (error) {
      setProfile({ ...profile, isAvailable: !isAvailable })
      notify(error.message, 'error')
    }
  }

  return <><DashboardIntro greeting={`Good day, ${user.name.split(' ')[0]}`} description="Your practice at a glance. Manage patients and appointment requests here." />
    <div className="dashboard-stats"><StatCard icon={CalendarDays} label="All appointments" value={stats.total} note="Your patient visits" /><StatCard icon={Clock3} label="Upcoming" value={stats.upcoming} note="Awaiting or confirmed" /><StatCard icon={CircleDollarSign} label="Earnings" value={`₹${stats.earnings.toLocaleString('en-IN')}`} note="Payments received" /><StatCard icon={CheckCircle2} label="Completed" value={stats.completed} note="Visits completed" /></div>
    <DashboardPanel title="Appointment requests" subtitle="Review and manage your patient visits."><Notice message={notice} type={noticeType} onClose={() => setNotice('')} />{loading ? <Loading /> : <AppointmentList items={appointments} role="doctor" refresh={refresh} setNotice={notify} />}</DashboardPanel>
    {profile && <DashboardPanel title="Practice profile" subtitle="Keep your doctor profile and schedule current."><form className="profile-edit-form doctor-profile-form" onSubmit={saveDoctor}><label>Specialty<input required value={profile.specialization} onChange={(event) => setProfile({ ...profile, specialization: event.target.value })} /></label><label>Qualification<input required value={profile.qualification} onChange={(event) => setProfile({ ...profile, qualification: event.target.value })} /></label><label>Years of experience<input type="number" min="0" max="70" required value={profile.experience} onChange={(event) => setProfile({ ...profile, experience: Number(event.target.value) })} /></label><label>Consultation fee (₹)<input type="number" min="0" required value={profile.fee} onChange={(event) => setProfile({ ...profile, fee: Number(event.target.value) })} /></label><label className="wide-field">About you<textarea required minLength="10" maxLength="1200" value={profile.about} onChange={(event) => setProfile({ ...profile, about: event.target.value })} /></label><label className="wide-field">Profile photo URL<input type="url" value={profile.image} onChange={(event) => setProfile({ ...profile, image: event.target.value })} /></label><fieldset className="availability-field wide-field"><legend>Available days</legend>{weekDays.map((day) => <label key={day} className="checkbox-day"><input type="checkbox" checked={profile.availability.includes(day)} onChange={(event) => setProfile({ ...profile, availability: event.target.checked ? [...profile.availability, day] : profile.availability.filter((item) => item !== day) })} />{day.slice(0, 3)}</label>)}</fieldset><label className="availability-toggle"><input type="checkbox" checked={profile.isAvailable} onChange={toggleAvailability} /> Accepting new appointments</label><button className="button button-small" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button></form></DashboardPanel>}
  </>
}

function AdminDashboard() {
  const [stats, setStats] = useState({ patients: 0, doctors: 0, appointments: 0, revenue: 0 })
  const [doctors, setDoctors] = useState([])
  const [patients, setPatients] = useState([])
  const [payments, setPayments] = useState([])
  const [appointments, setAppointments] = useState([])
  const [tab, setTab] = useState('doctors')
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const notify = useCallback((message, type = 'success') => { setNotice(message); setNoticeType(type) }, [])
  const blankDoctor = { name: '', email: '', password: '', specialization: '', qualification: '', experience: 0, fee: 0, about: '', image: '', availability: ['Monday', 'Wednesday', 'Friday'] }
  const [doctorForm, setDoctorForm] = useState(blankDoctor)

  const refresh = useCallback(async () => {
    const results = await Promise.all([api('/admin/stats'), api('/admin/doctors'), api('/admin/patients'), api('/admin/payments'), api('/appointments')])
    setStats(results[0].stats)
    setDoctors(results[1].doctors)
    setPatients(results[2].patients)
    setPayments(results[3].payments)
    setAppointments(results[4].appointments)
  }, [])
  useEffect(() => { refresh().catch((error) => notify(error.message, 'error')).finally(() => setLoading(false)) }, [refresh, notify])

  function editDoctor(doctor) {
    setEditing(doctor._id)
    setDoctorForm({ ...doctor, email: doctor.email, password: '', availability: doctor.availability || [] })
    setTab('doctors')
    document.getElementById('doctor-manager')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function submitDoctor(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const body = { ...doctorForm }
      if (!body.password) delete body.password
      delete body._id
      delete body.user
      delete body.createdAt
      delete body.updatedAt
      delete body.__v
      if (editing) {
        delete body.email
        delete body.password
        await api(`/doctors/${editing}`, { method: 'PUT', body })
      } else {
        await api('/doctors', { method: 'POST', body })
      }
      notify(editing ? 'Doctor profile updated.' : 'Doctor profile added.')
      setDoctorForm(blankDoctor)
      setEditing(null)
      await refresh()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteDoctor(doctor) {
    if (!window.confirm(`Remove ${doctor.name}'s profile?`)) return
    try {
      await api(`/doctors/${doctor._id}`, { method: 'DELETE' })
      notify('Doctor profile removed.')
      await refresh()
    } catch (error) {
      notify(error.message, 'error')
    }
  }

  async function updateDoctorField(id, field, value, availability) {
    const doctor = doctors.find((entry) => entry._id === id)
    try {
      await api(`/doctors/${id}`, { method: 'PUT', body: {
        name: doctor.name, specialization: doctor.specialization, qualification: doctor.qualification,
        experience: doctor.experience, fee: doctor.fee, about: doctor.about, image: doctor.image || '',
        availability: availability || doctor.availability, [field]: value,
      } })
      await refresh()
    } catch (error) {
      notify(error.message, 'error')
    }
  }

  return <><DashboardIntro greeting="Admin overview" description="Manage your healthcare team, patients, and appointments." />
    <div className="dashboard-stats"><StatCard icon={Users} label="Patients" value={stats.patients} note="Registered patients" /><StatCard icon={Stethoscope} label="Doctors" value={stats.doctors} note="Care team members" /><StatCard icon={CalendarDays} label="Appointments" value={stats.appointments} note="All-time appointments" /><StatCard icon={CircleDollarSign} label="Revenue" value={`₹${stats.revenue.toLocaleString('en-IN')}`} note="Verified online payments" /></div>
    <Notice message={notice} type={noticeType} onClose={() => setNotice('')} />
    <div className="admin-tabs">{[['doctors', 'Doctors'], ['patients', 'Patients'], ['appointments', 'Appointments'], ['payments', 'Payments']].map(([key, title]) => <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{title}<span>{key === 'doctors' ? doctors.length : key === 'patients' ? patients.length : key === 'appointments' ? appointments.length : payments.length}</span></button>)}</div>
    {loading ? <Loading /> : tab === 'doctors' ? <div className="admin-content-grid">
      <DashboardPanel title={editing ? 'Edit doctor' : 'Add a doctor'} subtitle="Create or update a doctor profile." id="doctor-manager"><form className="profile-edit-form doctor-profile-form" onSubmit={submitDoctor}><label>Full name<input required minLength="2" value={doctorForm.name} onChange={(event) => setDoctorForm({ ...doctorForm, name: event.target.value })} /></label><label>Email address<input required type="email" disabled={Boolean(editing)} value={doctorForm.email} onChange={(event) => setDoctorForm({ ...doctorForm, email: event.target.value })} /></label>{!editing && <label>Temporary password<input minLength="8" type="password" value={doctorForm.password} onChange={(event) => setDoctorForm({ ...doctorForm, password: event.target.value })} placeholder="Default: ChangeMe123!" /></label>}<label>Specialty<input required value={doctorForm.specialization} onChange={(event) => setDoctorForm({ ...doctorForm, specialization: event.target.value })} /></label><label>Qualification<input required value={doctorForm.qualification} onChange={(event) => setDoctorForm({ ...doctorForm, qualification: event.target.value })} /></label><label>Experience (years)<input required type="number" min="0" max="70" value={doctorForm.experience} onChange={(event) => setDoctorForm({ ...doctorForm, experience: Number(event.target.value) })} /></label><label>Fee (₹)<input required type="number" min="0" value={doctorForm.fee} onChange={(event) => setDoctorForm({ ...doctorForm, fee: Number(event.target.value) })} /></label><label className="wide-field">About<textarea required minLength="10" value={doctorForm.about} onChange={(event) => setDoctorForm({ ...doctorForm, about: event.target.value })} /></label><label className="wide-field">Image URL<input type="url" value={doctorForm.image} onChange={(event) => setDoctorForm({ ...doctorForm, image: event.target.value })} /></label><fieldset className="availability-field wide-field"><legend>Availability</legend>{weekDays.map((day) => <label key={day} className="checkbox-day"><input type="checkbox" checked={doctorForm.availability.includes(day)} onChange={(event) => setDoctorForm({ ...doctorForm, availability: event.target.checked ? [...doctorForm.availability, day] : doctorForm.availability.filter((item) => item !== day) })} />{day.slice(0, 3)}</label>)}</fieldset><div className="wide-field form-button-row"><button className="button button-small" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : <><Plus size={16} /> Add doctor</>}</button>{editing && <button type="button" className="button button-small button-outline" onClick={() => { setEditing(null); setDoctorForm(blankDoctor) }}>Cancel edit</button>}</div></form></DashboardPanel>
      <DashboardPanel title="Care team" subtitle={`${doctors.length} doctor profiles`}><div className="admin-doctor-list">{doctors.map((doctor) => <div className="admin-doctor-row" key={doctor._id}><img src={doctor.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=eee8fb&color=6c4ab6`} alt="" /><span><strong>{doctor.name}</strong><small>{doctor.specialization} · ₹{doctor.fee}</small><small>{doctor.email}</small></span><label className="admin-availability"><input type="checkbox" checked={doctor.isAvailable} onChange={(event) => updateDoctorField(doctor._id, 'isAvailable', event.target.checked)} /> Active</label><button className="icon-action" aria-label={`Edit ${doctor.name}`} onClick={() => editDoctor(doctor)}><Edit3 size={16} /></button><button className="icon-action danger" aria-label={`Delete ${doctor.name}`} onClick={() => deleteDoctor(doctor)}><Trash2 size={16} /></button></div>)}</div></DashboardPanel>
    </div> : tab === 'patients' ? <DashboardPanel title="Registered patients" subtitle="Patient accounts in your system."><div className="table-scroll"><table><thead><tr><th>Patient</th><th>Email</th><th>Phone</th><th>Joined</th></tr></thead><tbody>{patients.map((patient) => <tr key={patient._id}><td>{patient.name}</td><td>{patient.email}</td><td>{patient.phone || '—'}</td><td>{new Date(patient.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div></DashboardPanel> : tab === 'appointments' ? <DashboardPanel title="All appointments" subtitle="Review appointment history and update visit status."><AppointmentList items={appointments} role="admin" refresh={refresh} setNotice={notify} /></DashboardPanel> : <DashboardPanel title="Payment history" subtitle="Payments verified by Razorpay."><div className="table-scroll"><table><thead><tr><th>Patient</th><th>Doctor</th><th>Appointment</th><th>Amount</th><th>Status</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment._id}><td>{payment.patient?.name}</td><td>{payment.doctor?.name || payment.doctor?.user?.name}</td><td>{payment.date} · {payment.time}</td><td>₹{payment.amount?.toLocaleString('en-IN')}</td><td><span className="status-badge status-completed">Paid</span></td></tr>)}</tbody></table></div>{!payments.length && <p className="table-empty">No verified payments yet.</p>}</DashboardPanel>}
  </>
}

function DashboardIntro({ greeting, description }) {
  const [dateLabel] = useState(() => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))
  return <div className="dashboard-intro"><div><span className="eyebrow">MediCare workspace</span><h1>{greeting}</h1><p>{description}</p></div><div className="dashboard-date"><CalendarDays size={17} /> {dateLabel}</div></div>
}

function DashboardPanel({ title, subtitle, action, children, id }) {
  return <section className="dashboard-panel" id={id}><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{action}</div>{children}</section>
}

export default function DashboardPage() {
  const { user } = useAuth()
  if (!user) return null
  return <section className="dashboard-page"><div className="container dashboard-container">{user.role === 'patient' ? <PatientDashboard user={user} /> : user.role === 'doctor' ? <DoctorDashboard user={user} /> : <AdminDashboard />}</div></section>
}
