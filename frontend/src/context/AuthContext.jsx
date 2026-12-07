import { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import api from '../services/api'
import { clearAuth, setAuthLoading, setUser } from '../store/authSlice'

/* eslint react-refresh/only-export-components: off */

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const dispatch = useDispatch()
  const { user, loading } = useSelector((state) => state.auth)

  const refresh = useCallback(async () => {
    dispatch(setAuthLoading(true))
    try {
      const { data } = await api.get('/auth/session')
      dispatch(setUser(data.user || null))
      return data.user || null
    } catch {
      dispatch(clearAuth())
      return null
    } finally {
      dispatch(setAuthLoading(false))
    }
  }, [dispatch])

  useEffect(() => {
    let active = true
    api.get('/auth/session')
      .then(({ data }) => { if (active) dispatch(setUser(data.user || null)) })
      .catch(() => { if (active) dispatch(setUser(null)) })
      .finally(() => { if (active) dispatch(setAuthLoading(false)) })
    return () => { active = false }
  }, [dispatch])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    dispatch(setUser(data.user))
    return data.user
  }, [dispatch])

  const verifyOtpLogin = useCallback(async (payload) => {
    const { data } = await api.post('/auth/otp/verify', payload)
    if (data.user) dispatch(setUser(data.user))
    return data
  }, [dispatch])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    dispatch(setUser(data.user))
    return data.user
  }, [dispatch])

  const registerAgent = useCallback(async (details) => {
    const { data } = await api.post('/agent/register', details)
    dispatch(setUser(data.user))
    return data
  }, [dispatch])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      dispatch(clearAuth())
    }
  }, [dispatch])

  const value = useMemo(
    () => ({ user, loading, login, verifyOtpLogin, register, registerAgent, logout, refresh }),
    [user, loading, login, verifyOtpLogin, register, registerAgent, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider.')
  return value
}
