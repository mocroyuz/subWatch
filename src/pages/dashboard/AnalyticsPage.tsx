import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { monthlySpending } from '../../data/mock'
import { formatCurrency, toMonthly } from '../../lib/format'

export function AnalyticsPage() {
  const { subscriptions, monthlyTotal } = useSubscriptions()

  const byCategory = Object.entries(
    subscriptions
      .filter((s) => s.status !== 'cancelled')
      .reduce<Record<string, number>>((acc, s) => {
        acc[s.category] = (acc[s.category] ?? 0) + toMonthly(s.price, s.frequency)
        return acc
      }, {}),
  ).sort((a, b) => b[1] - a[1])

  const peak = Math.max(...monthlySpending.map((m) => m.amount))

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Understand where your subscription spending goes and how it changes over time."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Spending by category" description="Monthly equivalent">
          <ul className="space-y-4">
            {byCategory.map(([category, amount]) => (
              <li key={category}>
                <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
                  <span className="text-ink">{category}</span>
                  <span className="tabular-nums text-ink-2">
                    {formatCurrency(amount)} · {Math.round((amount / monthlyTotal) * 100)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-sunken">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${(amount / monthlyTotal) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Monthly spending" description="Last 6 months">
          <div className="flex h-44 items-end gap-3" role="img" aria-label="Bar chart of monthly subscription spending">
            {monthlySpending.map((month) => (
              <div key={month.label} className="flex h-full flex-1 flex-col justify-end text-center">
                <span className="mb-1 text-[11px] tabular-nums text-ink-3">{Math.round(month.amount)}</span>
                <div className="rounded-t-sm bg-ink" style={{ height: `${(month.amount / peak) * 80}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-3 border-t border-line pt-2">
            {monthlySpending.map((month) => (
              <span key={month.label} className="flex-1 text-center text-xs text-ink-3">
                {month.label}
              </span>
            ))}
          </div>
        </Panel>
      </div>
    </>
  )
}
