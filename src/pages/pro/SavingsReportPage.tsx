import { Link } from 'react-router-dom'
import { Panel } from '../../components/ui/Panel'
import { checkCancellation, monthlyAmount, savedSince, type Payment } from '../../lib/insights'
import { formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listImportedTransactions } from '../../services/financeService'
import { listChecks } from '../../services/proService'
import { ProPage, useData } from './shared'

async function load() {
  const [checks, payments] = await Promise.all([listChecks(), listImportedTransactions()])
  return { checks, payments: payments as Payment[] }
}

export function SavingsReportPage() {
  const { data, error, loading } = useData(load, { checks: [], payments: [] as Payment[] })
  const verified = data.checks.filter((c) => checkCancellation(c, data.payments).status === 'verified')
  const saved = verified.map((c) => ({ currency: c.currency, amount: savedSince(c, today()) }))
  const monthly = verified.map((c) => ({ currency: c.currency, amount: monthlyAmount(c.amount, c.billing_cycle) }))

  return (
    <ProPage title="Savings report" loading={loading} error={error} description="Only cancellations confirmed by your bank statements are counted.">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-brand p-5 text-ink shadow-md"><p className="text-[12px] font-semibold">Saved so far</p><p className="mt-2 text-3xl font-semibold">{sumByCurrency(saved)}</p></div>
        <div className="rounded-2xl bg-ink p-5 text-white shadow-md"><p className="text-[12px] font-semibold">No longer spent each month</p><p className="mt-2 text-3xl font-semibold">{sumByCurrency(monthly)}</p></div>
      </div>
      <Panel title="Verified cancellations" flush>
        {verified.length === 0 && <p className="p-5 text-[13px] text-ink-3">Nothing verified yet. <Link className="font-medium underline" to="/app/cancellation-check">Record a cancellation</Link>.</p>}
        <ul className="divide-y divide-line">
          {verified.map((c) => (
            <li key={c.id} className="flex justify-between gap-4 px-5 py-4 text-sm"><span className="font-semibold">{c.service_name}</span><span>{formatMoney(savedSince(c, today()), c.currency)} since {c.requested_on}</span></li>
          ))}
        </ul>
      </Panel>
    </ProPage>
  )
}
