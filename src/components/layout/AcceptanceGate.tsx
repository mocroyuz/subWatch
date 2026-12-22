import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { legal } from '../../data/legal'
import { errorMessage } from '../../lib/pro'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'

/** Records which version of the Terms each account accepted, whatever the sign-in method. */
export function AcceptanceGate({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const [needed, setNeeded] = useState<boolean | null>(null)
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState('')
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    let active = true
    void supabase.from('legal_acceptances').select('id').eq('user_id', userId).eq('terms_version', legal.termsVersion).maybeSingle()
      // If the check itself fails, never lock people out of their account.
      .then(({ data, error: failure }) => { if (active) setNeeded(!failure && !data) })
    return () => { active = false }
  }, [userId])

  async function accept() {
    const { error: failure } = await supabase.from('legal_acceptances').insert({ user_id: userId, terms_version: legal.termsVersion })
    if (failure && failure.code !== '23505') return setError(errorMessage(failure))
    setNeeded(false)
  }

  if (needed === null) return <p role="status" className="grid min-h-[50vh] place-items-center text-sm text-ink-2">Loading…</p>
  if (!needed) return children
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 text-ink shadow-md">
        <h1 className="text-xl font-semibold">Terms of Service</h1>
        <label className="mt-4 flex items-start gap-3 text-sm leading-6 text-ink-2">
          <input type="checkbox" className="mt-1 size-4 accent-[#f7d11e]" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          <span>I accept the <Link className="font-medium underline" to="/terms" target="_blank">Terms of Service</Link> and have read the <Link className="font-medium underline" to="/privacy" target="_blank">Privacy Policy</Link>.</span>
        </label>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <div className="mt-5 flex gap-2">
          <Button disabled={!checked} onClick={() => void accept()}>Continue</Button>
          <Button variant="ghost" onClick={() => void logout()}>Log out</Button>
        </div>
      </div>
    </main>
  )
}
