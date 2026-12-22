import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import { Footer, Header } from './components/SiteLayout'
import Loading from './components/Loading'
import HomePage from './pages/HomePage'
import DoctorsPage from './pages/DoctorsPage'
import DoctorPage from './pages/DoctorPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'

function ProtectedDashboard() {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-loading"><Loading /></div>
  if (!user) return <Navigate to="/login" replace />
  return <DashboardPage />
}

function SiteFrame({ children }) {
  return <><Header /><main>{children}</main><Footer /></>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="*" element={<SiteFrame><Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/doctors/:id" element={<DoctorPage />} />
        <Route path="/dashboard" element={<ProtectedDashboard />} />
        <Route path="*" element={<div className="container not-found"><h1>Page not found</h1><a className="button" href="/">Back to home</a></div>} />
      </Routes></SiteFrame>} />
    </Routes>
  )
}
