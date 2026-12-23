/** Dates of a subscription: when it began, when it is charged, when it ends. Pure, so it can be unit tested. */
import type { TrackedSubscription } from '../types'

type Frequency = TrackedSubscription['frequency']
type Lang = 'en' | 'fr'
const STEP_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 } as const

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parseISO = (value: string) => {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}
export const startOfToday = () => {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000)
/** Keeps the day, clamped to short months (31 Jan → 28 Feb → 31 Mar). */
export function addMonths(d: Date, n: number) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}
/** The date `n` billing cycles away. A one-time purchase has no cycle. */
export function addCycles(d: Date, frequency: Frequency, n: number) {
  if (frequency === 'one_time') return d
  return frequency === 'weekly' ? addDays(d, 7 * n) : addMonths(d, STEP_MONTHS[frequency] * n)
}

const hasEnded = (s: TrackedSubscription, today: Date) => Boolean(s.endDate && s.endDate < iso(today))
export const isBilled = (s: TrackedSubscription, today = startOfToday()) =>
  (s.status === 'active' || s.status === 'trial') && !hasEnded(s, today)

/** Charge dates from `anchor`, one per billing cycle, up to `to`. */
function series(anchorISO: string, frequency: Frequency, to: Date): Date[] {
  const anchor = parseISO(anchorISO)
  const out: Date[] = []
  for (let k = 0; k < 2000; k++) {
    const date = addCycles(anchor, frequency, k)
    if (date > to) break
    out.push(date)
    if (frequency === 'one_time') break
  }
  return out
}

/**
 * Charges between `from` and `to`. History starts at the last payment the user reported;
 * nothing earlier is invented. A next date set by hand takes over the schedule from that day.
 * Nothing is charged once the subscription has ended.
 */
export function chargesBetween(sub: TrackedSubscription, from: Date, to: Date, today = startOfToday()): Date[] {
  const { lastPaymentDate: last, nextRenewal: next, frequency } = sub
  let dates: Date[] = []
  if (next) {
    const limit = parseISO(next) < today ? parseISO(next) : today
    const before = last ? series(last, frequency, limit).filter((d) => d < limit) : []
    dates = [...before, ...series(next, frequency, to)]
  } else if (last) dates = series(last, frequency, to)
  return dates.filter((d) => d >= from && d <= to && (!sub.endDate || iso(d) < sub.endDate))
}

/** A charge is paid once its day has gone by, or when it is the payment the user reported. */
export const isPaid = (sub: TrackedSubscription, date: string, today = startOfToday()) => date < iso(today) || date === sub.lastPaymentDate

export function nextCharge(sub: TrackedSubscription, today = startOfToday()): Date | null {
  return chargesBetween(sub, today, addMonths(today, 24), today).find((d) => !isPaid(sub, iso(d), today)) ?? null
}

export interface Lifespan {
  start: Date | null
  /** False when the start is only the earliest date we know of. */
  startKnown: boolean
  /** null: renews until the user stops it. */
  end: Date | null
  /** False when the end is worked out from the last paid period. */
  endKnown: boolean
  next: Date | null
  /** The period being used now, from the last charge to the next one or the end. */
  period: { from: Date; to: Date } | null
}

export function lifespan(sub: TrackedSubscription, today = startOfToday()): Lifespan {
  const last = sub.lastPaymentDate ? parseISO(sub.lastPaymentDate) : null
  const planned = sub.nextRenewal ? parseISO(sub.nextRenewal) : null
  const start = sub.startDate ? parseISO(sub.startDate) : last ?? (planned && addCycles(planned, sub.frequency, -1))
  const stopped = sub.status === 'paused' || sub.status === 'cancelled'
  const paidUntil = last && sub.frequency !== 'one_time' ? addCycles(last, sub.frequency, 1) : last
  const end = sub.endDate ? parseISO(sub.endDate) : stopped ? paidUntil ?? start : null
  const next = isBilled(sub, today) ? nextCharge(sub, today) : null

  let period: Lifespan['period'] = null
  if (next && sub.frequency !== 'one_time') {
    const from = addCycles(next, sub.frequency, -1)
    period = { from: start && start > from ? start : from, to: next }
  } else if (end && end >= today && start) {
    const lastCharge = chargesBetween(sub, start, today, today).at(-1)
    period = { from: lastCharge ?? start, to: end }
  }
  return { start, startKnown: Boolean(sub.startDate), end, endKnown: Boolean(sub.endDate), next, period }
}

export function duration(from: Date, to: Date, language: Lang = 'en') {
  let months = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth()
  if (addMonths(from, months) > to) months--
  const days = daysBetween(addMonths(from, months), to)
  const y = Math.floor(months / 12), m = months % 12
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const [year, month, day] = language === 'fr'
    ? [plural(y, 'an', 'ans'), `${m} mois`, plural(days, 'jour', 'jours')]
    : [plural(y, 'year', 'years'), plural(m, 'month', 'months'), plural(days, 'day', 'days')]
  if (y) return m ? `${year} ${language === 'fr' ? 'et' : 'and'} ${month}` : year
  return m ? month : day
}

export function inDays(n: number, language: Lang = 'en') {
  if (language === 'fr') return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`
}
