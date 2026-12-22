import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { downloadFile, errorMessage, today } from '../../lib/pro'
import { deleteMyAccount, exportMyData } from '../../services/accountService'

export function DataPrivacyPage() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState<'export' | 'delete' | ''>('')
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')

  async function act(kind: 'export' | 'delete', action: () => Promise<void>) {
    setBusy(kind)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Your data" description="Download everything we hold about you, or delete your account." />
      {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger">{error}</p>}
      <Panel title="Export" description="A JSON file with your account, subscriptions, imports, bills and history.">
        <Button disabled={!!busy} onClick={() => void act('export', async () => {
          downloadFile(`subwatch-data-${today()}.json`, JSON.stringify(await exportMyData(), null, 2), 'application/json')
        })}>{busy === 'export' ? 'Preparing…' : 'Download my data'}</Button>
      </Panel>
      <Panel title="Delete my account" description="This is permanent. Your data cannot be recovered. A paid plan must be cancelled separately.">
        <label className="grid gap-1.5 text-[12px] font-medium text-ink-2">Type DELETE to confirm
          <input className="h-10 rounded-xl border border-line px-3 text-sm" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        </label>
        <button type="button" disabled={confirmation !== 'DELETE' || !!busy}
          onClick={() => void act('delete', async () => { await deleteMyAccount(); navigate('/', { replace: true }); window.location.reload() })}
          className="mt-3 h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white disabled:opacity-40">
          {busy === 'delete' ? 'Deleting…' : 'Delete my account'}
        </button>
      </Panel>
    </div>
  )
}
