import type { BillingFrequency } from '../types'

const currency = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })

export function formatCurrency(value: number): string {
  return currency.format(value)
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDate(iso: string): string {
  return dateFormat.format(parseISODate(iso))
}

export function daysFromToday(iso: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = parseISODate(iso).getTime() - today.getTime()
  return Math.round(diff / 86_400_000)
}

export function formatRelativeDays(iso: string): string {
  const days = daysFromToday(iso)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days < 0) return `${Math.abs(days)} days ago`
  return `In ${days} days`
}

export const frequencyLabel: Record<BillingFrequency, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
}

/** Normalises a recurring price to its monthly equivalent. */
export function toMonthly(price: number, frequency: BillingFrequency): number {
  switch (frequency) {
    case 'weekly':
      return (price * 52) / 12
    case 'monthly':
      return price
    case 'quarterly':
      return price / 3
    case 'yearly':
      return price / 12
  }
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}
