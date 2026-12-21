import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bell, CalendarClock, CreditCard, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AddSubscriptionButton } from '../../components/dashboard/AddSubscriptionButton'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { useAuth } from '../../context/AuthContext'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import type { TrackedSubscription } from '../../types'

const monthlyFactor: Record<TrackedSubscription['frequency'], number> = {
  weekly: 52 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
  one_time: 0,
}

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amount)
  } catch {
    return amount.toFixed(2) + ' ' + currency
  }
}

function dateLabel(value: string) {
  const date = new Date(value + 'T12:00:00')
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
}

export function DashboardPage() {
  const { user } = useAuth()
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    listTrackedSubscriptions()
      .then((items) => {
        if (active) setSubscriptions(items)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load your subscriptions.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.id])

  const activeSubscriptions = useMemo(
    () => subscriptions.filter((item) => item.status === 'active' || item.status === 'trial'),
    [subscriptions],
  )

  const totals = useMemo(() => {
    const byCurrency = new Map<string, number>()
    for (const item of activeSubscriptions) {
      byCurrency.set(item.currency, (byCurrency.get(item.currency) ?? 0) + item.amount * monthlyFactor[item.frequency])
    }
    return [...byCurrency.entries()].sort((a, b) => b[1] - a[1])
  }, [activeSubscriptions])

  const monthlyTotal = totals.map(([currency, amount]) => money(amount, currency)).join(' + ') || '—'
  const yearlyTotal = totals.map(([currency, amount]) => money(amount * 12, currency)).join(' + ') || '—'

  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    return activeSubscriptions
      .filter((item) => item.nextRenewal && item.nextRenewal >= today)
      .sort((a, b) => (a.nextRenewal ?? '').localeCompare(b.nextRenewal ?? ''))
      .slice(0, 5)
  }, [activeSubscriptions])

  const firstName = user?.firstName || user?.name.split(' ')[0] || ''
  const hour = new Date().getHours()
  const greeting = hour < 18 ? 'Good morning' : 'Good evening'
  const date = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

  return (
    <div className="space-y-6">
      <header className="mb-1 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            {firstName ? `${greeting}, ${firstName}` : 'Your overview'}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {date} · Here is a summary of your subscriptions and upcoming payments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/app/notifications"
            aria-label="Notifications"
            className="grid size-9 place-items-center rounded-md border border-line bg-white text-ink-2 shadow-xs hover:bg-sunken"
          >
            <Bell size={16} />
          </Link>
          <AddSubscriptionButton />
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Monthly spending" value={loading ? '…' : monthlyTotal} detail="Across active subscriptions" />
        <StatCard label="Yearly spending" value={loading ? '…' : yearlyTotal} detail="Projected over 12 months" />
        <StatCard label="Active subscriptions" value={loading ? '…' : String(activeSubscriptions.length)} detail="Currently being billed" />
        <StatCard
          label="Next renewal"
          value={loading ? '…' : upcoming[0]?.nextRenewal ? dateLabel(upcoming[0].nextRenewal) : 'None scheduled'}
          detail={upcoming[0]?.name ?? 'Add renewal dates to receive reminders'}
        />
      </div>

      <Panel
        title="Your subscriptions"
        description="Current prices saved to your account."
        action={{ label: 'View all', to: '/app/subscriptions' }}
        flush
      >
        {loading ? (
          <p className="px-5 py-5 text-sm text-ink-3">Loading your subscriptions…</p>
        ) : activeSubscriptions.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-3">No subscriptions yet. Add one to start tracking your recurring costs.</p>
        ) : (
          <ul className="divide-y divide-line">
            {activeSubscriptions.slice(0, 6).map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{item.name}</p>
                  <p className="text-xs capitalize text-ink-3">{item.frequency.replace('_', ' ')}</p>
                </div>
                <p className="shrink-0 text-[13px] font-semibold tabular-nums text-ink">
                  {money(item.amount, item.currency)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Upcoming payments" description="Your next scheduled renewals." flush>
          {loading ? (
            <p className="px-5 py-5 text-sm text-ink-3">Loading renewals…</p>
          ) : upcoming.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-3">No upcoming payments recorded. Add renewal dates to your subscriptions.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-ink-3">{dateLabel(item.nextRenewal!)}</p>
                  </div>
                  <p className="shrink-0 text-[13px] font-semibold tabular-nums text-ink">
                    {money(item.amount, item.currency)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line px-5 py-3">
            <Link to="/app/calendar" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-2 hover:text-ink">
              Open calendar <ArrowRight size={13} />
            </Link>
          </div>
        </Panel>

        <Panel title="Tools" description="Manage the services connected to your subscriptions.">
          <div className="space-y-3">
            <Link to="/app/price-tracker" className="flex items-center gap-3 border-b border-line pb-3 text-ink hover:text-ink-2">
              <TrendingUp className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">Price Tracker</span>
                <span className="block text-xs text-ink-3">Review payments and monitor price changes.</span>
              </span>
              <ArrowRight className="size-4 text-ink-3" />
            </Link>
            <Link to="/app/import" className="flex items-center gap-3 border-b border-line pb-3 text-ink hover:text-ink-2">
              <CreditCard className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">Bank Import</span>
                <span className="block text-xs text-ink-3">Import transactions and detect recurring payments.</span>
              </span>
              <ArrowRight className="size-4 text-ink-3" />
            </Link>
            <Link to="/app/cancellation-assistant" className="flex items-center gap-3 text-ink hover:text-ink-2">
              <CalendarClock className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">Cancellation Assistant</span>
                <span className="block text-xs text-ink-3">Find official cancellation instructions.</span>
              </span>
              <ArrowRight className="size-4 text-ink-3" />
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  )
}
