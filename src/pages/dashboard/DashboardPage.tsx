import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bell, CalendarClock, CircleDollarSign, CreditCard, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AddSubscriptionButton } from '../../components/dashboard/AddSubscriptionButton'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { features } from '../../components/landing/Features'
import { DashboardDock } from '../../components/layout/DashboardDock'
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

const featureCards = [
  { label: 'AI INTEGRATION', image: '/features/mcp.webp', position: 'object-[28%_center]' },
  { label: 'TEAM WORKSPACE', image: '/features/team.webp', position: 'object-[28%_center]' },
  { label: 'PRICE MONITORING', image: '/features/prices.webp', position: 'object-[28%_center]' },
  { label: 'RENEWAL ALERTS', image: '/features/alerts.webp', position: 'object-[28%_center]' },
]

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount)
  } catch {
    return amount.toFixed(2) + ' ' + currency
  }
}

function dateLabel(value: string) {
  const date = new Date(value + 'T12:00:00')
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
}

function localIsoDate(date: Date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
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
    const today = localIsoDate(new Date())
    return active
      .filter((item) => item.nextRenewal && item.nextRenewal >= today)
      .sort((a, b) => (a.nextRenewal ?? '').localeCompare(b.nextRenewal ?? ''))
      .slice(0, 5)
  }, [active])

  const upcomingThisWeek = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const limit = new Date(today)
    limit.setDate(limit.getDate() + 7)
    const from = localIsoDate(today)
    const to = localIsoDate(limit)
    return active.filter((item) => item.nextRenewal && item.nextRenewal >= from && item.nextRenewal <= to)
  }, [active])

  const forecastGroups = useMemo(() => {
    const grouped = new Map<string, { name: string; monthlyAmount: number }[]>()
    for (const item of active) {
      const monthlyAmount = item.amount * monthlyFactor[item.frequency]
      if (monthlyAmount <= 0) continue
      grouped.set(item.currency, [
        ...(grouped.get(item.currency) ?? []),
        { name: item.name, monthlyAmount },
      ])
    }
    return [...grouped.entries()]
      .map(([currency, entries]) => {
        const monthlyTotal = entries.reduce((sum, entry) => sum + entry.monthlyAmount, 0)
        return {
          currency,
          entries: entries.sort((a, b) => b.monthlyAmount - a.monthlyAmount).slice(0, 5),
          max: Math.max(...entries.map((entry) => entry.monthlyAmount), 1),
          monthlyTotal,
          projection: Array.from({ length: 12 }, (_, index) => monthlyTotal * (index + 1)),
        }
      })
      .sort((a, b) => b.monthlyTotal - a.monthlyTotal)
  }, [active])

  const firstName = user?.firstName || user?.name.split(' ')[0] || ''
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const date = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

  return (
    <div className="min-h-screen bg-[#f7f7f7] text-ink">
      <DashboardDock subscriptions={active} loading={loading} />
      <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:pl-28 lg:pr-10 xl:py-10">
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[.16em] text-ink-3">{date}</p>
          <h1 className="text-[28px] font-semibold tracking-[-.045em] text-ink sm:text-[34px]">
            {firstName ? greeting + ', ' + firstName : 'Your overview'}
          </h1>
          <p className="mt-1.5 text-sm text-ink-2">Your subscriptions, recurring costs and upcoming payments.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/app/notifications"
            aria-label="Notifications"
            className="grid size-10 place-items-center rounded-md border border-line bg-white text-ink-2 shadow-xs transition-colors hover:bg-sunken"
          >
            <Bell size={17} />
          </Link>
          <AddSubscriptionButton />
        </div>
      </header>

      <nav aria-label="Main pages" className="flex items-center gap-1 overflow-x-auto border-y border-[#e7e7e7] py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[
          { label: 'Price Tracker', to: '/app/price-tracker' },
          { label: 'Subscriptions', to: '/app/subscriptions' },
          { label: 'Price History', to: '/app/price-history' },
          { label: 'Analytics', to: '/app/analytics' },
          { label: 'Notifications', to: '/app/notifications' },
        ].map((item) => (
          <Link key={item.to} to={item.to} className="whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-medium text-ink-2 transition-colors hover:bg-[#ededed] hover:text-ink">
            {item.label}
          </Link>
        ))}
      </nav>

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Subscription overview">
        <article className="dashboard-stat dashboard-stat-dark">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-white/65">Monthly spending</span>
            <span className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/[.06]"><CircleDollarSign size={16} /></span>
          </div>
          <p className="mt-4 text-[23px] font-semibold tracking-[-.04em] tabular-nums">{loading ? '…' : monthlyTotal}</p>
          <p className="mt-1 text-[11px] text-white/55">Across {loading ? '…' : active.length} active subscriptions</p>
        </article>

        <article className="dashboard-stat">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-ink-3">Active subscriptions</span>
            <span className="grid size-8 place-items-center rounded-full border border-line bg-sunken text-ink-2"><CreditCard size={16} /></span>
          </div>
          <p className="mt-4 text-[25px] font-semibold tracking-[-.04em] tabular-nums text-ink">{loading ? '…' : active.length}</p>
          <Link to="/app/subscriptions" className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-ink-2 hover:text-ink">
            Manage subscriptions <ArrowRight size={12} />
          </Link>
        </article>

        <article className="dashboard-stat">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-ink-3">Upcoming payments</span>
            <span className="grid size-8 place-items-center rounded-full border border-line bg-sunken text-ink-2"><CalendarClock size={16} /></span>
          </div>
          <p className="mt-4 text-[25px] font-semibold tracking-[-.04em] tabular-nums text-ink">{loading ? '…' : upcomingThisWeek.length}</p>
          <p className="mt-1 text-[11px] text-ink-3">Due in the next 7 days</p>
        </article>

        <article className="dashboard-stat dashboard-stat-sage">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-ink-2">Yearly projection</span>
            <span className="grid size-8 place-items-center rounded-full border border-line bg-white text-ink-2"><TrendingUp size={16} /></span>
          </div>
          <p className="mt-4 text-[23px] font-semibold tracking-[-.04em] tabular-nums text-ink">{loading ? '…' : yearlyTotal}</p>
          <p className="mt-1 text-[11px] text-ink-3">Based on current billing cycles</p>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]">
        <article className="dashboard-panel flex min-w-0 flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold tracking-tight text-ink">Active subscriptions</h2>
              <p className="mt-0.5 text-[11px] text-ink-3">{loading ? 'Loading…' : active.length + ' active'}</p>
            </div>
            <Link to="/app/subscriptions" aria-label="View all subscriptions" className="grid size-8 place-items-center rounded-full border border-line text-ink-2 transition-colors hover:bg-sunken hover:text-ink">
              <ArrowRight size={14} />
            </Link>
          </div>
          {loading ? (
            <p className="px-4 py-6 text-[12px] text-ink-3 sm:px-5">Loading your subscriptions…</p>
          ) : active.length === 0 ? (
            <div className="flex flex-1 flex-col items-start justify-center px-4 py-7 sm:px-5">
              <p className="text-[12px] font-semibold text-ink">No active subscriptions</p>
              <p className="mt-1 text-[11px] text-ink-3">Add a service to start tracking recurring costs.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {active.slice(0, 5).map((item) => (
                <li key={item.id} className="flex min-w-0 items-center gap-2.5 px-4 py-3 sm:px-5">
                  <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold text-ink">{item.name}</span>
                    <span className="mt-0.5 block truncate text-[10px] capitalize text-ink-3">{item.frequency.replace('_', ' ')}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-ink">{money(item.amount, item.currency)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto border-t border-line px-4 py-3 sm:px-5">
            <Link to="/app/subscriptions" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-2 hover:text-ink">
              View all subscriptions <ArrowRight size={12} />
            </Link>
          </div>
        </article>

        <article className="dashboard-panel min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-[14px] font-semibold tracking-tight text-ink">Spending forecast</h2>
              <p className="mt-0.5 text-[11px] text-ink-3">Monthly equivalent based on saved billing cycles</p>
            </div>
            <span className="grid size-8 place-items-center rounded-full border border-line bg-sunken text-ink-2"><TrendingUp size={15} /></span>
          </div>
          {loading ? (
            <p className="px-4 py-6 text-[12px] text-ink-3 sm:px-5">Calculating your recurring spend…</p>
          ) : forecastGroups.length === 0 ? (
            <p className="px-4 py-7 text-[12px] text-ink-3 sm:px-5">Add a subscription with a price and billing cycle to see your forecast.</p>
          ) : (
            <div className="space-y-6 px-4 py-4 sm:px-5">
              {forecastGroups.map((group) => {
                const maxValue = Math.max(...group.projection, 1)
                const x = (index: number) => 42 + (index / 11) * 630
                const y = (value: number) => 190 - (value / maxValue) * 158
                const line = group.projection.map((value, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(value)}`).join(' ')
                const area = `${line} L ${x(11)} 190 L ${x(0)} 190 Z`
                const axisLabels = Array.from({ length: 4 }, (_, index) => maxValue * (index / 3))
                return (
                  <div key={group.currency}>
                    <div className="mb-2 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-ink-3">{group.currency}</p>
                        <p className="mt-1 text-[23px] font-semibold tracking-[-.04em] tabular-nums text-ink">{money(group.monthlyTotal * 12, group.currency)}</p>
                        <p className="text-[10px] text-ink-3">Projected over 12 months</p>
                      </div>
                      <p className="shrink-0 text-right text-[11px] text-ink-3">{money(group.monthlyTotal, group.currency)}<span className="block">per month</span></p>
                    </div>
                    <div className="w-full">
                      <svg viewBox="0 0 700 224" role="img" aria-label={`12-month cumulative spending forecast in ${group.currency}`} className="block h-auto w-full overflow-visible">
                        {axisLabels.map((value, index) => {
                          const gridY = 190 - (index / 3) * 158
                          return (
                            <g key={index}>
                              <line x1="42" x2="672" y1={gridY} y2={gridY} stroke="#e8e8e8" strokeDasharray="3 5" />
                              <text x="34" y={gridY + 3} textAnchor="end" fill="#969696" fontSize="9">{Math.round(value).toLocaleString('en-GB')}</text>
                            </g>
                          )
                        })}
                        <path d={area} fill="#171717" fillOpacity=".08" />
                        <path d={line} fill="none" stroke="#171717" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        {group.projection.map((value, index) => (
                          <g key={index}>
                            <circle cx={x(index)} cy={y(value)} r={index === 11 ? 5 : 3.2} fill="#171717" />
                            <text x={x(index)} y="211" textAnchor="middle" fill="#969696" fontSize="9">{new Date(new Date().getFullYear(), new Date().getMonth() + index, 1).toLocaleDateString('en-GB', { month: 'short' })}</text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="border-t border-line px-4 py-3 sm:px-5">
            <p className="text-[10px] text-ink-3">Different currencies are shown separately and are not converted.</p>
          </div>
        </article>
      </section>

      <section className="dashboard-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-[14px] font-semibold tracking-tight text-ink">Upcoming payments</h2>
            <p className="mt-0.5 text-[11px] text-ink-3">Your next scheduled renewals</p>
          </div>
          <Link to="/app/calendar" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-2 hover:text-ink">
            Open calendar <ArrowRight size={12} />
          </Link>
        </div>
        {loading ? (
          <p className="px-4 py-6 text-[12px] text-ink-3 sm:px-5">Loading renewals…</p>
        ) : upcoming.length === 0 ? (
          <p className="px-4 py-6 text-[12px] text-ink-3 sm:px-5">No upcoming payments recorded. Add renewal dates to your subscriptions.</p>
        ) : (
          <ul className="grid gap-0 sm:grid-cols-2 xl:grid-cols-5">
            {upcoming.map((item) => (
              <li key={item.id} className="flex min-w-0 items-center gap-2.5 border-b border-line px-4 py-3 last:border-b-0 sm:border-r sm:last:border-r-0 xl:border-b-0 xl:border-r sm:px-5">
                <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold text-ink">{item.name}</span>
                  <span className="mt-0.5 block text-[10px] text-ink-3">{dateLabel(item.nextRenewal!)}</span>
                </span>
                <span className="shrink-0 text-[10px] font-semibold tabular-nums text-ink">{money(item.amount, item.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="dashboard-features-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="dashboard-features-title" className="text-[17px] font-semibold tracking-[-.035em] text-ink">Features</h2>
            <p className="mt-1 text-[11px] text-ink-3">Everything that makes subscription tracking easier.</p>
          </div>
          <Link to="/features" className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-ink-2 transition-colors hover:text-ink">
            Explore all features <ArrowRight size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 lg:grid-cols-4">
          {features.slice(0, 4).map((feature, index) => (
            <Link
              key={feature.title}
              to="/features"
              aria-label={`Explore ${feature.title}`}
              className="group relative isolate flex h-[270px] min-w-0 flex-col overflow-hidden rounded-[19px] border border-[#262626] bg-[#080808] shadow-[0_18px_42px_-28px_rgba(0,0,0,.85)] transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="relative min-h-0 flex-1 overflow-hidden bg-[#080808]">
                <img
                  src={featureCards[index]!.image}
                  alt=""
                  width={1100}
                  height={716}
                  loading="lazy"
                  decoding="async"
                  className={`absolute -left-[8%] top-[-6%] h-[116%] w-[122%] object-cover ${featureCards[index]!.position} transition-transform duration-700 group-hover:scale-[1.06]`}
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#080808]/75" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#080808] to-transparent" />
              </div>
              <div className="relative z-10 -mt-5 flex min-h-[126px] flex-col justify-end border-t border-white/10 bg-white/[.10] px-4 pb-4 pt-4 backdrop-blur-2xl backdrop-saturate-150">
                <span className="text-[8px] font-semibold tracking-[.17em] text-white/55">{featureCards[index]!.label}</span>
                <h3 className="mt-1.5 text-[14px] font-semibold leading-tight tracking-[-.025em] text-white sm:text-[15px]">{feature.title}</h3>
                <p className="mt-1.5 text-[10px] leading-[1.5] text-white/70">{feature.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
      </main>
    </div>
  )
}
