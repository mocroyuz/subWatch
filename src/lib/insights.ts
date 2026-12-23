/** Pure calculations behind the Pro features. No browser or Supabase access, so they can be unit tested. */

export type Cycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

const MONTHLY_FACTOR: Record<Cycle, number> = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }
const CYCLE_DAYS: Record<Cycle, number> = { weekly: 7, monthly: 31, quarterly: 92, yearly: 366 }

export const round = (value: number) => Math.round(value * 100) / 100
export const monthlyAmount = (amount: number, cycle: Cycle) => round(amount * MONTHLY_FACTOR[cycle])

export const normalizeName = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim()

const DAY = 86_400_000
const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
export const addDays = (iso: string, days: number) => new Date(toTime(iso) + days * DAY).toISOString().slice(0, 10)

export interface Payment {
  transaction_date: string
  description: string
  merchant_key: string
  amount: number
  currency: string
  direction: 'debit' | 'credit'
}

export interface CancellationClaim {
  service_name: string
  amount: number
  currency: string
  billing_cycle: Cycle
  requested_on: string
}

export type CheckStatus = 'still-charged' | 'verified' | 'waiting'

/**
 * A debit for the service after the request means it is still being charged. It counts as verified
 * only when the imported statements reach past one full billing cycle without such a debit.
 */
export function checkCancellation(claim: CancellationClaim, payments: Payment[]) {
  const name = normalizeName(claim.service_name)
  const charges = payments
    .filter((p) => p.direction === 'debit' && p.transaction_date > claim.requested_on && p.currency === claim.currency)
    .filter((p) => ` ${normalizeName(`${p.merchant_key} ${p.description}`)} `.includes(` ${name} `))
    .sort((a, b) => a.transaction_date.localeCompare(b.transaction_date))
  const coveredUntil = payments.reduce((latest, p) => (p.transaction_date > latest ? p.transaction_date : latest), '')
  const verifiableOn = addDays(claim.requested_on, CYCLE_DAYS[claim.billing_cycle])
  const status: CheckStatus = charges.length ? 'still-charged' : coveredUntil >= verifiableOn ? 'verified' : 'waiting'
  return { status, charges, verifiableOn, coveredUntil }
}

/** Money no longer spent since the first billing date after a verified cancellation. */
export function savedSince(claim: CancellationClaim, today: string) {
  const days = Math.max(0, (toTime(today) - toTime(claim.requested_on)) / DAY)
  return round(Math.floor(days / (365.25 / 12)) * monthlyAmount(claim.amount, claim.billing_cycle))
}

export interface UsageDay { service_name: string; day: string; visits: number }

export function costPerUse(sub: { name: string; amount: number; frequency: Cycle }, usage: UsageDay[], today: string) {
  const since = addDays(today, -29)
  const name = normalizeName(sub.name)
  const visits = usage
    .filter((u) => normalizeName(u.service_name) === name && u.day >= since && u.day <= today)
    .reduce((sum, u) => sum + u.visits, 0)
  const monthly = monthlyAmount(sub.amount, sub.frequency)
  return { visits, monthly, perVisit: visits ? round(monthly / visits) : null }
}

export function nextMonths(today: string, count: number) {
  const [year, month] = today.split('-').map(Number) as [number, number]
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - 1 + i, 1)).toISOString().slice(0, 7))
}

/** Savings of switching services off in some months, compared with keeping all of them. */
export function rotationSavings(services: { monthly: number; activeMonths: string[] }[], months: string[]) {
  return round(services.reduce((total, s) => total + s.monthly * months.filter((m) => !s.activeMonths.includes(m)).length, 0))
}

/** Parses the payload sent by the browser extension. Anything malformed is dropped. */
export function parseUsagePayload(encoded: string): UsageDay[] {
  try {
    const data: unknown = JSON.parse(atob(encoded))
    if (!Array.isArray(data)) return []
    return data.slice(0, 1000).flatMap((row) => {
      if (!Array.isArray(row)) return []
      const [day, name, visits] = row as unknown[]
      if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(toTime(day))) return []
      if (typeof name !== 'string' || !name.trim() || name.length > 120) return []
      if (typeof visits !== 'number' || !Number.isInteger(visits) || visits < 1 || visits > 1000) return []
      return [{ day, service_name: name.trim(), visits }]
    })
  } catch {
    return []
  }
}

/** All-day reminders, one per entry, for any calendar app. */
export function buildIcs(events: { date: string; title: string }[], stamp: string) {
  const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, '\\n')
  const compact = (iso: string) => iso.replaceAll('-', '')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Banana Sub//EN',
    ...events.flatMap((e, i) => ['BEGIN:VEVENT', `UID:${compact(e.date)}-${i}@subwatch`, `DTSTAMP:${compact(stamp)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`, `SUMMARY:${escape(e.title)}`, 'END:VEVENT']),
    'END:VCALENDAR', ''].join('\r\n')
}
