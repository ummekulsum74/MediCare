import { useEffect, useState } from 'react'
import { ArrowRight, CalendarCheck2, CheckCircle2, HeartPulse, Search, ShieldCheck, Sparkles, Stethoscope, UsersRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import DoctorCard from '../components/DoctorCard'
import Loading from '../components/Loading'
import { iconMap } from '../components/specialtyIcons'
import Notice from '../components/Notice'

const specialties = ['Cardiology', 'Neurology', 'Dermatology', 'Pediatrics', 'Orthopedics', 'Psychiatry']

export default function HomePage() {
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api('/doctors')
      .then(({ doctors: records }) => setDoctors(records.slice(0, 3)))
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="trust-pill"><span className="trust-pulse" /> Care you can count on</div>
            <h1>Your Health,<br /><span>Our Priority.</span></h1>
            <p>Thoughtful healthcare starts with the right connection. Meet trusted doctors who put you first.</p>
            <form className="hero-search" onSubmit={(event) => { event.preventDefault(); navigate(`/doctors?search=${encodeURIComponent(search)}`) }}>
              <Search size={20} />
              <input aria-label="Search doctor or specialty" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Doctor name or specialty" />
              <button className="button" type="submit">Find a doctor</button>
            </form>
            <div className="hero-proof"><span><CheckCircle2 size={16} /> Verified specialists</span><span><CheckCircle2 size={16} /> Easy online booking</span></div>
          </div>
          <div className="hero-visual">
            <img className="hero-image" src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=1200&q=88" alt="Doctor talking with a patient" />
            <div className="hero-floating-card">
              <span className="float-icon"><CalendarCheck2 size={20} /></span>
              <span><strong>Care, on your schedule</strong><small>Book an appointment in minutes</small></span>
            </div>
            <div className="hero-stamp"><HeartPulse size={24} /><span>Here for<br />your health</span></div>
          </div>
        </div>
        <div className="hero-backdrop" />
      </section>

      <section className="stats-strip">
        <div className="container stats-inner">
          <div><UsersRound /><span><strong>15k+</strong><small>Patients cared for</small></span></div>
          <div><Stethoscope /><span><strong>120+</strong><small>Expert doctors</small></span></div>
          <div><ShieldCheck /><span><strong>98%</strong><small>Patient satisfaction</small></span></div>
          <div><HeartPulse /><span><strong>24/7</strong><small>Here when you need us</small></span></div>
        </div>
      </section>

      <section className="section specialties-section">
        <div className="container">
          <div className="section-heading centered">
            <span className="eyebrow">Care for every part of you</span>
            <h2>Explore our specialties</h2>
            <p>From everyday wellness to expert treatment, find care that fits your needs.</p>
          </div>
          <div className="specialty-grid">
            {specialties.map((name) => {
              const Icon = iconMap[name]
              return <Link to={`/doctors?specialization=${encodeURIComponent(name)}`} className="specialty-card" key={name}>
                <span className="specialty-icon"><Icon size={22} /></span>
                <span><strong>{name}</strong><small>Find a specialist</small></span>
                <ArrowRight className="specialty-arrow" size={17} />
              </Link>
            })}
          </div>
        </div>
      </section>

      <section className="section doctors-section">
        <div className="container">
          <div className="section-heading split-heading">
            <div><span className="eyebrow">Meet your care team</span><h2>Popular doctors</h2><p>Trusted experts, ready to listen.</p></div>
            <Link to="/doctors" className="text-link">View all doctors <ArrowRight size={17} /></Link>
          </div>
          <Notice message={error} />
          {loading ? <Loading /> : <div className="doctor-grid">{doctors.map((doctor) => <DoctorCard doctor={doctor} key={doctor._id} />)}</div>}
        </div>
      </section>

      <section className="section about-section" id="about">
        <div className="container about-grid">
          <div className="about-visual">
            <img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=85" alt="Healthcare professional listening to a patient" loading="lazy" />
            <div className="about-note"><span><Sparkles size={18} /></span><strong>Care that sees you</strong><small>Every person. Every visit.</small></div>
          </div>
          <div className="about-copy">
            <span className="eyebrow">A better kind of healthcare</span>
            <h2>More than an appointment. A partner in your health.</h2>
            <p>Finding care shouldn't be complicated. MediCare brings trusted providers, clear information, and simple booking together in one place.</p>
            <ul><li><CheckCircle2 /> Carefully selected healthcare professionals</li><li><CheckCircle2 /> Convenient appointments that work for you</li><li><CheckCircle2 /> Your care details, all in one place</li></ul>
            <Link to="/doctors" className="button">Meet our doctors <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-inner"><div><span className="eyebrow">Your next step starts here</span><h2>Ready to feel your best?</h2><p>Find a trusted doctor and book a time that works for you.</p></div><Link to="/doctors" className="button button-light">Book an appointment <ArrowRight size={17} /></Link><HeartPulse className="cta-decoration" /></div>
      </section>
    </>
  )
}
