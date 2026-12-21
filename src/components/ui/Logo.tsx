import { Link } from 'react-router-dom'

export function LogoMark({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1f2328" />
      <circle cx="16" cy="16" r="7" fill="none" stroke="#fff" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="2.4" fill="#4ade80" />
    </svg>
  )
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-sm" aria-label="SubWatch home">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight text-ink">SubWatch</span>
    </Link>
  )
}
