import { useState, type FormEvent } from 'react'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { normalizeName } from '../../lib/insights'
import { formatMoney, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { getRadar, reportPrice, withdrawReports, type PriceSignal } from '../../services/proService'
import { useAuth } from '../../context/AuthContext'
import { Field, ProPage, inputClass, useData } from './shared'

async function load() {
  const [subscriptions, signals] = await Promise.all([listTrackedSubscriptions(), getRadar()])
  return { subscriptions, signals }
}

export function PriceRadarPage() {
  const { user } = useAuth()
  const { data, error, loading, run } = useData(load, { subscriptions: [], signals: [] as PriceSignal[] })
  const [form, setForm] = useState({ subscription: '', old: '', next: '', month: today().slice(0, 7), consent: false })
  const [sent, setSent] = useState(false)
  const mine = new Set(data.subscriptions.map((s) => normalizeName(s.name)))
  const relevant = data.signals.filter((s) => mine.has(s.service_key))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const sub = data.subscriptions.find((s) => s.id === form.subscription)
    if (!sub || sub.frequency === 'one_time' || !form.consent) return
    setSent(await run(() => reportPrice({
      service_key: normalizeName(sub.name), currency: sub.currency, billing_cycle: sub.frequency,
      old_amount: Number(form.old), new_amount: Number(form.next), effective_month: `${form.month}-01`,
    })))
  }

  return (
    <ProPage title="Price radar" loading={loading} error={error}
      description="Price changes reported by other members on services you pay for, before they reach your renewal.">
      <Panel title="Alerts for your services" flush>
        {relevant.length === 0 && <p className="p-5 text-[13px] text-ink-3">No confirmed change yet. A change appears once at least 3 members report the same one.</p>}
        <ul className="divide-y divide-line">
          {relevant.map((s) => (
            <li key={`${s.service_key}-${s.effective_month}-${s.new_amount}-${s.currency}-${s.billing_cycle}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
              <span className="font-semibold capitalize">{s.service_key}</span>
              <span>{formatMoney(s.old_amount, s.currency)} → <mark className="rounded bg-brand px-1 text-ink">{formatMoney(s.new_amount, s.currency)}</mark> ({s.billing_cycle}), {s.effective_month.slice(0, 7)}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Report a price change" description="Only the service, prices and month are compared. Your name is never shown.">
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Service">
            <select required className={inputClass} value={form.subscription} onChange={(e) => setForm({ ...form, subscription: e.target.value })}>
              <option value="">Choose…</option>
              {data.subscriptions.filter((s) => s.frequency !== 'one_time').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Month of the change"><input required type="month" className={inputClass} value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} /></Field>
          <Field label="Old price"><input required type="number" step="0.01" min="0.01" className={inputClass} value={form.old} onChange={(e) => setForm({ ...form, old: e.target.value })} /></Field>
          <Field label="New price"><input required type="number" step="0.01" min="0.01" className={inputClass} value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} /></Field>
          <label className="flex items-start gap-2 text-[12px] text-ink-2 sm:col-span-2">
            <input required type="checkbox" className="mt-0.5 size-4 accent-[#f7d11e]" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            I agree to share this price change anonymously with other members. I can withdraw it at any time.
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit">Share</Button>
            {user && <Button type="button" variant="ghost" onClick={() => void run(() => withdrawReports(user.id)).then((ok) => ok && setSent(false))}>Withdraw all my reports</Button>}
            {sent && <span role="status" className="text-[12px] text-ink-2">Thanks, your report was saved.</span>}
          </div>
        </form>
      </Panel>
    </ProPage>
  )
}
