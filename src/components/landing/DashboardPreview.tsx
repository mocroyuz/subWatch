import { SubscriptionTable } from '../dashboard/SubscriptionTable'
import { StatCard } from '../ui/StatCard'
import { initialSubscriptions } from '../../data/mock'
import { formatCurrency, toMonthly } from '../../lib/format'
import { LogoMark } from '../ui/Logo'

/** Static, non-interactive rendering of the real dashboard components with mock data. */
export function DashboardPreview() {
  const monthly = initialSubscriptions.reduce((sum, s) => sum + toMonthly(s.price, s.frequency), 0)

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none mx-auto max-w-5xl select-none overflow-hidden rounded-lg border border-line-strong bg-canvas shadow-md"
    >
      <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2.5">
        <LogoMark className="h-3.5 w-auto" />
        <span className="text-xs font-medium text-ink-2">Banana Sub</span>
        <span className="text-xs text-ink-3">/ Dashboard</span>
      </div>
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Monthly spending" value={formatCurrency(monthly)} />
          <StatCard label="Yearly spending" value={formatCurrency(monthly * 12)} />
          <StatCard label="Active subscriptions" value={String(initialSubscriptions.length)} />
          <StatCard label="Potential savings" value="€31.00/mo" tone="positive" />
        </div>
        <div className="mt-4 overflow-hidden rounded-lg border border-line">
          <SubscriptionTable subscriptions={initialSubscriptions} />
        </div>
      </div>
    </div>
  )
}
