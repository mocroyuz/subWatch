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
    <section className={`min-w-0 rounded-[18px] border border-[#e6e6e6] bg-white shadow-[0_8px_28px_-24px_rgba(0,0,0,.35)] ${className}`}>
      {title && (
        <header className="flex items-start justify-between gap-4 border-b border-[#ededed] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-.02em] text-ink">{title}</h2>
            {description && <p className="mt-1 max-w-2xl text-[12px] leading-5 text-ink-3">{description}</p>}
          </div>
          {action && (
            <Link to={action.to} className="shrink-0 text-[13px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline">
              {action.label}
            </Link>
          )}
        </header>
      )}
      <div className={flush ? '' : 'p-5 sm:p-6'}>{children}</div>
    </section>
  )
}
