export type BillingFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

export type SubscriptionStatus = 'active' | 'trial' | 'cancelled'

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
  /** ISO date the user subscribed, when they told us */
  startDate?: string | null
  /** ISO date the subscription stops, or null when it renews until cancelled */
  endDate?: string | null
  status: 'active' | 'paused' | 'cancelled' | 'trial'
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
  kind: 'renewal' | 'saving'
}

export interface User {
  /** The guided tour was finished or skipped. */
  onboardingDone?: boolean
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
