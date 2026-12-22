import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext'
import { api } from '../services/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('medicare-user') || 'null')
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('medicare-token')))

  const saveSession = useCallback((session) => {
    localStorage.setItem('medicare-token', session.token)
    localStorage.setItem('medicare-user', JSON.stringify(session.user))
    setUser(session.user)
  }, [])

  useEffect(() => {
    const resetSession = () => {
      localStorage.removeItem('medicare-token')
      localStorage.removeItem('medicare-user')
      setUser(null)
    }
    window.addEventListener('medicare:unauthorized', resetSession)
    if (!localStorage.getItem('medicare-token')) {
      return () => window.removeEventListener('medicare:unauthorized', resetSession)
    }
    api('/auth/me')
      .then(({ user: currentUser }) => {
        setUser(currentUser)
        localStorage.setItem('medicare-user', JSON.stringify(currentUser))
      })
      .catch(() => {
        localStorage.removeItem('medicare-token')
        localStorage.removeItem('medicare-user')
        setUser(null)
      })
      .finally(() => setLoading(false))
    return () => window.removeEventListener('medicare:unauthorized', resetSession)
  }, [])

  const login = useCallback(async (credentials) => {
    const session = await api('/auth/login', { method: 'POST', body: credentials })
    saveSession(session)
    return session.user
  }, [saveSession])

  const register = useCallback(async (details) => {
    const session = await api('/auth/register', { method: 'POST', body: details })
    saveSession(session)
    return session.user
  }, [saveSession])

  const logout = useCallback(() => {
    localStorage.removeItem('medicare-token')
    localStorage.removeItem('medicare-user')
    setUser(null)
  }, [])

  const updateUser = useCallback((updatedUser) => {
    localStorage.setItem('medicare-user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }, [])

  const value = useMemo(() => ({ user, loading, login, register, logout, updateUser }), [user, loading, login, register, logout, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
