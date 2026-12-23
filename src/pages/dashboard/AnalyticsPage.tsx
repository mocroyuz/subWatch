import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { Empty, Headline, Row, Rows, Section, ToolPage, inkButton, lineButton, showDate, useText } from '../../components/tools/kit'
import { formatMoney } from '../../lib/pro'
import { daysBetween, inDays, isBilled, iso, nextCharge, startOfToday } from '../../lib/schedule'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import type { TrackedSubscription } from '../../types'

const monthlyFactor: Record<TrackedSubscription['frequency'], number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: 0 }
const monthly = (sub: TrackedSubscription) => sub.amount * monthlyFactor[sub.frequency]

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
  anchor.download = 'banana-sub-subscriptions.csv'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function AnalyticsPage() {
  const { language, text } = useText()
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    listTrackedSubscriptions()
      .then((items) => { if (alive) setSubscriptions(items) })
      .catch(() => { if (alive) setError(text('Your subscriptions could not be loaded. Reload the page.', 'Vos abonnements n’ont pas pu être chargés. Rechargez la page.')) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const active = useMemo(() => subscriptions.filter((sub) => (sub.status === 'active' || sub.status === 'trial') && sub.frequency !== 'one_time').sort((a, b) => monthly(b) - monthly(a)), [subscriptions])
  const totals = useMemo(() => {
    const sums = new Map<string, number>()
    for (const sub of active) sums.set(sub.currency, (sums.get(sub.currency) ?? 0) + monthly(sub))
    return sums
  }, [active])
  const total = (months: number) => [...totals].map(([currency, amount]) => formatMoney(amount * months, currency, language)).join(' + ')
  const share = (sub: TrackedSubscription) => { const sum = totals.get(sub.currency) ?? 0; return sum > 0 ? monthly(sub) / sum * 100 : 0 }
  const trials = active.filter((sub) => sub.status === 'trial').length
  const today = startOfToday()
  const upcoming = subscriptions.filter((sub) => isBilled(sub, today)).flatMap((sub) => { const date = nextCharge(sub, today); return date ? [{ sub, date }] : [] }).sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 5)
  const top = active[0]

  return (
    <ToolPage title={text('Analytics', 'Analyses')} description={text('Where your money goes, from the subscriptions you follow.', 'Où part votre argent, d’après les abonnements que vous suivez.')} loading={loading} error={error}
      action={subscriptions.length > 0 && <button type="button" onClick={() => downloadCsv(subscriptions)} className={`${lineButton} !h-11`}><Download size={16} aria-hidden="true" />{text('Export (CSV)', 'Exporter (CSV)')}</button>}>
      {active.length > 0 && top ? <>
        <Headline label={text('Per month, on average', 'Par mois, en moyenne')} value={total(1)}
          note={active.length > 1 ? text(`${top.name} alone takes ${Math.round(share(top))}%`, `${top.name} en représente ${Math.round(share(top))} % à lui seul`) : undefined}
          others={[{ label: text('Per year', 'Par an'), value: total(12) }, { label: text('Subscriptions', 'Abonnements'), value: String(active.length) }, ...(trials ? [{ label: text('Free trials', 'Essais'), value: String(trials) }] : [])]} />
        <Section title={text('By subscription', 'Par abonnement')} hint={text('Monthly average, and share of your spending.', 'Moyenne par mois, et part dans vos dépenses.')}>
          <ul className="m-0 grid list-none gap-5 border-t border-[var(--cb-line-2)] p-0 pt-5">
            {active.map((sub) => (
              <li key={sub.id} className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-4">
                <SubscriptionLogo name={sub.name} className="!h-10 !w-10 !rounded-[12px]" />
                <div>
                  <div className="flex items-baseline gap-3 text-[16px]">
                    <span className="min-w-0 flex-1 truncate font-semibold">{sub.name}</span>
                    <span className="cb-muted text-[14px]">{Math.round(share(sub))}{language === 'fr' ? '\u00a0' : ''}%</span>
                    <span className="min-w-[76px] text-right font-semibold">{formatMoney(monthly(sub), sub.currency, language)}</span>
                  </div>
                  <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--cb-well)]"><div className="h-full rounded-full bg-[var(--cb-text)]" style={{ width: `${Math.max(1, share(sub))}%` }} /></div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
        {upcoming.length > 0 && (
          <Section title={text('Next payments', 'Prochains paiements')}>
            <Rows>{upcoming.map(({ sub, date }) => <Row key={sub.id} title={sub.name} meta={showDate(iso(date), language, { weekday: 'long', day: 'numeric', month: 'long' })} value={formatMoney(sub.amount, sub.currency, language)} valueMeta={inDays(daysBetween(today, date), language)} />)}</Rows>
          </Section>
        )}
      </> : !error && (
        <div className="mt-9"><Empty title={text('No active subscription', 'Aucun abonnement actif')} action={<Link to="/app/subscriptions" className={inkButton}>{text('Go to my subscriptions', 'Aller à mes abonnements')}</Link>}>{text('Add one and your spending appears here.', 'Ajoutez-en un et vos dépenses apparaîtront ici.')}</Empty></div>
      )}
    </ToolPage>
  )
}
