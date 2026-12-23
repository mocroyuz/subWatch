import { useEffect, useMemo, useState } from 'react'
import { Download, FileText, TrendingUp } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import type { TrackedSubscription } from '../../types'
import { useLanguage } from '../../context/LanguageContext'

const monthlyFactor: Record<TrackedSubscription['frequency'], number> = {
  weekly: 52 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
  one_time: 0,
}

const formatMoney = (amount: number, currency: string, language: 'en' | 'fr') =>
  new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency }).format(amount)

function downloadCsv(subscriptions: TrackedSubscription[]) {
  const columns = ['Service', 'Amount', 'Currency', 'Billing frequency', 'Status', 'Last payment', 'Next renewal', 'Notes']
  const rows = subscriptions.map((sub) => [
    sub.name,
    String(sub.amount),
    sub.currency,
    sub.frequency,
    sub.status,
    sub.lastPaymentDate ?? '',
    sub.nextRenewal ?? '',
    sub.note,
  ])
  const escape = (value: string) => '"' + value.replace(/"/g, '""') + '"'
  const csv = [columns, ...rows].map((row) => row.map((value) => escape(String(value))).join(',')).join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'subwatch-subscriptions.csv'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function AnalyticsPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const text = (english: string, french: string) => fr ? french : english
  const cycleName = (value: TrackedSubscription['frequency']) => text(({ weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly', one_time: 'One-time' })[value], ({ weekly: 'Hebdomadaire', monthly: 'Mensuel', quarterly: 'Trimestriel', yearly: 'Annuel', one_time: 'Unique' })[value])
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    listTrackedSubscriptions()
      .then((items) => { if (alive) setSubscriptions(items) })
      .catch((cause) => { if (alive) setError(cause instanceof Error ? cause.message : 'Unable to load your subscriptions.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const active = useMemo(() => subscriptions.filter((sub) => sub.status === 'active' || sub.status === 'trial').sort((a, b) => b.amount * monthlyFactor[b.frequency] - a.amount * monthlyFactor[a.frequency]), [subscriptions])
  const totalsByCurrency = useMemo(() => {
    const totals = new Map<string, number>()
    for (const sub of active) totals.set(sub.currency, (totals.get(sub.currency) ?? 0) + sub.amount * monthlyFactor[sub.frequency])
    return [...totals.entries()].sort((a, b) => b[1] - a[1])
  }, [active])
  const trials = active.filter((sub) => sub.status === 'trial')
  const upcoming = active.filter((sub) => sub.nextRenewal).sort((a, b) => (a.nextRenewal ?? '').localeCompare(b.nextRenewal ?? ''))
  const monthlyEstimate = totalsByCurrency.map(([currency, amount]) => formatMoney(amount, currency, language)).join(' + ') || '—'

  const report = useMemo(() => {
    if (!active.length) return text('Add your first subscription to generate a spending report from your own data.', 'Ajoutez votre premier abonnement pour générer un rapport de dépenses à partir de vos données.')
    const highest = [...active].sort((a, b) => b.amount * monthlyFactor[b.frequency] - a.amount * monthlyFactor[a.frequency])[0]
    const trialText = trials.length ? (fr ? ` Vous avez également ${trials.length} période${trials.length === 1 ? '' : 's'} d’essai à vérifier avant leur conversion en abonnement payant.` : ` You also have ${trials.length} trial subscription${trials.length === 1 ? '' : 's'} to review before they convert.`) : ''
    return fr ? `Vous suivez actuellement ${active.length} abonnement${active.length === 1 ? '' : 's'} actif${active.length === 1 ? '' : 's'}. Vos dépenses mensuelles récurrentes estimées s’élèvent à ${monthlyEstimate}. ${highest ? `${highest.name} est votre abonnement le plus coûteux, avec un équivalent mensuel de ${formatMoney(highest.amount * monthlyFactor[highest.frequency], highest.currency, language)}.` : ''}${trialText}` : `You currently track ${active.length} active subscription${active.length === 1 ? '' : 's'}. Your estimated recurring monthly spend is ${monthlyEstimate}. ${highest ? `${highest.name} is your largest monthly-equivalent subscription at ${formatMoney(highest.amount * monthlyFactor[highest.frequency], highest.currency, language)}.` : ''}${trialText}`
  }, [active, monthlyEstimate, trials.length])

  return (
    <>
      <PageHeader
        title={text("Analytics", "Analyses")}
        description={text("A clear view of your recurring costs, calculated from your saved subscriptions.", "Une vue claire de vos dépenses récurrentes, calculées à partir de vos abonnements enregistrés.")}
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-3">{text("Based on your account data · no sample figures", "Basé sur les données de votre compte · aucun chiffre fictif")}</p>
        <button type="button" onClick={() => downloadCsv(subscriptions)} disabled={!subscriptions.length}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-4 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-40">
          <Download className="size-4" /> {text("Export CSV", "Exporter en CSV")}
        </button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={text("Active subscriptions", "Abonnements actifs")} value={loading ? '…' : String(active.length)} />
        <StatCard label={text("Monthly estimate", "Estimation mensuelle")} value={loading ? '…' : monthlyEstimate} />
        <StatCard label={text("Free trials", "Périodes d’essai")} value={loading ? '…' : String(trials.length)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={text("Spending by subscription", "Dépenses par abonnement")} description={text("Monthly equivalent, grouped by currency", "Équivalent mensuel, regroupé par devise")}>
          {loading ? <p className="text-sm text-ink-3">{text("Loading your subscriptions…", "Chargement de vos abonnements…")}</p> : active.length === 0 ? (
            <p className="text-sm text-ink-3">{text("No active subscriptions yet. Your report will appear here when you add one.", "Aucun abonnement actif pour le moment. Votre rapport apparaîtra ici après l’ajout d’un abonnement.")}</p>
          ) : (
            <ul className="space-y-4">
              {active.map((sub) => {
                const amount = sub.amount * monthlyFactor[sub.frequency]
                const currencyTotal = totalsByCurrency.find(([currency]) => currency === sub.currency)?.[1] ?? amount
                const share = currencyTotal > 0 ? amount / currencyTotal * 100 : 0
                return <li key={sub.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="truncate text-ink">{sub.name}</span>
                    <span className="shrink-0 tabular-nums text-ink-2">{formatMoney(amount, sub.currency)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${share}%` }} />
                  </div>
                </li>
              })}
            </ul>
          )}
        </Panel>
        <Panel title={text("Your subscription report", "Votre rapport d’abonnements")} description={text("A summary generated from the information you entered", "Un résumé généré à partir des informations que vous avez saisies")}>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f2f2] text-[#171717]"><FileText className="size-4" /></span>
            <p className="text-sm leading-6 text-ink-2">{loading ? text("Preparing your report…", "Préparation de votre rapport…") : report}</p>
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-3"><TrendingUp className="size-3.5" /> {text("Next renewals entered", "Prochains renouvellements renseignés")}</div>
            {upcoming.length ? <ul className="space-y-2">{upcoming.slice(0, 5).map((sub) => <li key={sub.id} className="flex justify-between gap-3 text-sm"><span className="truncate text-ink">{sub.name}</span><span className="shrink-0 text-ink-3">{sub.nextRenewal}</span></li>)}</ul> : <p className="text-sm text-ink-3">{text("No renewal dates recorded yet.", "Aucune date de renouvellement enregistrée pour le moment.")}</p>}
          </div>
        </Panel>
      </div>
    </>
  )
}
