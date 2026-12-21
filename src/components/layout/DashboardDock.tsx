import { useState } from 'react'
import { Bell, ChartNoAxesCombined, CreditCard, House, LogOut, Settings } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SubscriptionLogo } from '../dashboard/subscriptionLogos'
import { LogoMark } from '../ui/Logo'
import { useAuth } from '../../context/AuthContext'
import type { TrackedSubscription } from '../../types'

interface DashboardDockProps {
  subscriptions: TrackedSubscription[]
  loading: boolean
}

const items = [
  { to: '/app', label: 'Overview', icon: House, end: true },
  { to: '/app/subscriptions', label: 'Subscriptions', icon: CreditCard, end: false },
  { to: '/app/price-tracker', label: 'Price tracker', icon: ChartNoAxesCombined, end: false },
  { to: '/app/notifications', label: 'Notifications', icon: Bell, end: false },
  { to: '/app/settings', label: 'Settings', icon: Settings, end: false },
]

export function DashboardDock({ subscriptions, loading }: DashboardDockProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  const active = (to: string, end: boolean) => end ? pathname === to : pathname === to || pathname.startsWith(to + '/')

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 lg:left-5 lg:top-1/2 lg:bottom-auto lg:-translate-y-1/2 lg:translate-x-0">
      <nav
        aria-label="Dashboard navigation"
        className="flex max-w-[94vw] items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#111111] p-2 text-white shadow-[0_22px_55px_-24px_rgba(0,0,0,.7)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:max-h-[84dvh] lg:w-[68px] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:rounded-[28px] lg:p-2.5"
      >
        <Link
          to="/app"
          aria-label="SubWatch overview"
          title="Overview"
          className={`grid h-10 w-10 flex-none place-items-center rounded-full transition-colors hover:bg-white/10 ${active('/app', true) ? 'bg-white/15' : ''}`}
        >
          <LogoMark className="h-6 w-6" />
        </Link>

        <span aria-hidden="true" className="mx-1 h-6 w-px flex-none bg-white/15 lg:my-1 lg:mx-0 lg:h-px lg:w-8" />

        {items.map(({ to, label, icon: Icon, end }) => (
          <Link
            key={to}
            to={to}
            aria-label={label}
            aria-current={active(to, end) ? 'page' : undefined}
            title={label}
            className={`grid h-10 w-10 flex-none place-items-center rounded-full transition-colors hover:bg-white/10 ${active(to, end) ? 'bg-white/15 text-white' : 'text-white/65'}`}
          >
            <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        ))}

        <span aria-hidden="true" className="mx-1 h-6 w-px flex-none bg-white/15 lg:my-1 lg:mx-0 lg:h-px lg:w-8" />

        {loading ? (
          <span aria-label="Loading active subscriptions" className="grid h-9 w-9 flex-none place-items-center text-[10px] text-white/45">…</span>
        ) : subscriptions.length > 0 ? (
          <div aria-label="Active subscriptions" className="flex flex-none items-center gap-1 lg:max-h-[min(32dvh,280px)] lg:flex-col lg:overflow-y-auto lg:py-1">
            {subscriptions.map((subscription) => (
              <Link
                key={subscription.id}
                to="/app/subscriptions"
                aria-label={`${subscription.name} — active subscription`}
                title={subscription.name}
                className="grid h-9 w-9 flex-none place-items-center rounded-xl p-0.5 transition-transform hover:scale-105"
              >
                <SubscriptionLogo name={subscription.name} className="!h-8 !w-8 !rounded-[10px]" />
              </Link>
            ))}
          </div>
        ) : (
          <Link to="/app/subscriptions" title="Add your first subscription" aria-label="Add your first subscription" className="grid h-9 w-9 flex-none place-items-center rounded-xl border border-dashed border-white/25 text-lg text-white/60 hover:bg-white/10">
            +
          </Link>
        )}

        <span aria-hidden="true" className="mx-1 h-6 w-px flex-none bg-white/15 lg:my-1 lg:mx-0 lg:h-px lg:w-8" />

        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          aria-label="Sign out"
          title="Sign out"
          className="grid h-10 w-10 flex-none place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </nav>
    </div>
  )
}
