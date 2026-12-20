import { formatCurrency, formatDate } from '../../lib/format'
import type { PriceChange } from '../../types'
import { ServiceLogo } from '../ui/ServiceLogo'

export function PriceChangeList({ changes }: { changes: PriceChange[] }) {
  return (
    <ul className="divide-y divide-line">
      {changes.map((change) => {
        const diff = change.newPrice - change.oldPrice
        return (
          <li key={change.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <ServiceLogo name={change.service} color={change.brandColor} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{change.service}</p>
              <p className="text-xs text-ink-3">{formatDate(change.date)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm tabular-nums text-ink">
                <span className="text-ink-3 line-through">{formatCurrency(change.oldPrice)}</span>{' '}
                {formatCurrency(change.newPrice)}
              </p>
              <p className="text-xs font-medium tabular-nums text-warn">+{formatCurrency(diff)} / month</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
