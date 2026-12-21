import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { buttonStyles } from '../ui/buttonStyles'
import { Logo } from '../ui/Logo'

const links = [
  { label: 'Product', href: '/#product' },
  { label: 'Features', href: '/features' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/#pricing' },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-none">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-10">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-1.5 text-[13.5px] text-ink-2 hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <Link to="/app" className={buttonStyles('primary', 'sm')}>
              Open app
            </Link>
          ) : (
            <>
              <Link to="/login" className={buttonStyles('ghost', 'sm')}>
                Login
              </Link>
              <Link to="/signup" className={buttonStyles('primary', 'sm')}>
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="-mr-2 rounded-md p-2 text-ink-2 hover:bg-sunken md:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-canvas px-4 pb-4 pt-2 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-2.5 text-sm text-ink-2 hover:bg-surface hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>
          {isAuthenticated ? (
            <div className="mt-3">
              <Link to="/app" className={`${buttonStyles('primary', 'md')} w-full`}>
                Open app
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to="/login" className={buttonStyles('secondary', 'md')}>
                Login
              </Link>
              <Link to="/signup" className={buttonStyles('primary', 'md')}>
                Get started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
