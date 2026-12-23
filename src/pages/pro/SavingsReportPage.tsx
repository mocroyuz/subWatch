import { Link } from 'react-router-dom'
import { Panel } from '../../components/ui/Panel'
import { checkCancellation, monthlyAmount, savedSince, type Payment } from '../../lib/insights'
import { formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listImportedTransactions } from '../../services/financeService'
import { listChecks } from '../../services/proService'
import { ProPage, useData } from './shared'
import { useLanguage } from '../../context/LanguageContext'

async function load() {
  const [checks, payments] = await Promise.all([listChecks(), listImportedTransactions()])
  return { checks, payments: payments as Payment[] }
}

export function SavingsReportPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const text = (english: string, french: string) => fr ? french : english
  const { data, error, loading } = useData(load, { checks: [], payments: [] as Payment[] })
  const verified = data.checks.filter((c) => checkCancellation(c, data.payments).status === 'verified')
  const saved = verified.map((c) => ({ currency: c.currency, amount: savedSince(c, today()) }))
  const monthly = verified.map((c) => ({ currency: c.currency, amount: monthlyAmount(c.amount, c.billing_cycle) }))

  return (
    <ProPage title={text("Savings report", "Rapport d’économies")} loading={loading} error={error} description={text("Only cancellations confirmed by your bank statements are counted.", "Seules les résiliations confirmées par vos relevés bancaires sont comptabilisées.")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-brand p-5 text-ink shadow-md"><p className="text-[12px] font-semibold">{text("Saved so far", "Économisé à ce jour")}</p><p className="mt-2 text-3xl font-semibold">{sumByCurrency(saved, language)}</p></div>
        <div className="rounded-2xl bg-ink p-5 text-white shadow-md"><p className="text-[12px] font-semibold">{text("No longer spent each month", "Dépenses mensuelles évitées")}</p><p className="mt-2 text-3xl font-semibold">{sumByCurrency(monthly, language)}</p></div>
      </div>
      <Panel title={text("Verified cancellations", "Résiliations vérifiées")} flush>
        {verified.length === 0 && <p className="p-5 text-[13px] text-ink-3">{text("Nothing verified yet.", "Aucune résiliation vérifiée pour le moment.")} <Link className="font-medium underline" to="/app/cancellation-check">{text("Record a cancellation", "Enregistrer une résiliation")}</Link>.</p>}
        <ul className="divide-y divide-line">
          {verified.map((c) => (
            <li key={c.id} className="flex justify-between gap-4 px-5 py-4 text-sm"><span className="font-semibold">{c.service_name}</span><span>{formatMoney(savedSince(c, today()), c.currency, language)} {text("since", "depuis le")} {c.requested_on}</span></li>
          ))}
        </ul>
      </Panel>
    </ProPage>
  )
}
