import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { useAuth } from '../../context/AuthContext'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="truncate text-sm text-ink">{value}</dd>
    </div>
  )
}

export function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <PageHeader title="Settings" description="Your account details and plan." />
      <div className="max-w-2xl space-y-6">
        <Panel title="Account">
          <dl className="-my-3 divide-y divide-line">
            <Row label="Name" value={user?.name ?? ''} />
            <Row label="Email" value={user?.email ?? ''} />
            <Row label="Currency" value="Euro (€)" />
          </dl>
        </Panel>

        <Panel title="Plan" description="Pricing shown is for illustration while the product is in development.">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink">Free</p>
              <p className="text-[13px] text-ink-2">Up to 5 subscriptions</p>
            </div>
            <a href="/#pricing" className="text-[13px] font-medium text-ink underline underline-offset-4">
              Compare plans
            </a>
          </div>
        </Panel>

        <Panel title="Session">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[13px] text-ink-2">Sign out of Banana Sub on this device.</p>
            <Button variant="secondary" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </Panel>
      </div>
    </>
  )
}
