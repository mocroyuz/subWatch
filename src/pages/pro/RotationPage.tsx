import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { buildIcs, monthlyAmount, nextMonths, rotationSavings, type Cycle } from '../../lib/insights'
import { downloadFile, sumByCurrency, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { listRotation, saveRotation } from '../../services/proService'
import { ProPage, useData } from './shared'
import { useLanguage } from '../../context/LanguageContext'

async function load() {
  const [subscriptions, rows] = await Promise.all([listTrackedSubscriptions(), listRotation()])
  return { subscriptions, rows }
}

const label = (month: string, language: 'en' | 'fr') => new Date(`${month}-01T00:00:00`).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short', year: '2-digit' })

export function RotationPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const text = (english: string, french: string) => fr ? french : english
  const { data, error, loading, run } = useData(load, { subscriptions: [], rows: [] })
  const months = nextMonths(today(), 6)
  const services = data.subscriptions
    .filter((s) => s.status !== 'cancelled' && s.frequency !== 'one_time')
    .map((s) => ({
      id: s.id, name: s.name, currency: s.currency,
      monthly: monthlyAmount(s.amount, s.frequency as Cycle),
      planned: data.rows.some((r) => r.subscription_id === s.id),
      // A service that was never planned stays on every month.
      activeMonths: data.rows.find((r) => r.subscription_id === s.id)?.active_months ?? months,
    }))

  const savings = services.map((s) => ({ currency: s.currency, amount: rotationSavings([s], months) }))

  function toggle(id: string, month: string, active: string[]) {
    const next = active.includes(month) ? active.filter((m) => m !== month) : [...active, month]
    // Past months are dropped so the list cannot grow without limit.
    void run(() => saveRotation({ subscription_id: id, active_months: next.filter((m) => months.includes(m)).sort() }))
  }

  function exportReminders() {
    const events = services.flatMap((s) => months.slice(1).flatMap((month, i) => {
      const before = s.activeMonths.includes(months[i]!)
      const now = s.activeMonths.includes(month)
      if (before === now) return []
      // Remind a few days before the month changes.
      const day = new Date(Date.parse(`${month}-01T00:00:00Z`) - 3 * 86_400_000).toISOString().slice(0, 10)
      return [{ date: day, title: `${now ? (fr ? 'Réactiver' : 'Resume') : (fr ? 'Suspendre' : 'Cancel')} ${s.name}` }]
    }))
    downloadFile('rotation-reminders.ics', buildIcs(events, today()), 'text/calendar')
  }

  return (
    <ProPage title={text("Rotation planner", "Planificateur de rotation")} loading={loading} error={error}
      description={text("Keep a service only in the months you will use it. Untick the others and export the reminders.", "Conservez un service uniquement pendant les mois où vous l’utilisez. Décochez les autres mois et exportez les rappels.")}>
      <Panel title={text("Planned savings over 6 months: ", "Économies prévues sur 6 mois : ") + sumByCurrency(savings, language)} flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead><tr className="border-b border-line text-[11px] text-ink-3">
              <th scope="col" className="px-5 py-3 font-medium">{text("Service", "Service")}</th>
              {months.map((m) => <th scope="col" key={m} className="px-2 py-3 text-center font-medium">{label(m, language)}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-line">
              {services.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="px-5 py-3 font-medium">{s.name}</th>
                  {months.map((m) => (
                    <td key={m} className="px-2 py-3 text-center">
                      <input type="checkbox" aria-label={text(`${s.name} in ${label(m, language)}`, `${s.name} en ${label(m, language)}`)} className="size-5 accent-[#f7d11e]"
                        checked={s.activeMonths.includes(m)} onChange={() => toggle(s.id, m, s.activeMonths)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {services.length === 0 && <p className="p-5 text-[13px] text-ink-3">{text("Add a subscription first.", "Ajoutez d’abord un abonnement.")}</p>}
      </Panel>
      <Button onClick={exportReminders} disabled={!services.some((s) => s.planned)}>{text("Export reminders (.ics)", "Exporter les rappels (.ics)")}</Button>
    </ProPage>
  )
}
