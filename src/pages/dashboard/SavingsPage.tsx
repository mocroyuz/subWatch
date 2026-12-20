import { SavingsList } from '../../components/dashboard/SavingsList'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { savingsOpportunities } from '../../data/mock'
import { formatCurrency } from '../../lib/format'
import { totalSavings } from '../../lib/savings'

export function SavingsPage() {
  const monthly = totalSavings(savingsOpportunities)

  return (
    <>
      <PageHeader
        title="Savings"
        description="Opportunities to reduce your monthly expenses without changing what you watch, listen to or use."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Per month" value={formatCurrency(monthly)} tone="positive" />
        <StatCard label="Per year" value={formatCurrency(monthly * 12)} tone="positive" />
        <StatCard label="Opportunities" value={String(savingsOpportunities.length)} />
      </div>
      <Panel title="Recommended changes" flush className="mt-6">
        <SavingsList opportunities={savingsOpportunities} />
      </Panel>
    </>
  )
}
