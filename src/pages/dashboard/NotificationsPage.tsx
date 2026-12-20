import { useState } from 'react'
import { Bell, PiggyBank, TrendingUp } from 'lucide-react'
import { CheckboxField } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { notifications } from '../../data/mock'
import { formatRelativeDays } from '../../lib/format'
import type { AppNotification } from '../../types'

const icons: Record<AppNotification['kind'], typeof Bell> = {
  renewal: Bell,
  price: TrendingUp,
  saving: PiggyBank,
}

export function NotificationsPage() {
  const [prefs, setPrefs] = useState({ renewals: true, prices: true, savings: false })

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Recent alerts and the kinds of updates you want to receive."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel title="Recent" flush>
          <ul className="divide-y divide-line">
            {notifications.map((item) => {
              const Icon = icons[item.kind]
              return (
                <li key={item.id} className="flex gap-3 px-4 py-3.5 sm:px-5">
                  <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-2">
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-[13px] text-ink-2">{item.body}</p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-3">{formatRelativeDays(item.date)}</span>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Email preferences">
          <div className="space-y-4">
            <CheckboxField
              label="Upcoming renewals"
              checked={prefs.renewals}
              onChange={(e) => setPrefs({ ...prefs, renewals: e.target.checked })}
            />
            <CheckboxField
              label="Price increases"
              checked={prefs.prices}
              onChange={(e) => setPrefs({ ...prefs, prices: e.target.checked })}
            />
            <CheckboxField
              label="New savings opportunities"
              checked={prefs.savings}
              onChange={(e) => setPrefs({ ...prefs, savings: e.target.checked })}
            />
          </div>
        </Panel>
      </div>
    </>
  )
}
