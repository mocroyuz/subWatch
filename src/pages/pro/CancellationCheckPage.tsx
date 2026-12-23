import { useState, type FormEvent } from 'react'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { checkCancellation, type CancellationClaim, type Cycle, type Payment } from '../../lib/insights'
import { downloadFile, formatMoney, today } from '../../lib/pro'
import { listImportedTransactions } from '../../services/financeService'
import { listTrackedSubscriptions, updateTrackedSubscriptionStatus } from '../../services/subscriptionService'
import { addCheck, listChecks, removeCheck, type CancellationCheck } from '../../services/proService'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { Field, ProPage, inputClass, useData } from './shared'

async function load() {
  const [checks, subscriptions, payments] = await Promise.all([listChecks(), listTrackedSubscriptions(), listImportedTransactions()])
  return { checks, subscriptions, payments: payments as Payment[] }
}

const STATUS = {
  'still-charged': ['Still charged', 'bg-danger-soft text-danger'],
  verified: ['Verified', 'bg-brand text-ink'],
  waiting: ['Waiting for a statement', 'bg-sunken text-ink-2'],
} as const

function claimLetter(check: CancellationCheck, charges: Payment[], name: string, language: 'en' | 'fr') {
  const fr = language === 'fr'
  return [
    fr ? `Objet : Prélèvements après ma résiliation de ${check.service_name}` : `Subject: Charges after my cancellation of ${check.service_name}`,
    '', fr ? 'Bonjour,' : 'Hello,', '',
    fr ? `J’ai demandé la résiliation de mon abonnement ${check.service_name} le ${check.requested_on}` : `I asked to cancel my ${check.service_name} subscription on ${check.requested_on}`,
    `${check.channel ? (fr ? ` via ${check.channel}` : ` via ${check.channel}`) : ''}${check.reference ? (fr ? ` (référence : ${check.reference})` : ` (reference: ${check.reference})`) : ''}.`,
    fr ? 'Des prélèvements ont néanmoins été effectués depuis cette date :' : 'I have nevertheless been charged since that date:',
    ...charges.map((item) => `- ${item.transaction_date}: ${formatMoney(item.amount, item.currency, language)} (${item.description})`),
    '', fr ? 'Merci de confirmer la résiliation par écrit et de rembourser ces montants.' : 'Please confirm the cancellation in writing and refund these amounts.', '',
    check.notes ? `${fr ? 'Mes notes' : 'My notes'} : ${check.notes}` : '',
    fr ? 'Cordialement,' : 'Regards,', name,
  ].join('\n')
}

export function CancellationCheckPage() {
  const { user } = useAuth()
  const { language } = useLanguage()
  const fr = language === 'fr'
  const text = (english: string, french: string) => fr ? french : english
  const { data, error, loading, run } = useData(load, { checks: [], subscriptions: [], payments: [] as Payment[] })
  const [form, setForm] = useState({ subscription: '', requested_on: today(), channel: '', reference: '', notes: '' })

  async function submit(event: FormEvent) {
    event.preventDefault()
    const sub = data.subscriptions.find((s) => s.id === form.subscription)
    if (!sub || sub.frequency === 'one_time') return
    const saved = await run(async () => {
      await addCheck({
        service_name: sub.name, amount: sub.amount, currency: sub.currency, billing_cycle: sub.frequency as Cycle,
        requested_on: form.requested_on, channel: form.channel.trim(), reference: form.reference.trim(), notes: form.notes.trim(),
      } satisfies CancellationClaim & Omit<CancellationCheck, 'id'>)
      await updateTrackedSubscriptionStatus(sub.id, 'cancelled')
    })
    if (saved) setForm({ subscription: '', requested_on: today(), channel: '', reference: '', notes: '' })
  }

  return (
    <ProPage title={text("Verified cancellation", "Résiliation vérifiée")} loading={loading} error={error}
      description={text("Record a cancellation, then import your next bank statement. We check that the charge really stopped.", "Enregistrez une résiliation, puis importez votre prochain relevé bancaire. Nous vérifions que le prélèvement a bien cessé.")}>
      <Panel title={text("Record a cancellation request", "Enregistrer une demande de résiliation")}>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label={text("Subscription", "Abonnement")}>
            <select required className={inputClass} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
              <option value="">{text("Choose…", "Choisir…")}</option>
              {data.subscriptions.filter((s) => s.frequency !== 'one_time').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label={text("Date of the request", "Date de la demande")}>
            <input required type="date" max={today()} className={inputClass} value={form.requested_on} onChange={(e) => setForm({ ...form, requested_on: e.target.value })} />
          </Field>
          <Field label={text("How you cancelled", "Mode de résiliation")}>
            <input maxLength={120} className={inputClass} placeholder={text("Website, email, letter…", "Site web, e-mail, courrier…")} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} />
          </Field>
          <Field label={text("Confirmation reference", "Référence de confirmation")}>
            <input maxLength={200} className={inputClass} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          </Field>
          <div className="sm:col-span-2"><Field label={text("Notes kept as evidence", "Notes conservées comme preuve")}>
            <input maxLength={2000} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field></div>
          <div><Button type="submit">{text("Start checking", "Commencer la vérification")}</Button></div>
        </form>
      </Panel>
      <Panel title={text("Your checks", "Vos vérifications")} flush>
        {data.checks.length === 0 && <p className="p-5 text-[13px] text-ink-3">{text("No cancellation recorded yet.", "Aucune résiliation enregistrée pour le moment.")}</p>}
        <ul className="divide-y divide-line">
          {data.checks.map((check) => {
            const result = checkCancellation(check, data.payments)
            const [label, tone] = STATUS[result.status]
            return (
              <li key={check.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{check.service_name}</p>
                  <p className="text-[12px] text-ink-3">
                    {text("Requested", "Demandée le")} {check.requested_on} · {formatMoney(check.amount, check.currency, language)} ·{' '}
                    {result.status === 'waiting' ? text(`needs statements up to ${result.verifiableOn}`, `relevés requis jusqu’au ${result.verifiableOn}`) : text(`statements read up to ${result.coveredUntil}`, `relevés analysés jusqu’au ${result.coveredUntil}`)}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${tone}`}>{text(label, label === "Still charged" ? "Toujours prélevé" : label === "Verified" ? "Vérifié" : "En attente d’un relevé")}</span>
                {result.status === 'still-charged' && (
                  <Button size="sm" onClick={() => downloadFile(`claim-${check.requested_on}.txt`, claimLetter(check, result.charges, user?.name ?? '', language), 'text/plain;charset=utf-8')}>
                    {text("Download claim", "Télécharger la réclamation")}
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(text('Delete this check?', 'Supprimer cette vérification ?'))) void run(() => removeCheck(check.id)) }}>{text("Delete", "Supprimer")}</Button>
              </li>
            )
          })}
        </ul>
      </Panel>
      <p className="text-[12px] text-ink-3">{text("Matching uses the service name in your bank labels. Check your statement before sending a claim.", "La correspondance utilise le nom du service dans les libellés bancaires. Vérifiez votre relevé avant d’envoyer une réclamation.")}</p>
    </ProPage>
  )
}
