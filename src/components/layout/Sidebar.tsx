import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { initials } from '../../lib/format'
import { Logo } from '../ui/Logo'
import { navSections } from './navigation'

interface SidebarProps {
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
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

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-5">
        {navSections.map((section) => (
          <div key={section.title} className="mt-6 first:mt-4">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-ink-3">{section.title}</p>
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
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line bg-[#fbfbfb] p-3.5">
        <div className="flex items-center gap-2.5 px-1">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white"
          >
            {initials(user?.name ?? 'U')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
            <p className="truncate text-xs text-ink-3">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            disabled={loggingOut}
            className="rounded-lg p-2 text-ink-3 transition-colors hover:bg-sunken hover:text-ink disabled:cursor-wait disabled:opacity-40"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
