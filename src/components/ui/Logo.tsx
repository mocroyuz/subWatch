import { Link } from 'react-router-dom'

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center rounded-sm" aria-label="Banana Sub home">
      <span className="text-[17px] font-semibold tracking-tight text-ink">Banana Sub</span>
    </Link>
  )
}
