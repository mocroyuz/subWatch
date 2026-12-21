import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bell, CalendarClock, CircleDollarSign, CreditCard, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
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
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(value + 'T12:00:00'))
}

export function DashboardPage() {
  const { user } = useAuth()
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    listTrackedSubscriptions()
      .then((items) => { if (active) setSubscriptions(items) })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load your subscriptions.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user?.id])

  const active = useMemo(
    () => subscriptions.filter((item) => item.status === 'active' || item.status === 'trial'),
    [subscriptions],
  )
  const totals = useMemo(() => {
    const byCurrency = new Map<string, number>()
    for (const item of active) {
      byCurrency.set(item.currency, (byCurrency.get(item.currency) ?? 0) + item.amount * monthlyFactor[item.frequency])
    }
    return [...byCurrency.entries()].sort((a, b) => b[1] - a[1])
  }, [active])
  const monthlyTotal = totals.map(([currency, amount]) => money(amount, currency)).join(' + ') || '—'
  const yearlyTotal = totals.map(([currency, amount]) => money(amount * 12, currency)).join(' + ') || '—'
  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    return active
      .filter((item) => item.nextRenewal && item.nextRenewal >= today)
      .sort((a, b) => (a.nextRenewal ?? '').localeCompare(b.nextRenewal ?? ''))
      .slice(0, 5)
  }, [active])
  const firstName = user?.firstName || user?.name.split(' ')[0] || ''
  const greetingHour = new Date().getHours()
  const greeting = greetingHour < 18 ? 'Good morning' : 'Good evening'

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-ink-3">
            {new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
          </p>
          <h1 className="text-[30px] font-semibold tracking-[-.045em] text-ink sm:text-[38px]">
            {firstName ? greeting + ', ' + firstName : 'Your overview'}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-2 sm:text-[15px]">
            Your subscriptions, recurring costs and upcoming payments — using your saved account data.
          </p>
        </div>
        <Link to="/app/notifications" aria-label="Notifications" className="relative grid size-11 place-items-center self-start rounded-full border border-white/80 bg-white/65 text-ink-2 shadow-sm backdrop-blur-xl transition hover:bg-white">
          <Bell size={18} />
        </Link>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="dashboard-stat dashboard-stat-dark">
          <div className="flex items-center justify-between">
            <span className="text-sm text-white/70">Monthly spending</span>
            <span className="grid size-9 place-items-center rounded-full bg-white/10"><CircleDollarSign size={17} /></span>
          </div>
          <p className="mt-5 text-[26px] font-semibold tracking-[-.04em]">{loading ? '…' : monthlyTotal}</p>
          <p className="mt-1 text-xs text-white/65">Across {loading ? '…' : active.length} active subscriptions</p>
        </article>
        <article className="dashboard-stat">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-3">Yearly projection</span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e7eee8] text-[#2f6b4f]"><TrendingUp size={17} /></span>
          </div>
          <p className="mt-5 text-[24px] font-semibold tracking-[-.04em] text-ink">{loading ? '…' : yearlyTotal}</p>
          <p className="mt-1 text-xs text-ink-3">Based on saved billing cycles</p>
        </article>
        <article className="dashboard-stat">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-3">Active subscriptions</span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e8edf2] text-[#42627a]"><CreditCard size={17} /></span>
          </div>
          <p className="mt-5 text-[30px] font-semibold tracking-[-.04em] text-ink">{loading ? '…' : active.length}</p>
          <Link to="/app/subscriptions" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-2 hover:text-ink">Manage subscriptions <ArrowRight size={13} /></Link>
        </article>
        <article className="dashboard-stat dashboard-stat-sage">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#315b46]/75">Next renewal</span>
            <span className="grid size-9 place-items-center rounded-full bg-white/55 text-[#2f6b4f]"><CalendarClock size={17} /></span>
          </div>
          <p className="mt-5 text-[22px] font-semibold tracking-[-.04em] text-[#234a3a]">{loading ? '…' : upcoming[0]?.nextRenewal ? dateLabel(upcoming[0].nextRenewal) : 'None scheduled'}</p>
          <p className="mt-1 text-xs text-[#315b46]/75">{upcoming[0]?.name ?? 'Add a renewal date to receive reminders'}</p>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
        <article className="dashboard-panel overflow-hidden">
          <div className="flex items-center justify-between px-5 py-5 sm:px-6">
            <div>
              <p className="text-sm font-semibold text-ink">Your subscriptions</p>
              <p className="mt-1 text-xs text-ink-3">Current prices saved to your account</p>
            </div>
            <Link to="/app/subscriptions" className="text-xs font-semibold text-ink-2 hover:text-ink">View all <ArrowRight size={13} className="ml-1 inline" /></Link>
          </div>
          {loading ? <p className="px-5 pb-6 text-sm text-ink-3">Loading your subscriptions…</p> : active.length === 0 ? (
            <div className="px-5 pb-8 text-sm text-ink-3">No subscriptions yet. Add one to start tracking your recurring costs.</div>
          ) : (
            <ul className="divide-y divide-black/[.06]">
              {active.slice(0, 6).map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                  <SubscriptionLogo name={item.name} className="!h-9 !w-9 !rounded-[11px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-ink-3">{item.frequency.replace('_', ' ')}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{money(item.amount, item.currency)}</p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="dashboard-panel overflow-hidden">
          <div className="flex items-center justify-between px-5 py-5 sm:px-6">
            <div>
              <p className="text-sm font-semibold text-ink">Upcoming payments</p>
              <p className="mt-1 text-xs text-ink-3">Next scheduled renewals</p>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-[#e7eee8] text-[#2f6b4f]"><CalendarClock size={17} /></span>
          </div>
          {loading ? <p className="px-5 pb-6 text-sm text-ink-3">Loading renewals…</p> : upcoming.length === 0 ? (
            <p className="px-5 pb-8 text-sm text-ink-3">No upcoming payments recorded. Add renewal dates to your subscriptions.</p>
          ) : (
            <ul className="divide-y divide-black/[.06]">
              {upcoming.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                  <SubscriptionLogo name={item.name} className="!h-9 !w-9 !rounded-[11px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-ink-3">{dateLabel(item.nextRenewal!)}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{money(item.amount, item.currency)}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-black/[.06] px-5 py-3 sm:px-6">
            <Link to="/app/calendar" className="text-xs font-semibold text-ink-2 hover:text-ink">Open calendar <ArrowRight size={13} className="ml-1 inline" /></Link>
          </div>
        </article>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link to="/app/price-tracker" className="dashboard-panel flex items-center gap-4 p-5 transition hover:-translate-y-0.5">
          <span className="grid size-11 place-items-center rounded-2xl bg-[#e7eee8] text-[#2f6b4f]"><TrendingUp size={20} /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">Price Tracker</span><span className="mt-1 block text-xs text-ink-3">Review payments from the previous month and track price changes.</span></span>
          <ArrowRight size={16} className="text-ink-3" />
        </Link>
        <Link to="/app/cancellation-assistant" className="dashboard-panel flex items-center gap-4 p-5 transition hover:-translate-y-0.5">
          <span className="grid size-11 place-items-center rounded-2xl bg-[#e7eee8] text-[#2f6b4f]"><ArrowRight size={20} /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">Cancellation Assistant</span><span className="mt-1 block text-xs text-ink-3">Find the official cancellation instructions for your services.</span></span>
          <ArrowRight size={16} className="text-ink-3" />
        </Link>
      </section>
    </div>
  )
}
