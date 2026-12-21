import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Bell, CheckCheck, Clock, Sparkles, TriangleAlert } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '../../services/notificationService'

function alertIcon(type: AppNotification['alert_type']) {
  if (type === 'price_increase') return ArrowUp
  if (type === 'price_decrease') return ArrowDown
  if (type === 'trial_ending') return TriangleAlert
  if (type === 'alternative_found') return Sparkles
  if (type === 'renewal') return Clock
  return Bell
}

function relativeDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function NotificationsPage() {
  const [items, setItems] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setError('')
      setItems(await listNotifications())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  async function markRead(item: AppNotification) {
    if (item.read_at) return
    setBusy(true)
    try {
      await markNotificationRead(item.id)
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, read_at: new Date().toISOString() } : entry))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update this notification.')
    } finally {
      setBusy(false)
    }
  }

  async function markAllRead() {
    setBusy(true)
    try {
      await markAllNotificationsRead()
      const now = new Date().toISOString()
      setItems((current) => current.map((entry) => ({ ...entry, read_at: entry.read_at ?? now })))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update notifications.')
    } finally {
      setBusy(false)
    }
  }

  const unread = items.filter((item) => !item.read_at).length

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Renewal reminders, trial alerts and price changes recorded for your account."
      />
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-3">{unread} unread notification{unread === 1 ? '' : 's'}</p>
        <button type="button" onClick={() => void markAllRead()} disabled={!unread || busy}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white/70 px-3 text-xs font-semibold text-ink disabled:opacity-40">
          <CheckCheck className="size-3.5" /> Mark all as read
        </button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Panel title="Recent alerts" flush>
        {loading ? <p className="px-5 py-10 text-sm text-ink-3">Loading notifications…</p> : items.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-3">You’re all caught up. New account alerts will appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const Icon = alertIcon(item.alert_type)
              return (
                <li key={item.id} className={`flex gap-3 px-4 py-4 sm:px-5 ${item.read_at ? '' : 'bg-[#f3f8f4]'}`}>
                  <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink-2">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">{item.title}</p>
                      {!item.read_at && <span className="size-1.5 rounded-full bg-[#27835c]" aria-label="Unread" />}
                    </div>
                    {item.message && <p className="mt-1 text-[13px] leading-5 text-ink-2">{item.message}</p>}
                    <p className="mt-1.5 text-[11px] text-ink-3">{relativeDate(item.created_at)}</p>
                  </div>
                  {!item.read_at && <button type="button" onClick={() => void markRead(item)} disabled={busy} className="self-center text-xs font-semibold text-[#286347] hover:underline disabled:opacity-40">Mark read</button>}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </>
  )
}
