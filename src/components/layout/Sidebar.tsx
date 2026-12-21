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

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-full w-60 flex-col border-r border-line bg-white">
      <div className="flex h-14 shrink-0 items-center border-b border-line px-5">
        <Logo to="/app" />
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
        {navSections.map((section) => (
          <div key={section.title} className="mt-5 first:mt-2">
            <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-3">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13.5px] transition-colors ${
                        isActive
                          ? 'bg-sunken font-medium text-ink shadow-xs ring-1 ring-line'
                          : 'text-ink-2 hover:bg-sunken hover:text-ink'
                      }`
                    }
                  >
                    <item.icon className="size-4 shrink-0" strokeWidth={1.75} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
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
            className="rounded-md p-1.5 text-ink-3 hover:bg-sunken hover:text-red-700"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
