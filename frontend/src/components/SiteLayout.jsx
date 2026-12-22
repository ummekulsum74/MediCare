import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { HeartPulse, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export function Header() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const leave = () => {
    logout()
    navigate('/')
    setOpen(false)
  }
  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><HeartPulse size={22} strokeWidth={2.5} /></span>
          <span>Medi<span>Care</span></span>
        </Link>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`main-nav ${open ? 'nav-open' : ''}`}>
          <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink>
          <NavLink to="/doctors" onClick={() => setOpen(false)}>Doctors</NavLink>
          <a href="/#about" onClick={() => setOpen(false)}>About</a>
          <a href="/#contact" onClick={() => setOpen(false)}>Contact</a>
          {user ? (
            <>
              <Link to="/dashboard" className="nav-dashboard" onClick={() => setOpen(false)}>
                {user.name.split(' ')[0]}'s dashboard
              </Link>
              <button className="nav-logout" onClick={leave}><LogOut size={15} /> Sign out</button>
            </>
          ) : (
            <Link to="/login" className="button button-small" onClick={() => setOpen(false)}>Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  )
}

export function Footer() {
  const [year] = useState(() => new Date().getFullYear())
  return (
    <footer className="site-footer" id="contact">
      <div className="container footer-grid">
        <div>
          <Link to="/" className="brand footer-brand"><span className="brand-mark"><HeartPulse size={22} /></span><span>Medi<span>Care</span></span></Link>
          <p>Thoughtful care, made easier. Find the right doctor and take the next step toward feeling your best.</p>
        </div>
        <div><h4>Explore</h4><Link to="/doctors">Find a doctor</Link><a href="/#about">About us</a><Link to="/login">Patient sign in</Link></div>
        <div><h4>Get in touch</h4><a href="mailto:hello@medicare.example">hello@medicare.example</a><a href="tel:+18005550184">+1 (800) 555-0184</a><span>Mon–Sat, 8:00 AM–8:00 PM</span></div>
      </div>
      <div className="container footer-bottom"><span>© {year} MediCare. Your health comes first.</span><span>Care that feels personal.</span></div>
    </footer>
  )
}

export function PageShell({ children }) {
  return <><Header /><main>{children}</main><Footer /></>
}
