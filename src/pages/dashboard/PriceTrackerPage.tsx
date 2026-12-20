import { PriceChangeList } from '../../components/dashboard/PriceChangeList'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { priceChanges } from '../../data/mock'
import { formatCurrency } from '../../lib/format'

export function PriceTrackerPage() {
  const { subscriptions } = useSubscriptions()
  const added = priceChanges.reduce((sum, c) => sum + (c.newPrice - c.oldPrice), 0)

  return (
    <>
      <PageHeader
        title="Price Tracker"
        description="Price increases detected on your subscriptions, most recent first."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Services monitored" value={String(subscriptions.length)} />
        <StatCard label="Increases detected" value={String(priceChanges.length)} detail="Over the last 6 months" />
        <StatCard label="Added to your bill" value={`+${formatCurrency(added)}/mo`} detail="Compared to the previous prices" />
      </div>
      <Panel title="Price history" flush className="mt-6">
        <PriceChangeList changes={priceChanges} />
      </Panel>
    </>
  )
}
