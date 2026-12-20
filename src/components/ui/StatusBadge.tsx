import type { SubscriptionStatus } from '../../types'

const config: Record<SubscriptionStatus, { label: string; dot: string; text: string }> = {
  active: { label: 'Active', dot: 'bg-accent', text: 'text-accent' },
  'price-increase': { label: 'Price increase', dot: 'bg-warn', text: 'text-warn' },
  trial: { label: 'Trial', dot: 'bg-ink-3', text: 'text-ink-2' },
  cancelled: { label: 'Cancelled', dot: 'bg-line-strong', text: 'text-ink-3' },
}

export function StatusBadge({ status }: { status: SubscriptionStatus }) {
  const { label, dot, text } = config[status]
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${text}`}>
      <span className={`size-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  )
}
