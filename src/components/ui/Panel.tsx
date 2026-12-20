import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface PanelProps {
  title?: string
  description?: string
  action?: { label: string; to: string }
  children: ReactNode
  className?: string
  flush?: boolean
}

export function Panel({ title, description, action, children, className = '', flush = false }: PanelProps) {
  return (
    <section className={`rounded-lg border border-line bg-canvas shadow-xs ${className}`}>
      {title && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-ink-3">{description}</p>}
          </div>
          {action && (
            <Link to={action.to} className="shrink-0 text-[13px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline">
              {action.label}
            </Link>
          )}
        </header>
      )}
      <div className={flush ? '' : 'p-4 sm:p-5'}>{children}</div>
    </section>
  )
}
