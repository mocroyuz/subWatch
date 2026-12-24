import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { legal } from '../../data/legal'
import { downloadFile, errorMessage } from '../../lib/pro'
import { supabase } from '../../lib/supabase'
import { useSeo } from '../../seo/seo'
import { ContactEmail, LegalLink } from './LegalDocument'

const COPY = {
  cancellation: {
    title: 'Cancel your contract', french: 'Résilier votre contrat', confirm: 'Confirm cancellation notice',
    intro: 'Cancel a paid plan online. You do not need to sign in.', details: 'Reason or requested date (optional)',
  },
  withdrawal: {
    title: 'Withdraw from contract', french: 'Renoncer au contrat', confirm: 'Confirm withdrawal',
    intro: 'Withdraw within 14 days of subscribing, without giving a reason. You do not need to sign in.', details: 'Order date or reference (optional)',
  },
}
const inputClass = 'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink'

export function PlanRequestPage({ kind }: { kind: keyof typeof COPY }) {
  const { user } = useAuth()
  const copy = COPY[kind]
  useSeo({ path: kind === 'cancellation' ? '/cancel-subscription' : '/withdraw', language: 'fr', title: `${copy.french} | Banana Sub`, description: '', noindex: true })
  const [form, setForm] = useState({ full_name: '', email: '', plan: 'pro', details: '' })
  const [step, setStep] = useState<'form' | 'review' | 'done'>('form')
  const [receipt, setReceipt] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  function review(event: FormEvent) {
    event.preventDefault()
    setError('')
    setStep('review')
  }

  async function send() {
    setSending(true)
    setError('')
    const id = crypto.randomUUID()
    const { error: failure } = await supabase.from('plan_requests').insert({
      id, kind, user_id: user?.id ?? null, full_name: form.full_name.trim(), email: form.email.trim(), plan: form.plan, details: form.details.trim() || null,
    })
    setSending(false)
    if (failure) return setError(errorMessage(failure))
    setReceipt([`${legal.productName}: ${copy.title}`, `Reference: ${id}`, `Sent: ${new Date().toISOString()}`,
      `Name: ${form.full_name}`, `Email: ${form.email}`, `Plan: ${form.plan}`, form.details && `Details: ${form.details}`].filter(Boolean).join('\n'))
    setStep('done')
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight">{copy.title}</h1>
      <p lang="fr" className="mt-1 text-sm font-medium text-ink-3">{copy.french}</p>
      <p className="mt-4 text-sm leading-6 text-ink-2">{copy.intro} See the <LegalLink to="/sales-terms">Terms of Sale</LegalLink>.</p>

      {error && <p role="alert" className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error} You can also write to <ContactEmail subject={copy.title} />.</p>}

      {step === 'form' && (
        <form onSubmit={review} className="mt-8 grid gap-4 text-sm font-medium">
          <label className="grid gap-1.5">Full name<input required maxLength={120} autoComplete="name" className={inputClass} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
          <label className="grid gap-1.5">Email of the account<input required type="email" maxLength={254} autoComplete="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="grid gap-1.5">Plan<select className={inputClass} value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}><option value="pro">Pro</option><option value="premium">Premium</option></select></label>
          <label className="grid gap-1.5">{copy.details}<input maxLength={1000} className={inputClass} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} /></label>
          <Button type="submit" size="lg">Continue</Button>
        </form>
      )}
      {step === 'review' && (
        <div className="mt-8 rounded-2xl border border-line p-5 text-sm shadow-sm">
          <p className="font-semibold">Check your notice</p>
          <p className="mt-2 text-ink-2">{form.full_name} · {form.email} · {form.plan}{form.details ? ` · ${form.details}` : ''}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button disabled={sending} onClick={() => void send()}>{sending ? 'Sending…' : copy.confirm}</Button>
            <Button variant="ghost" onClick={() => setStep('form')}>Edit</Button>
          </div>
        </div>
      )}
      {step === 'done' && (
        <div role="status" className="mt-8 rounded-2xl border border-line p-5 text-sm shadow-sm">
          <p className="font-semibold">Your notice was recorded.</p>
          <p className="mt-2 text-ink-2">Keep this receipt as proof of the date and content.</p>
          <Button className="mt-4" onClick={() => downloadFile(`${kind}-receipt.txt`, receipt, 'text/plain;charset=utf-8')}>Download receipt</Button>
        </div>
      )}
    </div>
  )
}
