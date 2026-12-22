import { useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { addDays, costPerUse, parseUsagePayload, type UsageDay } from '../../lib/insights'
import { formatMoney, today } from '../../lib/pro'
import { listTrackedSubscriptions } from '../../services/subscriptionService'
import { clearUsage, listUsage, saveUsage } from '../../services/proService'
import { useAuth } from '../../context/AuthContext'
import { Field, ProPage, inputClass, useData } from './shared'

async function load() {
  const [subscriptions, usage] = await Promise.all([listTrackedSubscriptions(), listUsage(addDays(today(), -29))])
  return { subscriptions, usage }
}

export function UsagePage() {
  const { user } = useAuth()
  const { hash } = useLocation()
  const navigate = useNavigate()
  const { data, error, loading, run } = useData(load, { subscriptions: [], usage: [] as UsageDay[] })
  const [form, setForm] = useState({ name: '', visits: '1' })
  // The extension passes its counts in the URL fragment, which is never sent to a server.
  const incoming = useMemo(() => (hash.startsWith('#usage=') ? parseUsagePayload(hash.slice(7)) : []), [hash])
  const active = data.subscriptions.filter((s) => s.status !== 'cancelled' && s.frequency !== 'one_time')

  async function importIncoming() {
    if (await run(() => saveUsage(incoming))) navigate('/app/usage', { replace: true })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const added = Number(form.visits)
    const day = today()
    const before = data.usage.find((u) => u.day === day && u.service_name === form.name)?.visits ?? 0
    await run(() => saveUsage([{ service_name: form.name, day, visits: Math.min(1000, before + added) }]))
  }

  return (
    <ProPage title="Cost per use" loading={loading} error={error} description="What each visit really cost you over the last 30 days.">
      {incoming.length > 0 && (
        <Panel title="Data from your browser extension">
          <p className="mb-3 text-[13px] text-ink-2">{incoming.length} daily counts for {[...new Set(incoming.map((u) => u.service_name))].join(', ')}. Nothing is saved until you confirm.</p>
          <div className="flex gap-2">
            <Button onClick={() => void importIncoming()}>Save to my account</Button>
            <Button variant="ghost" onClick={() => navigate('/app/usage', { replace: true })}>Discard</Button>
          </div>
        </Panel>
      )}
      <Panel title="Last 30 days" flush>
        {active.length === 0 && <p className="p-5 text-[13px] text-ink-3">Add a subscription first.</p>}
        <ul className="divide-y divide-line">
          {active.map((sub) => {
            const cost = costPerUse({ name: sub.name, amount: sub.amount, frequency: sub.frequency as 'monthly' }, data.usage, today())
            return (
              <li key={sub.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold">{sub.name}</p>
                  <p className="text-[12px] text-ink-3">{formatMoney(cost.monthly, sub.currency)} per month · {cost.visits} recorded visits</p>
                </div>
                <p className="text-right text-sm font-semibold">{cost.perVisit === null ? 'No visit recorded' : `${formatMoney(cost.perVisit, sub.currency)} / visit`}</p>
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel title="Add today's visits" description="For TV and mobile apps, which the browser extension cannot see.">
        <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-[1fr_120px_auto]">
          <Field label="Service">
            <select required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}>
              <option value="">Choose…</option>
              {active.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Visits"><input required type="number" min={1} max={100} className={inputClass} value={form.visits} onChange={(e) => setForm({ ...form, visits: e.target.value })} /></Field>
          <Button type="submit">Add</Button>
        </form>
      </Panel>
      {data.usage.length > 0 && user && (
        <Button variant="ghost" onClick={() => { if (window.confirm('Delete all recorded usage?')) void run(() => clearUsage(user.id)) }}>Delete my usage data</Button>
      )}
    </ProPage>
  )
}
