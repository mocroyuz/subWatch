import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { Empty, Headline, Rows, Section, ToolPage, inkButton, showDate, useText } from '../../components/tools/kit'
import { buildIcs, monthlyAmount, nextMonths, rotationSavings, type Cycle } from '../../lib/insights'
import { downloadFile, formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { listRotation, saveRotation, type RotationRow } from '../../services/proService'
import type { TrackedSubscription } from '../../types'
import { useData } from './shared'

async function load() {
  const [subscriptions, rows] = await Promise.all([listTrackedSubscriptions(), listRotation()])
  return { subscriptions, rows }
}

export function RotationPage() {
  const { language, text } = useText()
  const { data, error, loading, run } = useData(load, { subscriptions: [] as TrackedSubscription[], rows: [] as RotationRow[] })
  /** What was just ticked, shown at once: several months can be changed in a row. */
  const [draft, setDraft] = useState<Record<string, string[]>>({})
  const months = nextMonths(today(), 6)
  const monthName = (month: string, style: 'short' | 'long') => showDate(`${month}-01`, language, style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' })
  const services = data.subscriptions
    .filter((s) => s.status !== 'cancelled' && s.frequency !== 'one_time')
    .map((s) => {
      const saved = data.rows.find((r) => r.subscription_id === s.id)?.active_months
      return {
        id: s.id, name: s.name, currency: s.currency, monthly: monthlyAmount(s.amount, s.frequency as Cycle),
        planned: Boolean(saved || draft[s.id]),
        // A service that was never planned stays on every month.
        activeMonths: draft[s.id] ?? saved ?? months,
      }
    })
  const savings = services.map((s) => ({ currency: s.currency, amount: rotationSavings([s], months) }))
  const saving = savings.some((s) => s.amount > 0)

  async function toggle(id: string, month: string, active: string[]) {
    // Past months are dropped so the list cannot grow without limit.
    const next = (active.includes(month) ? active.filter((m) => m !== month) : [...active, month]).filter((m) => months.includes(m)).sort()
    setDraft((current) => ({ ...current, [id]: next }))
    if (!await run(() => saveRotation({ subscription_id: id, active_months: next }))) {
      setDraft((current) => { const { [id]: _failed, ...rest } = current; return rest })
    }
  }

  function exportReminders() {
    const events = services.flatMap((s) => months.slice(1).flatMap((month, i) => {
      const before = s.activeMonths.includes(months[i]!)
      const now = s.activeMonths.includes(month)
      if (before === now) return []
      // Remind a few days before the month changes.
      const day = new Date(Date.parse(`${month}-01T00:00:00Z`) - 3 * 86_400_000).toISOString().slice(0, 10)
      return [{ date: day, title: `${now ? text('Resume', 'Réactiver') : text('Cancel', 'Suspendre')} ${s.name}` }]
    }))
    downloadFile('rotation-reminders.ics', buildIcs(events, today()), 'text/calendar')
  }

  return (
    <ToolPage title={text('Rotation planner', 'Planificateur de rotation')} loading={loading} error={error}
      description={text('Pay for a service only in the months you use it. Switch the others off.', 'Ne payez un service que les mois où vous l’utilisez. Désactivez les autres.')}>
      {services.length === 0 && !error && <div className="mt-9"><Empty title={text('No active subscription', 'Aucun abonnement actif')} action={<Link to="/app/subscriptions" className={inkButton}>{text('Go to my subscriptions', 'Aller à mes abonnements')}</Link>}>{text('Add one to plan its months.', 'Ajoutez-en un pour planifier ses mois.')}</Empty></div>}
      {services.length > 0 && <>
        <Headline label={text('Saved over 6 months', 'Économisé sur 6 mois')} value={saving ? sumByCurrency(savings.filter((s) => s.amount > 0), language) : formatMoney(0, services[0]!.currency, language)}
          note={saving ? undefined : text('Switch a month off below to start.', 'Désactivez un mois ci-dessous pour commencer.')} />
        <Section title={text('Your months', 'Vos mois')} hint={text('The app does not cancel for you: export the reminders to do it on time.', 'L’app ne résilie pas à votre place : exportez les rappels pour le faire à temps.')}
          action={<button type="button" onClick={exportReminders} disabled={!saving} className={inkButton}><CalendarPlus size={16} aria-hidden="true" />{text('Export reminders', 'Exporter les rappels')}</button>}>
          <Rows>{services.map((s) => {
            const saved = rotationSavings([s], months)
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-[var(--cb-line-2)] py-4">
                <div className="flex min-w-0 items-center gap-4">
                  <SubscriptionLogo name={s.name} className="!h-12 !w-12 !rounded-[14px]" />
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold tracking-[-.01em]">{s.name}</p>
                    <p className="cb-muted mt-0.5 text-[14px]">{saved > 0 ? text(`${formatMoney(saved, s.currency, language)} saved`, `${formatMoney(saved, s.currency, language)} économisés`) : `${formatMoney(s.monthly, s.currency, language)} ${text('per month', 'par mois')}`}</p>
                  </div>
                </div>
                <div role="group" aria-label={s.name} className="grid w-full grid-cols-6 gap-1.5 sm:w-auto sm:grid-cols-[repeat(6,60px)]">
                  {months.map((m) => {
                    const on = s.activeMonths.includes(m)
                    return (
                      <button key={m} type="button" role="checkbox" aria-checked={on} aria-label={text(`${s.name} in ${monthName(m, 'long')}`, `${s.name} en ${monthName(m, 'long')}`)} onClick={() => void toggle(s.id, m, s.activeMonths)}
                        className={`h-11 rounded-[13px] text-[14px] font-semibold ${on ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] hover:opacity-85' : 'cb-muted line-through shadow-[inset_0_0_0_1px_var(--cb-line-2)] hover:bg-[var(--cb-well)]'}`}>
                        {monthName(m, 'short')}
                      </button>
                    )
                  })}
                </div>
              </li>
            )
          })}</Rows>
        </Section>
      </>}
    </ToolPage>
  )
}
