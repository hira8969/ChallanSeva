import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="cs-state-card" role="status">
        <LoaderCircle className="cs-spin" size={24} />
        <span>Verifying session…</span>
      </div>
    )
  }

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }

  if (roles && !roles.includes(user.role)) {
    const fallback = user.role === 'customer' ? '/customer' : user.role === 'agent' ? '/agent' : '/admin/dashboard'
    return <Navigate to={fallback} replace />
  }

  return children || <Outlet />
}

