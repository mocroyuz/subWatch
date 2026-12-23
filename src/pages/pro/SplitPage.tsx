import { useState, type FormEvent } from 'react'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { addSplit, listSplits, removeSplit, setPaidMonths, type SplitMember } from '../../services/proService'
import { Field, ProPage, inputClass, useData } from './shared'
import { useLanguage } from '../../context/LanguageContext'

async function load() {
  const [subscriptions, members] = await Promise.all([listTrackedSubscriptions(), listSplits()])
  return { subscriptions, members }
}

export function SplitPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const text = (english: string, french: string) => fr ? french : english
  const { data, error, loading, run } = useData(load, { subscriptions: [], members: [] as SplitMember[] })
  const [form, setForm] = useState({ subscription: '', name: '', share: '' })
  const [copied, setCopied] = useState('')
  const month = today().slice(0, 7)
  const currencyOf = (id: string) => data.subscriptions.find((s) => s.id === id)?.currency ?? 'EUR'
  const owed = data.members.filter((m) => !m.paid_months.includes(month)).map((m) => ({ amount: m.share_amount, currency: currencyOf(m.subscription_id) }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (await run(() => addSplit({ subscription_id: form.subscription, name: form.name.trim(), share_amount: Number(form.share) }))) {
      setForm({ ...form, name: '', share: '' })
    }
  }

  async function copyReminder(member: SplitMember, service: string) {
    const reminder = fr ? `Bonjour ${member.name}, ta part de ${service} pour ${month} est de ${formatMoney(member.share_amount, currencyOf(member.subscription_id), language)}. Peux-tu me l’envoyer quand tu peux ? Merci !` : `Hi ${member.name}, your share of ${service} for ${month} is ${formatMoney(member.share_amount, currencyOf(member.subscription_id), language)}. Could you send it when you can? Thanks!`
    try {
      await navigator.clipboard.writeText(reminder)
      setCopied(member.id)
    } catch {
      window.prompt(text("Copy this reminder:", "Copiez ce rappel :"), reminder)
    }
  }

  return (
    <ProPage title={text("Split and get paid back", "Partager les frais et être remboursé")} loading={loading} error={error} description={text("Set each person's share, track who has paid this month and send a reminder.", "Définissez la part de chacun, suivez les paiements du mois et envoyez des rappels.")}>
      <Panel title={text(`Still owed for ${month}: ${sumByCurrency(owed, language)}`, `Reste à payer pour ${month} : ${sumByCurrency(owed, language)}`)} flush>
        {data.members.length === 0 && <p className="p-5 text-[13px] text-ink-3">{text("No one added yet.", "Aucune personne ajoutée pour le moment.")}</p>}
        <ul className="divide-y divide-line">
          {data.members.map((member) => {
            const service = data.subscriptions.find((s) => s.id === member.subscription_id)?.name ?? 'Subscription'
            const paid = member.paid_months.includes(month)
            return (
              <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{member.name} · {service}</p>
                  <p className="text-[12px] text-ink-3">{formatMoney(member.share_amount, currencyOf(member.subscription_id), language)} {text("per month", "par mois")} · {member.paid_months.length} {text("months paid", "mois payés")}</p>
                </div>
                <Button size="sm" variant={paid ? 'secondary' : 'primary'} aria-pressed={paid}
                  onClick={() => void run(() => setPaidMonths(member.id, paid ? member.paid_months.filter((m) => m !== month) : [...member.paid_months, month].slice(-120)))}>
                  {paid ? text('Paid ✓', 'Payé ✓') : text('Mark paid', 'Marquer comme payé')}
                </Button>
                {!paid && <Button size="sm" variant="secondary" onClick={() => void copyReminder(member, service)}>{copied === member.id ? text('Copied', 'Copié') : text('Copy reminder', 'Copier le rappel')}</Button>}
                <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(text(`Remove ${member.name}?`, `Retirer ${member.name} ?`))) void run(() => removeSplit(member.id)) }}>{text("Remove", "Retirer")}</Button>
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel title={text("Add a person", "Ajouter une personne")}>
        <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_140px_auto]">
          <Field label={text("Subscription", "Abonnement")}>
            <select required className={inputClass} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
              <option value="">{text("Choose…", "Choisir…")}</option>
              {data.subscriptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label={text("Name", "Nom")}><input required maxLength={80} className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={text("Monthly share", "Part mensuelle")}><input required type="number" step="0.01" min="0.01" className={inputClass} value={form.share} onChange={(e) => setForm({ ...form, share: e.target.value })} /></Field>
          <Button type="submit">{text("Add", "Ajouter")}</Button>
        </form>
      </Panel>
    </ProPage>
  )
}
