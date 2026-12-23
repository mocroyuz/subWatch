import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Bell, CheckCheck, Clock, Sparkles, TriangleAlert } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { useLanguage } from '../../context/LanguageContext'
import { localizeNotification } from '../../lib/localization'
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

function relativeDate(value: string, language: 'en' | 'fr') {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function NotificationsPage() {
  const { language } = useLanguage()
  const fr = language === 'fr'
  const text = (english: string, french: string) => fr ? french : english
  const [items, setItems] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setError('')
      setItems(await listNotifications())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text('Unable to load notifications.', 'Impossible de charger les notifications.'))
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
      setError(cause instanceof Error ? cause.message : text('Unable to update this notification.', 'Impossible de mettre à jour cette notification.'))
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
      setError(cause instanceof Error ? cause.message : text('Unable to update notifications.', 'Impossible de mettre à jour les notifications.'))
    } finally {
      setBusy(false)
    }
  }

  const unread = items.filter((item) => !item.read_at).length

  return (
    <>
      <PageHeader
        title={text("Notifications", "Notifications")}
        description={text("Renewal reminders, trial alerts and important account updates.", "Rappels de renouvellement, alertes de période d’essai et mises à jour importantes du compte.")}
      />
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-3">{fr ? `${unread} notification${unread === 1 ? '' : 's'} non lue${unread === 1 ? '' : 's'}` : `${unread} unread notification${unread === 1 ? '' : 's'}`}</p>
        <button type="button" onClick={() => void markAllRead()} disabled={!unread || busy}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white/70 px-3 text-xs font-semibold text-ink disabled:opacity-40">
          <CheckCheck className="size-3.5" /> {text("Mark all as read", "Tout marquer comme lu")}
        </button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Panel title={text("Recent alerts", "Alertes récentes")} flush>
        {loading ? <p className="px-5 py-10 text-sm text-ink-3">{text("Loading notifications…", "Chargement des notifications…")}</p> : items.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-3">{text("You’re all caught up. New account alerts will appear here.", "Vous êtes à jour. Les nouvelles alertes du compte apparaîtront ici.")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const Icon = alertIcon(item.alert_type)
              const notificationCopy = localizeNotification(item, language)
              return (
                <li key={item.id} className={`flex gap-3 px-4 py-4 sm:px-5 ${item.read_at ? '' : 'bg-[#f5f5f5]'}`}>
                  <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink-2">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">{notificationCopy.title}</p>
                      {!item.read_at && <span className="size-1.5 rounded-full bg-[#555555]" aria-label={text("Unread", "Non lue")} />}
                    </div>
                    {notificationCopy.message && <p className="mt-1 text-[13px] leading-5 text-ink-2">{notificationCopy.message}</p>}
                    <p className="mt-1.5 text-[11px] text-ink-3">{relativeDate(item.created_at, language)}</p>
                  </div>
                  {!item.read_at && <button type="button" onClick={() => void markRead(item)} disabled={busy} className="self-center text-xs font-semibold text-[#333333] hover:underline disabled:opacity-40">{text("Mark read", "Marquer comme lue")}</button>}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </>
  )
}
