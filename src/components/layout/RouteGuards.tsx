import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { AcceptanceGate } from './AcceptanceGate'

function AuthLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-ink-2" role="status">
      Checking your session…
    </div>
  )
}

/** Redirects anonymous visitors to the login page, remembering where they were headed. */
export function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <AuthLoading />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <AcceptanceGate><Outlet /></AcceptanceGate>
}

/** Keeps signed-in users away from the login and sign-up pages. */
export function GuestOnly() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <AuthLoading />
  if (isAuthenticated) return <Navigate to="/app" replace />
  return <Outlet />
}
