import { formatCurrency } from '../../lib/format'
import type { SavingsOpportunity } from '../../types'
import { ServiceLogo } from '../ui/ServiceLogo'

export function SavingsList({ opportunities }: { opportunities: SavingsOpportunity[] }) {
  return (
    <ul className="divide-y divide-line">
      {opportunities.map((item) => (
        <li key={item.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
          <ServiceLogo name={item.service} color={item.brandColor} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink">{item.service}</p>
            <p className="text-[13px] text-ink-2">
              {item.currentPlan} ({formatCurrency(item.currentPrice)}) → {item.suggestedPlan} (
              {formatCurrency(item.suggestedPrice)})
            </p>
            <p className="mt-0.5 text-xs text-ink-3">{item.note}</p>
          </div>
          <p className="shrink-0 text-sm font-medium tabular-nums text-accent">
            −{formatCurrency(item.currentPrice - item.suggestedPrice)}
            <span className="block text-right text-xs font-normal text-ink-3">per month</span>
          </p>
        </li>
      ))}
    </ul>
  )
}
