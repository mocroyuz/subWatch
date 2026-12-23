import { Link } from 'react-router-dom'

export function LogoMark({ className = 'h-6 w-12 object-cover object-center' }: { className?: string }) {
  return (
    <img
      src="/banana_logo.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className}
    />
  )
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-sm" aria-label="Banana Sub home">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight text-ink">Banana Sub</span>
    </Link>
  )
}
