import type {
  Alternative,
  AppNotification,
  Plan,
  SavingsOpportunity,
  Subscription,
} from '../types'
import { toISODate } from '../lib/format'

/** Dates are generated relative to today so the mock data never goes stale. */
function inDays(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return toISODate(date)
}

export const initialSubscriptions: Subscription[] = [
  {
    id: 'sub-netflix',
    name: 'Netflix',
    category: 'Entertainment',
    price: 13.99,
    frequency: 'monthly',
    nextRenewal: inDays(8),
    status: 'active',
    brandColor: '#b20710',
  },
  {
    id: 'sub-spotify',
    name: 'Spotify',
    category: 'Music',
    price: 10.99,
    frequency: 'monthly',
    nextRenewal: inDays(14),
    status: 'active',
    brandColor: '#1a7f45',
  },
  {
    id: 'sub-adobe',
    name: 'Adobe Creative Cloud',
    category: 'Software',
    price: 29.99,
    frequency: 'monthly',
    nextRenewal: inDays(23),
    status: 'active',
    brandColor: '#a8201a',
  },
  {
    id: 'sub-youtube',
    name: 'YouTube Premium',
    category: 'Entertainment',
    price: 12.99,
    frequency: 'monthly',
    nextRenewal: inDays(4),
    status: 'active',
    brandColor: '#c4302b',
  },
  {
    id: 'sub-icloud',
    name: 'iCloud+',
    category: 'Cloud storage',
    price: 2.99,
    frequency: 'monthly',
    nextRenewal: inDays(16),
    status: 'active',
    brandColor: '#3b6fb6',
  },
]

export const savingsOpportunities: SavingsOpportunity[] = [
  {
    id: 'sv-adobe',
    service: 'Adobe Creative Cloud',
    brandColor: '#a8201a',
    currentPlan: 'Single app',
    suggestedPlan: 'Photography plan',
    currentPrice: 29.99,
    suggestedPrice: 11.99,
    note: 'Fits if you mainly use Photoshop and Lightroom.',
  },
  {
    id: 'sv-netflix',
    service: 'Netflix',
    brandColor: '#b20710',
    currentPlan: 'Standard',
    suggestedPlan: 'Standard with ads',
    currentPrice: 13.99,
    suggestedPrice: 5.99,
    note: 'Same catalogue, with short ad breaks.',
  },
  {
    id: 'sv-youtube',
    service: 'YouTube Premium',
    brandColor: '#c4302b',
    currentPlan: 'Individual',
    suggestedPlan: 'Premium Lite',
    currentPrice: 12.99,
    suggestedPrice: 7.99,
    note: 'Ad-free videos, without background play or YouTube Music.',
  },
]

export const alternatives: Alternative[] = [
  {
    id: 'alt-spotify',
    service: 'Spotify',
    brandColor: '#1a7f45',
    currentPrice: 10.99,
    options: [
      { name: 'Deezer Premium', price: 9.99, note: 'Comparable catalogue and lossless audio.' },
      { name: 'YouTube Music', price: 9.99, note: 'Included in YouTube Premium.' },
    ],
  },
  {
    id: 'alt-icloud',
    service: 'iCloud+',
    brandColor: '#3b6fb6',
    currentPrice: 2.99,
    options: [{ name: 'Google One (100 GB)', price: 1.99, note: 'Cheaper, but outside the Apple ecosystem.' }],
  },
  {
    id: 'alt-netflix',
    service: 'Netflix',
    brandColor: '#b20710',
    currentPrice: 13.99,
    options: [
      { name: 'Disney+ Standard', price: 9.99, note: 'Smaller catalogue of series.' },
      { name: 'Prime Video', price: 6.99, note: 'Free shipping included with Prime.' },
    ],
  },
]

export const notifications: AppNotification[] = [
  {
    id: 'n-1',
    kind: 'renewal',
    title: 'YouTube Premium renews soon',
    body: 'Your subscription renews in 4 days for €12.99.',
    date: inDays(0),
  },
  {
    id: 'n-2',
    kind: 'saving',
    title: 'New saving found',
    body: 'Switching Adobe Creative Cloud to the Photography plan could save €18.00 per month.',
    date: inDays(-1),
  },
]

export const monthlySpending = [
  { label: 'Jul', amount: 66.95 },
  { label: 'Aug', amount: 66.95 },
  { label: 'Sep', amount: 68.95 },
  { label: 'Oct', amount: 68.95 },
  { label: 'Nov', amount: 69.95 },
  { label: 'Dec', amount: 70.95 },
]

export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    description: 'For getting started with a handful of subscriptions.',
    features: ['Up to 5 subscriptions', 'Monthly and yearly totals', 'Renewal calendar', 'In-app renewal alerts'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 4.99,
    description: 'For keeping a close eye on what you pay.',
    features: [
      'Up to 3 managed subscriptions',
      'Cheaper alternatives',
      'Savings recommendations',
      'Spending analytics',
      'Verified cancellation with claim file',
      'Cost per use and rotation planner',
      'Cost splitting and savings report',
    ],
    highlighted: true,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 8.99,
    description: 'For households managing subscriptions together.',
    features: [
      'Everything in Pro',
      'Unlimited subscriptions',
      'Shared household workspace',
      'Priority support',
    ],
  },
]

/** French text of the plans. Features keep the same order as in `plans`. */
export const plansFr: Record<Plan['id'], Pick<Plan, 'description' | 'features'>> = {
  free: {
    description: 'Pour commencer avec quelques abonnements.',
    features: ['Jusqu’à 5 abonnements', 'Totaux mensuels et annuels', 'Calendrier des renouvellements', 'Alertes de renouvellement dans l’application'],
  },
  pro: {
    description: 'Pour garder un œil sur ce que tu paies.',
    features: [
      'Jusqu’à 3 abonnements gérés',
      'Alternatives moins chères',
      'Conseils d’économies',
      'Analyse des dépenses',
      'Résiliation vérifiée avec dossier de preuve',
      'Coût par utilisation et planificateur de rotation',
      'Répartition des coûts et rapport d’économies',
    ],
  },
  premium: {
    description: 'Pour les foyers qui gèrent leurs abonnements ensemble.',
    features: ['Tout ce que contient Pro', 'Abonnements illimités', 'Espace partagé pour le foyer', 'Assistance prioritaire'],
  },
}
