import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAccess } from '../../context/AccessContext'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { canOpen, isTourDone, openDuringTour } from '../../lib/access'
import { AcceptanceGate } from './AcceptanceGate'
import { Button } from '../ui/Button'
import { buttonStyles } from '../ui/buttonStyles'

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

/** The app opens with a paid plan, and only the pages of that plan. The guided tour comes before the plan choice. */
export function RequirePlan() {
  const access = useAccess()
  const { user } = useAuth()
  const { language } = useLanguage()
  const { pathname } = useLocation()
  const fr = language === 'fr'

  if (access.status === 'off') return <Outlet />
  if (access.status === 'loading') return <p role="status" className="grid min-h-[50vh] place-items-center text-sm text-ink-2">{fr ? 'Chargement…' : 'Loading…'}</p>
  if (access.status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center px-4 text-center">
        <div>
          <p role="alert" className="text-sm">{fr ? 'Impossible de vérifier ton offre. Vérifie ta connexion.' : 'Your plan could not be checked. Check your connection.'}</p>
          <Button className="mt-4" onClick={() => void access.refresh()}>{fr ? 'Réessayer' : 'Try again'}</Button>
        </div>
      </main>
    )
  }
  if (access.status === 'none') {
    return user && openDuringTour(pathname, isTourDone(user.id)) ? <Outlet /> : <Navigate to="/pricing" replace />
  }
  if (access.status === 'plan' && !canOpen(access.access, pathname)) {
    return (
      <main className="grid min-h-screen place-items-center px-4 text-center">
        <div className="max-w-sm">
          <h1 className="text-lg font-semibold">{fr ? 'Cette page ne fait pas partie de ton offre' : 'This page is not part of your plan'}</h1>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/pricing" className={buttonStyles('primary')}>{fr ? 'Voir les offres' : 'See the plans'}</Link>
            <Link to="/app" className={buttonStyles('secondary')}>{fr ? 'Retour au tableau de bord' : 'Back to the dashboard'}</Link>
          </div>
        </div>
      </main>
    )
  }
  return <Outlet />
}

/** Keeps signed-in users away from the login and sign-up pages. */
export function GuestOnly() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <AuthLoading />
  if (isAuthenticated) return <Navigate to="/app" replace />
  return <Outlet />
}
