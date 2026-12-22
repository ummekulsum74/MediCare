import { useState } from 'react'
import { ArrowLeft, ArrowRight, HeartPulse, ShieldCheck } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import Notice from '../components/Notice'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const [params] = useSearchParams()
  const [role, setRole] = useState(params.get('role') || 'patient')
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = isRegister
        ? await register(form)
        : await login({ email: form.email, password: form.password, role })
      navigate(user.role === 'patient' ? '/dashboard' : '/dashboard', { replace: true })
    } catch (reason) {
      setError(reason.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-art"><Link to="/" className="brand auth-brand"><span className="brand-mark"><HeartPulse size={22} /></span><span>Medi<span>Care</span></span></Link><div><span className="eyebrow">Healthcare, with heart</span><h1>Your health journey deserves a caring partner.</h1><p>Book trusted specialists, manage appointments, and take care of what matters most.</p><div className="auth-art-points"><span><ShieldCheck /> Trusted professionals</span><span><HeartPulse /> Care that puts you first</span></div></div><div className="auth-art-bottom">A little more care, every day.</div></div>
      <div className="auth-form-wrap">
        <Link to="/" className="back-home"><ArrowLeft size={16} /> Back to home</Link>
        <div className="auth-form-card">
          <span className="eyebrow">{isRegister ? 'Let’s get started' : 'Welcome back'}</span>
          <h2>{isRegister ? 'Create your account' : 'Sign in to MediCare'}</h2>
          <p>{isRegister ? 'Join us and make your health a priority.' : 'Your care team is just a moment away.'}</p>
          <Notice message={error} />
          {!isRegister && <div className="role-picker" aria-label="Account type">
            {[['patient', 'Patient'], ['doctor', 'Doctor'], ['admin', 'Admin']].map(([value, label]) => <button type="button" key={value} className={role === value ? 'selected' : ''} onClick={() => setRole(value)}>{label}</button>)}
          </div>}
          <form onSubmit={submit} className="form-stack">
            {isRegister && <label>Full name<input required minLength="2" maxLength="80" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
            <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
            {isRegister && <label>Phone number <span className="optional">(optional)</span><input type="tel" maxLength="30" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+1 (555) 000-0000" /></label>}
            <label>Password<input required type="password" minLength="8" maxLength="128" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} /></label>
            {isRegister && <span className="form-hint">Patient accounts are created here. Doctor and admin accounts are managed by the clinic.</span>}
            <button type="submit" className="button auth-submit" disabled={submitting}>{submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'} {!submitting && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to MediCare?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
        </div>
        <span className="auth-privacy"><ShieldCheck size={15} /> Your information is protected and kept private.</span>
      </div>
    </section>
  )
}
