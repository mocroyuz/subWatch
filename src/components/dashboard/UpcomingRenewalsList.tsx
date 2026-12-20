import { formatCurrency, formatDate, formatRelativeDays } from '../../lib/format'
import type { Subscription } from '../../types'
import { ServiceLogo } from '../ui/ServiceLogo'

export function UpcomingRenewalsList({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <ul className="divide-y divide-line">
      {subscriptions.map((sub) => (
        <li key={sub.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
          <ServiceLogo name={sub.name} color={sub.brandColor} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{sub.name}</p>
            <p className="text-xs text-ink-3">
              {formatRelativeDays(sub.nextRenewal)} · {formatDate(sub.nextRenewal)}
            </p>
          </div>
          <p className="text-sm font-medium tabular-nums text-ink">{formatCurrency(sub.price)}</p>
        </li>
      ))}
    </ul>
  )
}
