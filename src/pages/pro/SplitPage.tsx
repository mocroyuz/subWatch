import { useState, type FormEvent } from 'react'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { addSplit, listSplits, removeSplit, setPaidMonths, type SplitMember } from '../../services/proService'
import { Field, ProPage, inputClass, useData } from './shared'

async function load() {
  const [subscriptions, members] = await Promise.all([listTrackedSubscriptions(), listSplits()])
  return { subscriptions, members }
}

export function SplitPage() {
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
    const text = `Hi ${member.name}, your share of ${service} for ${month} is ${formatMoney(member.share_amount, currencyOf(member.subscription_id))}. Could you send it when you can? Thanks!`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(member.id)
    } catch {
      window.prompt('Copy this reminder:', text)
    }
  }

  return (
    <ProPage title="Split and get paid back" loading={loading} error={error} description="Set each person's share, track who has paid this month and send a reminder.">
      <Panel title={`Still owed for ${month}: ${sumByCurrency(owed)}`} flush>
        {data.members.length === 0 && <p className="p-5 text-[13px] text-ink-3">No one added yet.</p>}
        <ul className="divide-y divide-line">
          {data.members.map((member) => {
            const service = data.subscriptions.find((s) => s.id === member.subscription_id)?.name ?? 'Subscription'
            const paid = member.paid_months.includes(month)
            return (
              <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{member.name} · {service}</p>
                  <p className="text-[12px] text-ink-3">{formatMoney(member.share_amount, currencyOf(member.subscription_id))} per month · {member.paid_months.length} months paid</p>
                </div>
                <Button size="sm" variant={paid ? 'secondary' : 'primary'} aria-pressed={paid}
                  onClick={() => void run(() => setPaidMonths(member.id, paid ? member.paid_months.filter((m) => m !== month) : [...member.paid_months, month].slice(-120)))}>
                  {paid ? 'Paid ✓' : 'Mark paid'}
                </Button>
                {!paid && <Button size="sm" variant="secondary" onClick={() => void copyReminder(member, service)}>{copied === member.id ? 'Copied' : 'Copy reminder'}</Button>}
                <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Remove ${member.name}?`)) void run(() => removeSplit(member.id)) }}>Remove</Button>
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel title="Add a person">
        <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_140px_auto]">
          <Field label="Subscription">
            <select required className={inputClass} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
              <option value="">Choose…</option>
              {data.subscriptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Name"><input required maxLength={80} className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Monthly share"><input required type="number" step="0.01" min="0.01" className={inputClass} value={form.share} onChange={(e) => setForm({ ...form, share: e.target.value })} /></Field>
          <Button type="submit">Add</Button>
        </form>
      </Panel>
    </ProPage>
  )
}
