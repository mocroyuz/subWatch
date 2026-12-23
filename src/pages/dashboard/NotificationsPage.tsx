import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Bell, Clock, Sparkles, TriangleAlert } from 'lucide-react'
import { Empty, Row, Rows, ToolPage, lineButton, quietButton, useText } from '../../components/tools/kit'
import { localizeNotification } from '../../lib/localization'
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
  const { language, text } = useText()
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
    <ToolPage title={text('Notifications', 'Notifications')} loading={loading} error={error}
      description={text('Payments to come, trials that end and cheaper offers.', 'Paiements à venir, essais qui se terminent et offres moins chères.')}
      action={unread > 0 && <button type="button" onClick={() => void markAllRead()} disabled={busy} className={lineButton}>{text('Mark all as read', 'Tout marquer comme lu')}</button>}>
      <div className="mt-9">
        {items.length === 0 && !error && <Empty title={text('You are up to date', 'Vous êtes à jour')}>{text('New alerts will appear here.', 'Les nouvelles alertes apparaîtront ici.')}</Empty>}
        {items.length > 0 && <Rows>{items.map((item) => {
          const Icon = alertIcon(item.alert_type)
          const copy = localizeNotification(item, language)
          return (
            <Row key={item.id} dim={Boolean(item.read_at)} title={copy.title} meta={<>{copy.message && <span className="block">{copy.message}</span>}{relativeDate(item.created_at, language)}</>}
              leading={<span className="relative grid size-12 shrink-0 place-items-center rounded-[14px] bg-[var(--cb-well)]"><Icon size={18} aria-hidden="true" />{!item.read_at && <span role="img" aria-label={text('Unread', 'Non lue')} className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-[#f7d11e]" />}</span>}>
              {!item.read_at && <button type="button" onClick={() => void markRead(item)} disabled={busy} className={quietButton}>{text('Mark as read', 'Marquer comme lue')}</button>}
            </Row>
          )
        })}</Rows>}
      </div>
    </ToolPage>
  )
}
