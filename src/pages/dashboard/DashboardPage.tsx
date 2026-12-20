import { ArrowDownRight, ArrowUpRight, ArrowRight, Bell, CalendarClock, CircleDollarSign, CreditCard, Sparkles, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AddSubscriptionButton } from '../../components/dashboard/AddSubscriptionButton'
import { PriceChangeList } from '../../components/dashboard/PriceChangeList'
import { SavingsList } from '../../components/dashboard/SavingsList'
import { SubscriptionTable } from '../../components/dashboard/SubscriptionTable'
import { UpcomingRenewalsList } from '../../components/dashboard/UpcomingRenewalsList'
import { useAuth } from '../../context/AuthContext'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { monthlySpending, priceChanges, savingsOpportunities } from '../../data/mock'
import { formatCurrency, formatDate } from '../../lib/format'
import { totalSavings } from '../../lib/savings'

const monthLabels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function DashboardPage() {
  const { user } = useAuth()
  const { subscriptions, monthlyTotal, yearlyTotal, activeCount } = useSubscriptions()
  const savings = totalSavings(savingsOpportunities)
  const upcoming = [...subscriptions]
    .filter((s) => s.status !== 'cancelled')
    .sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal))
    .slice(0, 4)
  const firstName = user?.name.split(' ')[0]
  const maxSpend = Math.max(...monthlySpending.map((item) => item.amount), monthlyTotal, 1)
  const today = new Date()
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(today)
  const categoryTotals = subscriptions.filter((s) => s.status !== 'cancelled').reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + item.price
    return acc
  }, {})
  const categoryRows = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).slice(0, 4)
  const categoryColors = ['#2f6b4f', '#9ccdb2', '#d0864f', '#c79a2a']

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-ink-3">{dateLabel}</p>
          <h1 className="text-[30px] font-semibold tracking-[-.045em] text-ink sm:text-[38px]">
            {firstName ? `Welcome back, ${firstName}` : 'Your overview'}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-2 sm:text-[15px]">A clear view of your recurring payments, upcoming renewals and opportunities to save.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/notifications" aria-label="Notifications" className="relative grid size-11 place-items-center rounded-full border border-white/80 bg-white/65 text-ink-2 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white">
            <Bell size={18} />
            <span className="absolute right-2 top-2 size-2 rounded-full bg-[#d0864f] ring-2 ring-white" />
          </Link>
          <AddSubscriptionButton />
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="dashboard-stat dashboard-stat-dark">
          <div className="flex items-center justify-between">
            <span className="text-sm text-white/70">Monthly spending</span>
            <span className="grid size-9 place-items-center rounded-full bg-white/10"><CircleDollarSign size={17} /></span>
          </div>
          <p className="mt-5 text-[32px] font-semibold tracking-[-.04em]">{formatCurrency(monthlyTotal)}</p>
          <p className="mt-1 text-xs text-white/65">Across {activeCount} active subscriptions</p>
          <div className="mt-5 flex items-center gap-1.5 text-xs text-[#a9dcc6]"><ArrowUpRight size={14} /> Monthly recurring total</div>
        </article>
        <article className="dashboard-stat">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-3">Yearly projection</span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e7eee8] text-[#2f6b4f]"><TrendingUp size={17} /></span>
          </div>
          <p className="mt-5 text-[30px] font-semibold tracking-[-.04em] text-ink">{formatCurrency(yearlyTotal)}</p>
          <p className="mt-1 text-xs text-ink-3">If all plans stay unchanged</p>
          <div className="mt-5 flex items-center gap-1.5 text-xs font-medium text-[#2f6b4f]"><ArrowUpRight size={14} /> Annual estimate</div>
        </article>
        <article className="dashboard-stat">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-3">Active subscriptions</span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e8edf2] text-[#42627a]"><CreditCard size={17} /></span>
          </div>
          <p className="mt-5 text-[30px] font-semibold tracking-[-.04em] text-ink">{activeCount}</p>
          <p className="mt-1 text-xs text-ink-3">Currently being monitored</p>
          <Link to="/app/subscriptions" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-2 hover:text-ink">Manage subscriptions <ArrowRight size={13} /></Link>
        </article>
        <article className="dashboard-stat dashboard-stat-sage">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#315b46]/75">Potential savings</span>
            <span className="grid size-9 place-items-center rounded-full bg-white/55 text-[#2f6b4f]"><Sparkles size={17} /></span>
          </div>
          <p className="mt-5 text-[30px] font-semibold tracking-[-.04em] text-[#234a3a]">{formatCurrency(savings)}<span className="ml-1 text-sm font-medium">/mo</span></p>
          <p className="mt-1 text-xs text-[#315b46]/75">{formatCurrency(savings * 12)} possible per year</p>
          <Link to="/app/savings" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#234a3a] hover:underline">Explore savings <ArrowRight size={13} /></Link>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <article className="dashboard-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">Spending overview</p>
              <p className="mt-1 text-xs text-ink-3">Your recurring spend over the last six months</p>
            </div>
            <span className="rounded-full bg-white/70 px-3 py-1.5 text-xs font-medium text-ink-2 shadow-sm">Last 6 months</span>
          </div>
          <div className="mt-7 flex items-end justify-between gap-2 sm:gap-4">
            {monthlySpending.map((item, index) => {
              const height = Math.max(12, (item.amount / maxSpend) * 148)
              const current = index === monthlySpending.length - 1
              return (
                <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <span className={`text-[10px] font-medium tabular-nums sm:text-xs ${current ? 'text-ink' : 'text-ink-3'}`}>{formatCurrency(item.amount)}</span>
                  <div className="flex h-[150px] w-full items-end rounded-[13px] bg-white/55 p-1.5">
                    <div className={`w-full rounded-[9px] transition-all duration-500 ${current ? 'bg-[#2f6b4f]' : 'bg-[#b8d3c2]'}`} style={{ height: `${height}px` }} />
                  </div>
                  <span className={`text-xs ${current ? 'font-semibold text-ink' : 'text-ink-3'}`}>{item.label}</span>
                </div>
              )
            })}
          </div>
          <div className="mt-5 flex items-center gap-2 border-t border-black/[.06] pt-4 text-xs text-ink-3">
            <span className="size-2 rounded-full bg-[#2f6b4f]" /> Current month
            <span className="ml-auto">Values shown in EUR</span>
          </div>
        </article>

        <article className="dashboard-panel p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Spending by category</p>
              <p className="mt-1 text-xs text-ink-3">Where your subscriptions go</p>
            </div>
            <Link to="/app/analytics" className="text-xs font-semibold text-ink-2 hover:text-ink">Details <ArrowRight size={13} className="ml-1 inline" /></Link>
          </div>
          <div className="my-6 flex items-center justify-center">
            <div className="relative grid size-40 place-items-center rounded-full" style={{ background: `conic-gradient(${categoryRows.map(([name, value], i) => {
              const total = categoryRows.reduce((sum, row) => sum + row[1], 0) || 1
              const start = categoryRows.slice(0, i).reduce((sum, row) => sum + row[1], 0) / total * 100
              const end = start + value / total * 100
              return `${categoryColors[i % categoryColors.length]} ${start}% ${end}%`
            }).join(', ')})` }}>
              <div className="grid size-[112px] place-items-center rounded-full bg-[#f7faf8] text-center shadow-inner">
                <div><p className="text-[23px] font-semibold tracking-tight text-ink">{formatCurrency(monthlyTotal)}</p><p className="text-[10px] text-ink-3">per month</p></div>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {categoryRows.map(([name, value], i) => (
              <div key={name} className="flex items-center gap-2.5 text-xs">
                <span className="size-2.5 rounded-full" style={{ background: categoryColors[i % categoryColors.length] }} />
                <span className="min-w-0 flex-1 truncate text-ink-2">{name}</span>
                <span className="font-semibold tabular-nums text-ink">{formatCurrency(value)}</span>
              </div>
            ))}
            {categoryRows.length === 0 && <p className="text-xs text-ink-3">Add a subscription to see your breakdown.</p>}
          </div>
        </article>
      </section>

      <section className="dashboard-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <div><p className="text-sm font-semibold text-ink">Your subscriptions</p><p className="mt-1 text-xs text-ink-3">A quick look at everything you are paying for</p></div>
          <Link to="/app/subscriptions" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-2 hover:text-ink">View all <ArrowRight size={14} /></Link>
        </div>
        <SubscriptionTable subscriptions={subscriptions.slice(0, 5)} />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="dashboard-panel overflow-hidden">
          <div className="flex items-center justify-between px-5 py-5 sm:px-6">
            <div><p className="text-sm font-semibold text-ink">Upcoming renewals</p><p className="mt-1 text-xs text-ink-3">The next payments on your calendar</p></div>
            <span className="grid size-9 place-items-center rounded-full bg-[#e7eee8] text-[#2f6b4f]"><CalendarClock size={17} /></span>
          </div>
          <UpcomingRenewalsList subscriptions={upcoming} />
          <div className="border-t border-black/[.06] px-5 py-3 sm:px-6"><Link to="/app/calendar" className="text-xs font-semibold text-ink-2 hover:text-ink">Open calendar <ArrowRight size={13} className="ml-1 inline" /></Link></div>
        </article>
        <article className="dashboard-panel overflow-hidden">
          <div className="flex items-center justify-between px-5 py-5 sm:px-6">
            <div><p className="text-sm font-semibold text-ink">Recent price changes</p><p className="mt-1 text-xs text-ink-3">Services that have recently become more expensive</p></div>
            <span className="grid size-9 place-items-center rounded-full bg-[#f5e9df] text-[#a66a3d]"><ArrowDownRight size={17} /></span>
          </div>
          <PriceChangeList changes={priceChanges.slice(0, 3)} />
          <div className="border-t border-black/[.06] px-5 py-3 sm:px-6"><Link to="/app/price-tracker" className="text-xs font-semibold text-ink-2 hover:text-ink">See price history <ArrowRight size={13} className="ml-1 inline" /></Link></div>
        </article>
      </section>

      <article className="dashboard-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <div><p className="text-sm font-semibold text-ink">Ways to spend less</p><p className="mt-1 text-xs text-ink-3">Plans that may better match how you use each service</p></div>
          <Link to="/app/savings" className="text-xs font-semibold text-ink-2 hover:text-ink">All recommendations <ArrowRight size={13} className="ml-1 inline" /></Link>
        </div>
        <SavingsList opportunities={savingsOpportunities.slice(0, 3)} />
      </article>
    </div>
  )
}
