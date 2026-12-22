import { useEffect, useState } from 'react'
import { ArrowLeft, Award, CalendarDays, Clock3, MapPin, ShieldCheck, Star } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/useAuth'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

const timeSlots = ['09:00 AM', '10:00 AM', '11:30 AM', '01:00 PM', '02:30 PM', '04:00 PM']

export default function DoctorPage() {
  const { id } = useParams()
  const [doctor, setDoctor] = useState(null)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [booking, setBooking] = useState(false)
  const [minDate] = useState(() => new Date().toISOString().slice(0, 10))
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api(`/doctors/${id}`).then(({ doctor: profile }) => setDoctor(profile)).catch((reason) => setError(reason.message))
  }, [id])

  async function book(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (!user) return navigate(`/login?next=/doctors/${id}`)
    if (user.role !== 'patient') return setError('Only patient accounts can book appointments.')
    setBooking(true)
    try {
      await api('/appointments', { method: 'POST', body: { doctorId: id, date, time } })
      setSuccess('Your appointment request is booked. You can review it in your dashboard.')
      setDate('')
      setTime('')
    } catch (reason) {
      setError(reason.message)
    } finally {
      setBooking(false)
    }
  }

  if (!doctor && !error) return <div className="container page-loading"><Loading /></div>
  if (!doctor) return <div className="container page-loading"><Notice message={error} /><Link to="/doctors" className="text-link"><ArrowLeft size={16} /> Back to doctors</Link></div>

  return (
    <section className="profile-page">
      <div className="container"><Link to="/doctors" className="back-home profile-back"><ArrowLeft size={16} /> All doctors</Link>
        <div className="profile-layout">
          <div className="profile-main">
            <div className="profile-card">
              <img src={doctor.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=eee8fb&color=6c4ab6&size=500`} alt={doctor.name} />
              <div className="profile-details"><span className="profile-specialty">{doctor.specialization}</span><h1>{doctor.name}</h1><p className="profile-qualification">{doctor.qualification}</p><div className="profile-rating"><Star size={16} fill="currentColor" /> {doctor.rating?.toFixed(1) || '4.8'} <span>·</span> <Award size={16} /> {doctor.experience} years experience</div><div className="profile-location"><MapPin size={16} /> MediCare Health Centre <span>·</span> <ShieldCheck size={16} /> Verified doctor</div></div>
            </div>
            <section className="profile-about"><h2>About Dr. {doctor.name.split(' ').slice(-1)[0]}</h2><p>{doctor.about}</p><div className="profile-facts"><div><span>Consultation fee</span><strong>₹{doctor.fee?.toLocaleString('en-IN')}</strong></div><div><span>Experience</span><strong>{doctor.experience} years</strong></div><div><span>Qualification</span><strong>{doctor.qualification}</strong></div></div></section>
            <section className="profile-availability"><h2>Availability</h2><p>Regular appointment days</p><div className="day-chips">{doctor.availability?.map((day) => <span key={day}>{day}</span>)}</div></section>
          </div>
          <aside className="booking-card"><span className="eyebrow">Book a visit</span><h2>Choose a time</h2><p className="booking-fee">₹{doctor.fee?.toLocaleString('en-IN')} <span>per consultation</span></p><Notice message={error} /><Notice message={success} type="success" />
            <form onSubmit={book} className="form-stack">
              <label><span className="label-icon"><CalendarDays size={16} /> Appointment date</span><input type="date" min={minDate} required value={date} onChange={(event) => { setDate(event.target.value); setTime('') }} /></label>
              {date && <div><span className="label-icon slot-label"><Clock3 size={16} /> Available times</span><div className="time-slots">{timeSlots.map((slot) => <button key={slot} type="button" className={time === slot ? 'active' : ''} onClick={() => setTime(slot)}>{slot}</button>)}</div></div>}
              <button className="button booking-submit" type="submit" disabled={booking || !date || !time}>{booking ? 'Booking...' : 'Request appointment'} <CalendarDays size={17} /></button>
            </form>
            <p className="booking-footnote"><ShieldCheck size={14} /> Your appointment details are private.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
