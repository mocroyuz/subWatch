import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useText } from '../tools/kit'
import { buttonStyles } from '../ui/buttonStyles'
import { Logo } from '../ui/Logo'

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { isAuthenticated } = useAuth()
  const { text } = useText()
  const links = [{ label: text('Features', 'Fonctionnalités'), href: '/features' }, ...(text('en', 'fr') === 'fr' ? [{ label: 'Blog', href: '/blog' }] : []), { label: text('Help', 'Aide'), href: '/help' }]

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-none">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-10 lg:-ml-2 xl:-ml-10">
          <Logo />
          <nav aria-label={text('Main', 'Principale')} className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="rounded-md px-3 py-1.5 text-[13.5px] text-ink-2 hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <Link to="/app" className={buttonStyles('primary', 'sm')}>
              {text('Open app', 'Ouvrir l’app')}
            </Link>
          ) : (
            <>
              <Link to="/login" className={buttonStyles('ghost', 'sm')}>
                {text('Log in', 'Connexion')}
              </Link>
              <Link to="/signup" className={buttonStyles('primary', 'sm')}>
                {text('Get started', 'Commencer')}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? text('Close menu', 'Fermer le menu') : text('Open menu', 'Ouvrir le menu')}
          className="-mr-3 grid size-11 place-items-center rounded-md text-ink-2 hover:bg-sunken md:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-canvas px-4 pb-4 pt-2 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-md px-2 text-[15px] text-ink-2 hover:bg-surface hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {isAuthenticated ? (
            <div className="mt-3">
              <Link to="/app" className={`${buttonStyles('primary', 'md')} w-full`}>
                {text('Open app', 'Ouvrir l’app')}
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to="/login" className={buttonStyles('secondary', 'md')}>
                {text('Log in', 'Connexion')}
              </Link>
              <Link to="/signup" className={buttonStyles('primary', 'md')}>
                {text('Get started', 'Commencer')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
