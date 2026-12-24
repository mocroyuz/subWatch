import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Minus, Plus } from 'lucide-react'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { ConfirmButton, Empty, Headline, Row, Rows, Section, ToolPage, inkButton, quietButton, useText } from '../../components/tools/kit'
import { addDays, costPerUse, normalizeName, parseUsagePayload, type Cycle, type UsageDay } from '../../lib/insights'
import { formatMoney, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { clearUsage, listUsage, removeUsageDay, saveUsage } from '../../services/proService'
import { useAuth } from '../../context/AuthContext'
import type { TrackedSubscription } from '../../types'
import { useData } from './shared'

async function load() {
  const [subscriptions, usage] = await Promise.all([listTrackedSubscriptions(), listUsage(addDays(today(), -29))])
  return { subscriptions, usage }
}

export function UsagePage() {
  const { user } = useAuth()
  const { language, text } = useText()
  const { hash } = useLocation()
  const navigate = useNavigate()
  const { data, error, loading, run } = useData(load, { subscriptions: [] as TrackedSubscription[], usage: [] as UsageDay[] })
  const [busy, setBusy] = useState(false)
  // The extension passes its counts in the URL fragment, which is never sent to a server.
  const incoming = useMemo(() => (hash.startsWith('#usage=') ? parseUsagePayload(hash.slice(7)) : []), [hash])
  const services = data.subscriptions
    .filter((s) => s.status !== 'cancelled' && s.frequency !== 'one_time')
    .map((sub) => ({
      sub,
      cost: costPerUse({ name: sub.name, amount: sub.amount, frequency: sub.frequency as Cycle }, data.usage, today()),
      today: data.usage.find((u) => u.day === today() && normalizeName(u.service_name) === normalizeName(sub.name)),
    }))
    .sort((a, b) => b.cost.monthly - a.cost.monthly)
  const worst = services.filter((s) => s.cost.perVisit !== null).sort((a, b) => b.cost.perVisit! - a.cost.perVisit!)[0]

  async function count(service: (typeof services)[number], change: 1 | -1) {
    const row = service.today ?? { service_name: service.sub.name, day: today(), visits: 0 }
    const visits = Math.min(1000, row.visits + change)
    if (!user || visits < 0) return
    setBusy(true)
    await run(() => visits === 0 ? removeUsageDay(user.id, row.service_name, row.day) : saveUsage([{ service_name: row.service_name, day: row.day, visits }]))
    setBusy(false)
  }

  async function importIncoming() {
    if (await run(() => saveUsage(incoming))) navigate('/app/usage', { replace: true })
  }

  const visitsText = (n: number) => n === 0 ? text('not used in 30 days', 'aucune utilisation en 30 jours') : text(`${n} ${n === 1 ? 'use' : 'uses'} in 30 days`, `${n} ${n === 1 ? 'utilisation' : 'utilisations'} en 30 jours`)

  return (
    <ToolPage title={text('Cost per use', 'Coût par utilisation')} loading={loading} error={error}
      description={text('Add one each time you use a service, and see what each use really costs.', 'Ajoutez 1 à chaque utilisation d’un service, et voyez ce qu’elle vous coûte vraiment.')}>
      {incoming.length > 0 && (
        <Section title={text('From your browser extension', 'Depuis votre extension de navigateur')} hint={text(`${incoming.length} daily counts for ${[...new Set(incoming.map((u) => u.service_name))].join(', ')}. Nothing is saved until you confirm.`, `${incoming.length} relevés quotidiens pour ${[...new Set(incoming.map((u) => u.service_name))].join(', ')}. Rien n’est enregistré avant votre confirmation.`)}>
          <button type="button" className={inkButton} onClick={() => void importIncoming()}>{text('Save to my account', 'Enregistrer dans mon compte')}</button>{' '}
          <button type="button" className={quietButton} onClick={() => navigate('/app/usage', { replace: true })}>{text('Discard', 'Ignorer')}</button>
        </Section>
      )}
      {worst && <Headline label={text(`Your most expensive use: ${worst.sub.name}`, `Votre utilisation la plus chère : ${worst.sub.name}`)} value={formatMoney(worst.cost.perVisit!, worst.sub.currency, language)} note={visitsText(worst.cost.visits)}
        others={[{ label: text('Price per month', 'Prix par mois'), value: formatMoney(worst.cost.monthly, worst.sub.currency, language) }]} />}
      {services.length === 0 && !error && <div className="mt-9"><Empty title={text('No active subscription', 'Aucun abonnement actif')} action={<Link to="/app/subscriptions" className={inkButton}>{text('Go to my subscriptions', 'Aller à mes abonnements')}</Link>}>{text('Add one to follow how much you use it.', 'Ajoutez-en un pour suivre son utilisation.')}</Empty></div>}
      {services.length > 0 && (
        <Section title={text('Used today?', 'Utilisé aujourd’hui ?')}>
          <Rows>{services.map((service) => (
            <Row key={service.sub.id} leading={<SubscriptionLogo name={service.sub.name} className="!h-12 !w-12 !rounded-[14px]" />} title={service.sub.name}
              meta={`${formatMoney(service.cost.monthly, service.sub.currency, language)} ${text('per month', 'par mois')}, ${visitsText(service.cost.visits)}`}
              value={service.cost.perVisit === null ? '–' : formatMoney(service.cost.perVisit, service.sub.currency, language)} valueMeta={text('per use', 'par utilisation')}>
              <span role="group" aria-label={text(`${service.sub.name} today`, `${service.sub.name} aujourd’hui`)} className="ml-2 inline-flex items-center rounded-full shadow-[inset_0_0_0_1px_var(--cb-line-2)]">
                <button type="button" disabled={busy || !service.today} onClick={() => void count(service, -1)} aria-label={text('Take one back', 'Retirer 1')} className="grid size-11 place-items-center rounded-full hover:bg-[var(--cb-well)] disabled:opacity-30"><Minus size={16} aria-hidden="true" /></button>
                <output className="min-w-6 text-center text-[16px] font-semibold">{service.today?.visits ?? 0}</output>
                <button type="button" disabled={busy} onClick={() => void count(service, 1)} aria-label={text('Add one', 'Ajouter 1')} className="grid size-11 place-items-center rounded-full hover:bg-[var(--cb-well)] disabled:opacity-30"><Plus size={16} aria-hidden="true" /></button>
              </span>
            </Row>
          ))}</Rows>
        </Section>
      )}
      {data.usage.length > 0 && user && <div className="mt-6"><ConfirmButton label={text('Delete all recorded uses', 'Supprimer toutes les utilisations enregistrées')} onConfirm={() => void run(() => clearUsage(user.id))} className={`${quietButton} -ml-3.5 max-w-full max-sm:!h-auto max-sm:min-h-11 max-sm:!whitespace-normal max-sm:text-left`} /></div>}
    </ToolPage>
  )
}
