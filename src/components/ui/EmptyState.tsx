import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <span className="mb-3 inline-flex size-9 items-center justify-center rounded-md border border-line bg-canvas text-ink-2 shadow-xs">
        <Icon className="size-4" />
      </span>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-ink-2">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
