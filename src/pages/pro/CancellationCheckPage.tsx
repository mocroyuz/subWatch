import { useState, type FormEvent } from 'react'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { checkCancellation, type CancellationClaim, type Cycle, type Payment } from '../../lib/insights'
import { downloadFile, formatMoney, today } from '../../lib/pro'
import { listImportedTransactions } from '../../services/financeService'
import { listTrackedSubscriptions, updateTrackedSubscriptionStatus } from '../../services/subscriptionService'
import { addCheck, listChecks, removeCheck, type CancellationCheck } from '../../services/proService'
import { useAuth } from '../../context/AuthContext'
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

function claimLetter(check: CancellationCheck, charges: Payment[], name: string) {
  return [
    `Subject: Charges after my cancellation of ${check.service_name}`, '', 'Hello,', '',
    `I asked to cancel my ${check.service_name} subscription on ${check.requested_on}` +
      `${check.channel ? ` via ${check.channel}` : ''}${check.reference ? ` (reference: ${check.reference})` : ''}.`,
    'I have nevertheless been charged since that date:',
    ...charges.map((c) => `- ${c.transaction_date}: ${formatMoney(c.amount, c.currency)} (${c.description})`),
    '', 'Please confirm the cancellation in writing and refund these amounts.', '',
    check.notes ? `My notes: ${check.notes}` : '', 'Regards,', name,
  ].join('\n')
}

export function CancellationCheckPage() {
  const { user } = useAuth()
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
    <ProPage title="Verified cancellation" loading={loading} error={error}
      description="Record a cancellation, then import your next bank statement. We check that the charge really stopped.">
      <Panel title="Record a cancellation request">
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Subscription">
            <select required className={inputClass} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
              <option value="">Choose…</option>
              {data.subscriptions.filter((s) => s.frequency !== 'one_time').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Date of the request">
            <input required type="date" max={today()} className={inputClass} value={form.requested_on} onChange={(e) => setForm({ ...form, requested_on: e.target.value })} />
          </Field>
          <Field label="How you cancelled">
            <input maxLength={120} className={inputClass} placeholder="Website, email, letter…" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} />
          </Field>
          <Field label="Confirmation reference">
            <input maxLength={200} className={inputClass} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          </Field>
          <div className="sm:col-span-2"><Field label="Notes kept as evidence">
            <input maxLength={2000} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field></div>
          <div><Button type="submit">Start checking</Button></div>
        </form>
      </Panel>
      <Panel title="Your checks" flush>
        {data.checks.length === 0 && <p className="p-5 text-[13px] text-ink-3">No cancellation recorded yet.</p>}
        <ul className="divide-y divide-line">
          {data.checks.map((check) => {
            const result = checkCancellation(check, data.payments)
            const [label, tone] = STATUS[result.status]
            return (
              <li key={check.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{check.service_name}</p>
                  <p className="text-[12px] text-ink-3">
                    Requested {check.requested_on} · {formatMoney(check.amount, check.currency)} ·{' '}
                    {result.status === 'waiting' ? `needs statements up to ${result.verifiableOn}` : `statements read up to ${result.coveredUntil}`}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${tone}`}>{label}</span>
                {result.status === 'still-charged' && (
                  <Button size="sm" onClick={() => downloadFile(`claim-${check.requested_on}.txt`, claimLetter(check, result.charges, user?.name ?? ''), 'text/plain;charset=utf-8')}>
                    Download claim
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => { if (window.confirm('Delete this check?')) void run(() => removeCheck(check.id)) }}>Delete</Button>
              </li>
            )
          })}
        </ul>
      </Panel>
      <p className="text-[12px] text-ink-3">Matching uses the service name in your bank labels. Check your statement before sending a claim.</p>
    </ProPage>
  )
}
