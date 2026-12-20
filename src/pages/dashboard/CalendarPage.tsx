import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { UpcomingRenewalsList } from '../../components/dashboard/UpcomingRenewalsList'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { toISODate } from '../../lib/format'
import type { Subscription } from '../../types'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

/** Builds the visible grid (Monday-first), padded with days of adjacent months. */
function buildGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  const total = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) * 7
  return Array.from({ length: total }, (_, i) => new Date(year, month, 1 - offset + i))
}

export function CalendarPage() {
  const { subscriptions } = useSubscriptions()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const [todayISO] = useState(() => toISODate(new Date()))
  const days = useMemo(() => buildGrid(cursor.getFullYear(), cursor.getMonth()), [cursor])

  const byDate = useMemo(() => {
    const map = new Map<string, Subscription[]>()
    for (const sub of subscriptions) {
      if (sub.status === 'cancelled') continue
      map.set(sub.nextRenewal, [...(map.get(sub.nextRenewal) ?? []), sub])
    }
    return map
  }, [subscriptions])

  const inMonth = subscriptions
    .filter((s) => {
      const [y, m] = s.nextRenewal.split('-').map(Number)
      return s.status !== 'cancelled' && y === cursor.getFullYear() && m - 1 === cursor.getMonth()
    })
    .sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal))

  function shift(delta: number) {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  }

  return (
    <>
      <PageHeader
        title="Calendar"
        description="See when each subscription renews so no charge catches you by surprise."
      />

      <Panel flush>
        <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">{monthFormat.format(cursor)}</h2>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
            >
              Today
            </Button>
            <Button variant="secondary" size="sm" aria-label="Previous month" onClick={() => shift(-1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant="secondary" size="sm" aria-label="Next month" onClick={() => shift(1)}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-line bg-surface text-center text-xs font-medium text-ink-3">
          {weekdays.map((day) => (
            <div key={day} className="py-2">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((date, index) => {
            const iso = toISODate(date)
            const events = byDate.get(iso) ?? []
            const outside = date.getMonth() !== cursor.getMonth()
            return (
              <div
                key={iso}
                className={`min-h-16 border-b border-line p-1.5 sm:min-h-24 sm:p-2 ${
                  index % 7 !== 6 ? 'border-r' : ''
                } ${outside ? 'bg-surface' : ''}`}
              >
                <span
                  className={`inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${
                    iso === todayISO ? 'bg-ink font-semibold text-white' : outside ? 'text-ink-3' : 'text-ink'
                  }`}
                >
                  {date.getDate()}
                </span>
                <div className="mt-1 space-y-1">
                  {events.map((sub) => (
                    <div key={sub.id} title={sub.name} className="flex items-center gap-1.5 text-[11px] text-ink-2">
                      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: sub.brandColor }} />
                      <span className="hidden truncate sm:inline">{sub.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>

      <Panel title={`Renewals in ${monthFormat.format(cursor)}`} flush className="mt-6">
        {inMonth.length > 0 ? (
          <UpcomingRenewalsList subscriptions={inMonth} />
        ) : (
          <p className="px-5 py-8 text-center text-[13px] text-ink-3">No renewals this month.</p>
        )}
      </Panel>
    </>
  )
}
