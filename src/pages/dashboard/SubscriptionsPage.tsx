import { Repeat } from 'lucide-react'
import { AddSubscriptionButton } from '../../components/dashboard/AddSubscriptionButton'
import { SubscriptionTable } from '../../components/dashboard/SubscriptionTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { formatCurrency } from '../../lib/format'

export function SubscriptionsPage() {
  const { subscriptions, monthlyTotal } = useSubscriptions()

  return (
    <>
      <PageHeader
        title="My Subscriptions"
        description="Every recurring payment in one place, with its price and next renewal date."
        action={<AddSubscriptionButton />}
      />
      {subscriptions.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No subscriptions yet"
          description="Add your first subscription to start tracking what you pay each month."
          action={<AddSubscriptionButton />}
        />
      ) : (
        <Panel
          title={`${subscriptions.length} subscriptions`}
          description={`${formatCurrency(monthlyTotal)} per month in total`}
          flush
        >
          <SubscriptionTable subscriptions={subscriptions} />
        </Panel>
      )}
    </>
  )
}
