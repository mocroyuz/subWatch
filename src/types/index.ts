export type BillingFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

export type SubscriptionStatus = 'active' | 'price-increase' | 'trial' | 'cancelled'

export type Category =
  | 'Entertainment'
  | 'Music'
  | 'Software'
  | 'Cloud storage'
  | 'News & Reading'
  | 'Health & Fitness'
  | 'Other'

export interface Subscription {
  id: string
  name: string
  category: Category
  price: number
  frequency: BillingFrequency
  /** ISO date (YYYY-MM-DD) */
  nextRenewal: string
  status: SubscriptionStatus
  brandColor: string
}

export type TrackedSubscriptionCycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'one_time'

export interface TrackedSubscription {
  id: string
  name: string
  amount: number
  currency: string
  note: string
  frequency: TrackedSubscriptionCycle
  /** ISO date (YYYY-MM-DD) of a charge, or null when the user has not set one */
  nextRenewal?: string | null
  /** ISO date of the last payment the user reported when saving the subscription */
  lastPaymentDate?: string | null
  /** ISO date marking the subscription period start. */
  startDate?: string | null
  /** ISO date marking the subscription period end; null means ongoing. */
  endDate?: string | null
  /** User-selected calendar color in #RRGGBB format. */
  calendarColor?: string | null
  status: 'active' | 'paused' | 'cancelled' | 'trial'
}

export interface PriceChange {
  id: string
  service: string
  brandColor: string
  oldPrice: number
  newPrice: number
  /** ISO date (YYYY-MM-DD) */
  date: string
}

export interface SavingsOpportunity {
  id: string
  service: string
  brandColor: string
  currentPlan: string
  suggestedPlan: string
  currentPrice: number
  suggestedPrice: number
  note: string
}

export interface Alternative {
  id: string
  service: string
  brandColor: string
  currentPrice: number
  options: { name: string; price: number; note: string }[]
}

export interface AppNotification {
  id: string
  title: string
  body: string
  /** ISO date (YYYY-MM-DD) */
  date: string
  kind: 'renewal' | 'price' | 'saving'
}

export interface User {
  id: string
  name: string
  firstName?: string
  lastName?: string
  email: string
  avatarUrl?: string
}

export type PlanId = 'free' | 'pro' | 'premium'

export interface Plan {
  id: PlanId
  name: string
  price: number
  description: string
  features: string[]
  highlighted?: boolean
}
