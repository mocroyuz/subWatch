import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAccess } from '../../context/AccessContext'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { canOpen } from '../../lib/access'
import { initials } from '../../lib/format'
import { Logo } from '../ui/Logo'
import { navSections } from './navigation'

interface SidebarProps {
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { user, logout } = useAuth()
  const { language } = useLanguage()
  const fr = language === "fr"
  const access = useAccess()
  const sections = navSections
    .map((section) => ({ ...section, items: section.items.filter((item) => access.status !== 'plan' || canOpen(access.access, item.to)) }))
    .filter((section) => section.items.length > 0)
  const navigate = useNavigate()
  const profileRef = useRef<HTMLDivElement>(null)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    if (!profileMenuOpen) return

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !profileRef.current?.contains(event.target)) {
        setProfileMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [profileMenuOpen])

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    setProfileMenuOpen(false)
    onNavigate?.()
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="app-sidebar flex h-full w-full flex-col border-r border-line bg-white">
      <div className="flex h-[62px] shrink-0 items-center border-b border-line px-5">
        <Logo to="/app" />
      </div>

      <nav aria-label={fr ? "Navigation principale" : "Main"} className="flex-1 overflow-y-auto px-3 pb-5">
        {sections.map((section) => (
          <div key={section.title} className="mt-6 first:mt-4">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-ink-3">{fr ? ({ Overview: "Vue d’ensemble", Intelligence: "Intelligence", "Pro tools": "Outils Pro", Settings: "Paramètres" } as const)[section.title as "Overview" | "Intelligence" | "Pro tools" | "Settings"] : section.title}</p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                        isActive
                          ? 'bg-brand font-semibold text-ink shadow-sm'
                          : 'text-ink-2 hover:bg-[#f2f2f2] hover:text-ink'
                      }`
                    }
                  >
                    <item.icon className="size-[17px] shrink-0" strokeWidth={1.8} />
                    {fr ? ({ Dashboard: "Tableau de bord", "My Subscriptions": "Mes abonnements", Calendar: "Calendrier", "Bank Import": "Import bancaire", Bills: "Factures", "Family Sharing": "Partage familial", Alternatives: "Alternatives", Savings: "Économies", "Cancellation Assistant": "Assistant de résiliation", Analytics: "Analyses", "Verified Cancellation": "Résiliation vérifiée", "Cost per Use": "Coût par utilisation", "Rotation Planner": "Planificateur de rotation", "Split Costs": "Partage des coûts", "Savings Report": "Rapport d’économies", Notifications: "Notifications", Settings: "Paramètres" } as const)[item.label as "Dashboard" | "My Subscriptions" | "Calendar" | "Bank Import" | "Bills" | "Family Sharing" | "Alternatives" | "Savings" | "Cancellation Assistant" | "Analytics" | "Verified Cancellation" | "Cost per Use" | "Rotation Planner" | "Split Costs" | "Savings Report" | "Notifications" | "Settings"] : item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line bg-[#fbfbfb] p-3.5">
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((open) => !open)}
            aria-label={fr ? "Ouvrir le menu du profil" : "Open profile menu"}
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            className="flex w-full items-center gap-2.5 rounded-xl px-1 py-1 text-left transition-colors duration-200 hover:bg-[#f0f0f0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white"
            >
              {initials(user?.name ?? 'U')}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{user?.name}</span>
              <span className="block truncate text-xs text-ink-3">{user?.email}</span>
            </span>
          </button>

          {profileMenuOpen && (
            <div
              role="menu"
              aria-label={fr ? "Actions du profil" : "Profile actions"}
              className="absolute bottom-[calc(100%+9px)] left-0 right-0 z-40 overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.12)]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-semibold text-ink-2 transition-colors duration-200 hover:bg-[#f2f2f2] hover:text-ink disabled:cursor-wait disabled:opacity-50"
              >
                <LogOut className="size-4 shrink-0" />
                {loggingOut ? (fr ? 'Déconnexion…' : 'Signing out…') : (fr ? 'Se déconnecter' : 'Sign out')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
