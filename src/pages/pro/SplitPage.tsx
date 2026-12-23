import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, Plus } from 'lucide-react'
import { ConfirmButton, Dialog, Empty, Field, Headline, Row, Rows, Section, ToolPage, inkButton, inputStyle, lineButton, quietButton, showDate, useText } from '../../components/tools/kit'
import { monthlyAmount, type Cycle } from '../../lib/insights'
import { formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { addSplit, listSplits, removeSplit, setPaidMonths, type SplitMember } from '../../services/proService'
import type { TrackedSubscription } from '../../types'
import { useData } from './shared'

async function load() {
  const [subscriptions, members] = await Promise.all([listTrackedSubscriptions(), listSplits()])
  return { subscriptions, members }
}

export function SplitPage() {
  const { language, text } = useText()
  const { data, error, loading, run } = useData(load, { subscriptions: [] as TrackedSubscription[], members: [] as SplitMember[] })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ subscription: '', name: '', share: '' })
  const [copied, setCopied] = useState('')
  const [toCopy, setToCopy] = useState('')
  const month = today().slice(0, 7)
  const monthName = showDate(`${month}-01`, language, { month: 'long' })
  const currencyOf = (id: string) => data.subscriptions.find((s) => s.id === id)?.currency ?? 'EUR'
  const share = (m: SplitMember) => ({ amount: m.share_amount, currency: currencyOf(m.subscription_id) })
  const unpaid = data.members.filter((m) => !m.paid_months.includes(month))
  const chosen = data.subscriptions.find((s) => s.id === form.subscription)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (await run(() => addSplit({ subscription_id: form.subscription, name: form.name.trim(), share_amount: Number(form.share) }))) {
      setForm({ subscription: '', name: '', share: '' })
      setOpen(false)
    }
  }

  async function copyReminder(member: SplitMember, service: string) {
    const amount = formatMoney(member.share_amount, currencyOf(member.subscription_id), language)
    const reminder = text(`Hi ${member.name}, your share of ${service} for ${monthName} is ${amount}. Could you send it when you can? Thanks!`, `Bonjour ${member.name}, ta part de ${service} pour ${monthName} est de ${amount}. Peux-tu me l’envoyer quand tu peux ? Merci !`)
    setToCopy('')
    try { await navigator.clipboard.writeText(reminder); setCopied(member.id) } catch { setToCopy(reminder) }
  }

  const addButton = <button type="button" onClick={() => setOpen(true)} className={inkButton}><Plus size={17} aria-hidden="true" />{text('Add a person', 'Ajouter une personne')}</button>

  return (
    <ToolPage title={text('Split costs', 'Partage des coûts')} loading={loading} error={error} action={data.members.length > 0 && addButton}
      description={text('Who owes you what, and who has paid this month.', 'Qui vous doit quoi, et qui a payé ce mois-ci.')}>
      {data.members.length === 0 && !error && (
        <div className="mt-9">{data.subscriptions.length
          ? <Empty title={text('You share with no one yet', 'Vous ne partagez avec personne pour le moment')} action={addButton}>{text('Add the people who use one of your subscriptions, with their share.', 'Ajoutez les personnes qui profitent d’un de vos abonnements, avec leur part.')}</Empty>
          : <Empty title={text('No subscription yet', 'Aucun abonnement pour le moment')} action={<Link to="/app/subscriptions" className={inkButton}>{text('Go to my subscriptions', 'Aller à mes abonnements')}</Link>}>{text('Add one, then split its cost here.', 'Ajoutez-en un, puis partagez son coût ici.')}</Empty>}</div>
      )}
      {data.members.length > 0 && <>
        <Headline label={text(`Still to receive for ${monthName}`, `Reste à recevoir pour ${monthName}`)} value={unpaid.length ? sumByCurrency(unpaid.map(share), language) : formatMoney(0, share(data.members[0]!).currency, language)}
          note={unpaid.length ? undefined : text('Everyone has paid.', 'Tout le monde a payé.')}
          others={[{ label: text('Per month', 'Par mois'), value: sumByCurrency(data.members.map(share), language) }, { label: text('Paid', 'Ont payé'), value: text(`${data.members.length - unpaid.length} of ${data.members.length}`, `${data.members.length - unpaid.length} sur ${data.members.length}`) }]} />
        <Section title={text('This month', 'Ce mois-ci')}>
          <Rows>{data.members.map((member) => {
            const service = data.subscriptions.find((s) => s.id === member.subscription_id)?.name ?? text('Subscription', 'Abonnement')
            const paid = member.paid_months.includes(month)
            return (
              <Row key={member.id} actionsWidth="sm:w-[330px]" title={member.name} meta={service} value={formatMoney(member.share_amount, currencyOf(member.subscription_id), language)}
                leading={<span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--cb-well)] text-[16px] font-semibold">{member.name.charAt(0).toUpperCase()}</span>}>
                {!paid && <button type="button" onClick={() => void copyReminder(member, service)} className={quietButton}><Copy size={15} aria-hidden="true" />{copied === member.id ? text('Copied', 'Copié') : text('Reminder', 'Rappel')}</button>}
                <button type="button" aria-pressed={paid} className={paid ? 'cb-btn cb-btn-ink !h-10' : lineButton}
                  onClick={() => void run(() => setPaidMonths(member.id, paid ? member.paid_months.filter((m) => m !== month) : [...member.paid_months, month].slice(-120)))}>
                  {paid && <Check size={15} aria-hidden="true" />}{paid ? text('Paid', 'Payé') : text('Mark as paid', 'Marquer payé')}
                </button>
                <ConfirmButton label={text('Remove', 'Retirer')} onConfirm={() => void run(() => removeSplit(member.id))} />
              </Row>
            )
          })}</Rows>
          {toCopy && <div role="status" className="mt-4"><p className="cb-muted text-[14px]">{text('Your browser blocks copying. Select this message:', 'Votre navigateur bloque la copie. Sélectionnez ce message :')}</p><p className="mt-2 select-all rounded-[14px] bg-[var(--cb-well)] p-4 text-[15px]">{toCopy}</p></div>}
        </Section>
      </>}
      {open && (
        <Dialog title={text('Add a person', 'Ajouter une personne')} onClose={() => setOpen(false)}>
          <form onSubmit={(event) => void submit(event)} className="grid gap-5">
            <Field label={text('Name', 'Prénom')}><input required autoFocus maxLength={80} className={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label={text('Subscription', 'Abonnement')}>
              <select required className={inputStyle} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
                <option value="">{text('Choose…', 'Choisir…')}</option>
                {data.subscriptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={text('Share per month', 'Part par mois')} hint={chosen && chosen.frequency !== 'one_time' ? text(`${chosen.name} costs ${formatMoney(monthlyAmount(chosen.amount, chosen.frequency as Cycle), chosen.currency, language)} per month.`, `${chosen.name} coûte ${formatMoney(monthlyAmount(chosen.amount, chosen.frequency as Cycle), chosen.currency, language)} par mois.`) : undefined}>
              <input required type="number" inputMode="decimal" step="0.01" min="0.01" className={inputStyle} value={form.share} onChange={(e) => setForm({ ...form, share: e.target.value })} />
            </Field>
            {error && <p role="alert" className="text-[14.5px] text-[var(--cb-down)]">{error}</p>}
            <div><button type="submit" className={inkButton}>{text('Add', 'Ajouter')}</button></div>
          </form>
        </Dialog>
      )}
    </ToolPage>
  )
}
