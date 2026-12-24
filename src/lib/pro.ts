import { legal } from '../data/legal'

/** Stripe Checkout is wired through the Supabase billing Edge Function. */
export const PAYMENTS_ENABLED = true

/** Real payments or the Stripe sandbox: `legal.paymentMode` is the only switch. Each side has its own function, keys and tables. */
export const LIVE_PAYMENTS = legal.paymentMode === 'live'
export const BILLING_FUNCTION = LIVE_PAYMENTS ? 'billing' : 'billing-test'
export const BILLING_TABLE = LIVE_PAYMENTS ? 'billing_subscriptions' : 'billing_test_subscriptions'

export const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export const formatMoney = (amount: number, currency: string, language: 'en' | 'fr' = 'en') =>
  new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency }).format(amount)

export const sumByCurrency = (rows: { amount: number; currency: string }[], language: 'en' | 'fr' = 'en') => {
  const totals = new Map<string, number>()
  for (const row of rows) totals.set(row.currency, (totals.get(row.currency) ?? 0) + row.amount)
  return [...totals].map(([currency, amount]) => formatMoney(amount, currency, language)).join(' + ') || formatMoney(0, 'EUR', language)
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** True when the database migration behind a feature has not been applied yet. */
export function isNotActivated(error: unknown) {
  const code = (error as { code?: string } | null)?.code
  return code === 'PGRST205' || code === 'PGRST202' || code === '42P01' || code === '42883'
}

export function errorMessage(error: unknown) {
  if (isNotActivated(error)) return 'This feature is not activated on the server yet.'
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && message ? message : 'Something went wrong. Please try again.'
}
