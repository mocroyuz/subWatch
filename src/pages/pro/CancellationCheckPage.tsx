import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Download, Plus } from 'lucide-react'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { ConfirmButton, Dialog, Empty, Field, Row, Rows, Section, ToolPage, inkButton, inputStyle, lineButton, showDate, useText } from '../../components/tools/kit'
import { checkCancellation, type CancellationClaim, type CheckStatus, type Cycle, type Payment } from '../../lib/insights'
import { downloadFile, formatMoney, today } from '../../lib/pro'
import { listImportedTransactions } from '../../services/financeService'
import { listTrackedSubscriptions, updateTrackedSubscriptionStatus } from '../../services/subscriptionService'
import { addCheck, listChecks, removeCheck, type CancellationCheck } from '../../services/proService'
import { useAuth } from '../../context/AuthContext'
import type { TrackedSubscription } from '../../types'
import { useData } from './shared'

async function load() {
  const [checks, subscriptions, payments] = await Promise.all([listChecks(), listTrackedSubscriptions(), listImportedTransactions()])
  return { checks, subscriptions, payments: payments as Payment[] }
}

const STATUS: Record<CheckStatus, { label: [string, string]; dot: string }> = {
  'still-charged': { label: ['Still charged', 'Toujours prélevé'], dot: 'bg-[var(--cb-down)]' },
  verified: { label: ['Verified', 'Vérifié'], dot: 'bg-[#f7d11e]' },
  waiting: { label: ['Waiting', 'En attente'], dot: 'shadow-[inset_0_0_0_2px_var(--cb-faint)]' },
}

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

const blank = () => ({ subscription: '', requested_on: today(), channel: '', reference: '', notes: '' })

export function CancellationCheckPage() {
  const { user } = useAuth()
  const { language, text } = useText()
  const { data, error, loading, run } = useData(load, { checks: [] as CancellationCheck[], subscriptions: [] as TrackedSubscription[], payments: [] as Payment[] })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(blank())
  const recurring = data.subscriptions.filter((s) => s.frequency !== 'one_time')

  async function submit(event: FormEvent) {
    event.preventDefault()
    const sub = recurring.find((s) => s.id === form.subscription)
    if (!sub) return
    const saved = await run(async () => {
      await addCheck({
        service_name: sub.name, amount: sub.amount, currency: sub.currency, billing_cycle: sub.frequency as Cycle,
        requested_on: form.requested_on, channel: form.channel.trim(), reference: form.reference.trim(), notes: form.notes.trim(),
      } satisfies CancellationClaim & Omit<CancellationCheck, 'id'>)
      await updateTrackedSubscriptionStatus(sub.id, 'cancelled')
    })
    if (saved) { setForm(blank()); setOpen(false) }
  }

  const addButton = <button type="button" onClick={() => setOpen(true)} className={inkButton}><Plus size={17} aria-hidden="true" />{text('Record a cancellation', 'Enregistrer une résiliation')}</button>
  const waiting = data.checks.some((check) => checkCancellation(check, data.payments).status === 'waiting')

  return (
    <ToolPage title={text('Verified cancellation', 'Résiliation vérifiée')} loading={loading} error={error} action={data.checks.length > 0 && addButton}
      description={text('We read your bank statements to check that a cancelled service no longer charges you.', 'Nous lisons vos relevés bancaires pour vérifier qu’un service résilié ne vous prélève plus.')}>
      {data.checks.length === 0 && !error && (
        <div className="mt-9">{recurring.length
          ? <Empty title={text('No cancellation to check', 'Aucune résiliation à vérifier')} action={addButton}>{text('Record it here, then import your next statement. If you are still charged, you get a claim letter ready to send.', 'Enregistrez-la ici, puis importez votre relevé suivant. Si vous êtes encore prélevé, vous aurez une réclamation prête à envoyer.')}</Empty>
          : <Empty title={text('No subscription yet', 'Aucun abonnement pour le moment')} action={<Link to="/app/subscriptions" className={inkButton}>{text('Go to my subscriptions', 'Aller à mes abonnements')}</Link>} />}</div>
      )}
      {data.checks.length > 0 && (
        <Section title={text('Your checks', 'Vos vérifications')} action={waiting && <Link to="/app/import" className={lineButton}>{text('Import a statement', 'Importer un relevé')}</Link>}>
          <Rows>{data.checks.map((check) => {
            const result = checkCancellation(check, data.payments)
            const status = STATUS[result.status]
            return (
              <Row key={check.id} leading={<SubscriptionLogo name={check.service_name} className="!h-12 !w-12 !rounded-[14px]" />} title={check.service_name}
                meta={<>{text(`Cancelled on ${showDate(check.requested_on, language)}`, `Résilié le ${showDate(check.requested_on, language)}`)}<span className="block">{result.status === 'waiting'
                  ? text(`Import statements up to ${showDate(result.verifiableOn, language)}`, `Importez vos relevés jusqu’au ${showDate(result.verifiableOn, language)}`)
                  : result.status === 'verified' ? text(`No charge up to ${showDate(result.coveredUntil, language)}`, `Aucun prélèvement jusqu’au ${showDate(result.coveredUntil, language)}`)
                    : text(`${result.charges.length} ${result.charges.length === 1 ? 'charge' : 'charges'} since then`, `${result.charges.length} ${result.charges.length === 1 ? 'prélèvement' : 'prélèvements'} depuis`)}</span></>}
                value={<span className="inline-flex items-center gap-2 text-[15px]"><span aria-hidden="true" className={`size-2.5 rounded-full ${status.dot}`} />{text(...status.label)}</span>}>
                {result.status === 'still-charged' && (
                  <button type="button" className={lineButton} onClick={() => downloadFile(`claim-${check.requested_on}.txt`, claimLetter(check, result.charges, user?.name ?? '', language), 'text/plain;charset=utf-8')}>
                    <Download size={15} aria-hidden="true" />{text('Download claim', 'Télécharger la réclamation')}
                  </button>
                )}
                <ConfirmButton label={text('Delete', 'Supprimer')} onConfirm={() => void run(() => removeCheck(check.id))} />
              </Row>
            )
          })}</Rows>
          <p className="cb-muted mt-4 max-w-[68ch] text-[14px] leading-6">{text('We look for the service name in your bank labels. Check your statement before sending a claim.', 'Nous cherchons le nom du service dans vos libellés bancaires. Vérifiez votre relevé avant d’envoyer une réclamation.')}</p>
        </Section>
      )}
      {open && (
        <Dialog title={text('Record a cancellation', 'Enregistrer une résiliation')} onClose={() => setOpen(false)}>
          <form onSubmit={(event) => void submit(event)}>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field label={text('Subscription', 'Abonnement')}>
                <select required autoFocus className={inputStyle} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
                  <option value="">{text('Choose…', 'Choisir…')}</option>
                  {recurring.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label={text('Date of the request', 'Date de la demande')}><input required type="date" max={today()} className={inputStyle} value={form.requested_on} onChange={(e) => setForm({ ...form, requested_on: e.target.value })} /></Field>
              <Field label={text('How you cancelled', 'Mode de résiliation')}><input maxLength={120} className={inputStyle} placeholder={text('Website, email, letter…', 'Site web, e-mail, courrier…')} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} /></Field>
              <Field label={text('Confirmation number', 'Numéro de confirmation')}><input maxLength={200} className={inputStyle} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field>
              <Field wide label={text('Notes', 'Notes')}><input maxLength={2000} className={inputStyle} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            </div>
            {error && <p role="alert" className="mt-4 text-[14.5px] text-[var(--cb-down)]">{error}</p>}
            <p className="cb-muted mt-5 text-[14px] leading-6">{text('The subscription is also marked as cancelled in Banana Sub.', 'L’abonnement passe aussi en résilié dans Banana Sub.')}</p>
            <button type="submit" className={`${inkButton} mt-4`}>{text('Save', 'Enregistrer')}</button>
          </form>
        </Dialog>
      )}
    </ToolPage>
  )
}
