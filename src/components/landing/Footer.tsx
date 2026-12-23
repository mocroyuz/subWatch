import { Link } from 'react-router-dom'
import { Logo } from '../ui/Logo'

const hashLinks = [
  { label: 'Product', href: '/#product' },
  { label: 'Pricing', href: '/#pricing' },
]

const pageLinks = [
  { label: 'Features', to: '/features' },
  { label: 'About', to: '/about' },
  { label: 'Help & Support', to: '/help' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Service', to: '/terms' },
  { label: 'Terms of Sale', to: '/sales-terms' },
  { label: 'Legal notice', to: '/legal-notice' },
  { label: 'Cancel your contract', to: '/cancel-subscription' },
  { label: 'Withdraw from contract', to: '/withdraw' },
]

const year = new Date().getFullYear()
const linkClass = 'text-[13px] text-ink-2 hover:text-ink'

export function Footer() {
  return (
    <footer className="bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-[13px] text-ink-3">Subscription management and price monitoring.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-16 gap-y-2 sm:grid-cols-3 md:gap-x-12">
            {hashLinks.map((link) => (
              <a key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </a>
            ))}
            {pageLinks.map((link) => (
              <Link key={link.to} to={link.to} className={linkClass}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-10 border-t border-line pt-6 text-xs text-ink-3">
          © {year} Banana Sub. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
