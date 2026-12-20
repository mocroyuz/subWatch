import { AddSubscriptionButton } from '../../components/dashboard/AddSubscriptionButton'
import { PriceChangeList } from '../../components/dashboard/PriceChangeList'
import { SavingsList } from '../../components/dashboard/SavingsList'
import { SubscriptionTable } from '../../components/dashboard/SubscriptionTable'
import { UpcomingRenewalsList } from '../../components/dashboard/UpcomingRenewalsList'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { useAuth } from '../../context/AuthContext'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { priceChanges, savingsOpportunities } from '../../data/mock'
import { formatCurrency } from '../../lib/format'
import { totalSavings } from '../../lib/savings'

export function DashboardPage() {
  const { user } = useAuth()
  const { subscriptions, monthlyTotal, yearlyTotal, activeCount } = useSubscriptions()
  const savings = totalSavings(savingsOpportunities)
  const upcoming = [...subscriptions]
    .filter((s) => s.status !== 'cancelled')
    .sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal))
    .slice(0, 4)
  const firstName = user?.name.split(' ')[0]

  return (
    <>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">Good morning{firstName ? `, ${firstName}` : ''}</h1>
          <p className="mt-1 text-sm text-ink-2">Here is a summary of your recurring payments and where you could save.</p>
        </div>
        <AddSubscriptionButton />
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Monthly spending" value={formatCurrency(monthlyTotal)} detail="Across all subscriptions" />
        <StatCard label="Yearly spending" value={formatCurrency(yearlyTotal)} detail="Projected over 12 months" />
        <StatCard label="Active subscriptions" value={String(activeCount)} detail="Currently being billed" />
        <StatCard
          label="Potential savings"
          value={`${formatCurrency(savings)}/mo`}
          detail={`${formatCurrency(savings * 12)} per year`}
          tone="positive"
        />
      </div>

      <Panel
        title="Subscriptions"
        action={{ label: 'View all', to: '/app/subscriptions' }}
        flush
        className="mt-6"
      >
        <SubscriptionTable subscriptions={subscriptions} />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Recent price changes" action={{ label: 'Price tracker', to: '/app/price-tracker' }} flush>
          <PriceChangeList changes={priceChanges.slice(0, 3)} />
        </Panel>
        <Panel title="Upcoming renewals" action={{ label: 'Calendar', to: '/app/calendar' }} flush>
          <UpcomingRenewalsList subscriptions={upcoming} />
        </Panel>
      </div>

      <Panel
        title="Potential savings"
        description="Cheaper plans that could fit how you use each service."
        action={{ label: 'See all', to: '/app/savings' }}
        flush
        className="mt-6"
      >
        <SavingsList opportunities={savingsOpportunities} />
      </Panel>
    </>
  )
}
