import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { initials } from '../../lib/format'
import { Logo } from '../ui/Logo'
import { navSections } from './navigation'
import { AddSubscriptionButton } from '../dashboard/AddSubscriptionButton'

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
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[25px] border border-white/80 bg-white/65 shadow-[0_20px_55px_-35px_rgba(27,54,43,.35),inset_0_1px_0_rgba(255,255,255,.9)] backdrop-blur-2xl">
      <div className="flex h-[76px] shrink-0 items-center px-6">
        <Logo to="/app" />
      </div>

      <div className="mx-5 h-px bg-black/[.06]" />
      <div className="px-3 pt-4 [&>button]:w-full [&>button]:justify-center">
        <AddSubscriptionButton />
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {navSections.map((section) => (
          <div key={section.title} className="mt-7 first:mt-6">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-ink-3/80">{section.title}</p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-[13px] px-3 py-[10px] text-[13px] transition-all duration-200 ${
                        isActive
                          ? 'bg-[#203c30] font-semibold text-white shadow-[0_7px_18px_-10px_rgba(32,60,48,.8)]'
                          : 'text-ink-2 hover:bg-white/80 hover:text-ink'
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

      <div className="m-3 rounded-[17px] border border-white/80 bg-white/65 p-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#203c30] text-[11px] font-semibold text-white">
            {initials(user?.name ?? 'U')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-[11px] text-ink-3">{user?.email}</p>
          </div>
          <button type="button" onClick={handleLogout} aria-label="Log out" title="Log out" className="grid size-8 place-items-center rounded-full text-red-600 transition-colors duration-200 hover:bg-red-50 hover:text-red-700">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
