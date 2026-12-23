/** What each plan opens. The database applies the same rules (see the paywall migration): keep both in step.
    `shared_household_workspace` opens nothing any more: the key stays because the database and past Custom plans still hold it. */
export const ALL_FEATURES = [
  'cheaper_alternatives', 'savings_calculations', 'spending_analytics', 'verified_cancellation',
  'cost_per_use_rotation', 'cost_splitting_report', 'shared_household_workspace',
] as const
export type Feature = (typeof ALL_FEATURES)[number]
export type PlanKey = 'pro' | 'premium' | 'custom'

export interface PlanAccess { plan: PlanKey; features: Feature[] }

/** Pages reserved to a feature. Having one of the listed features is enough; other pages are open to every paid plan. */
const PAGE_FEATURES: Record<string, Feature[]> = {
  '/app/alternatives': ['cheaper_alternatives'],
  '/app/savings': ['savings_calculations'],
  '/app/analytics': ['spending_analytics'],
  '/app/import': ['verified_cancellation', 'spending_analytics'],
  '/app/cancellation-check': ['verified_cancellation'],
  '/app/usage': ['cost_per_use_rotation'],
  '/app/rotation': ['cost_per_use_rotation'],
  '/app/savings-report': ['cost_splitting_report'],
}

/** Pages shown by the guided tour, open to a new account until it reaches the plan choice. */
const TOUR_PAGES = ['/app', '/app/subscriptions', '/app/calendar']

const clean = (path: string) => path.replace(/\/+$/, '') || '/'

export function parseAccess(value: unknown): PlanAccess | null {
  const row = value as { plan?: unknown; features?: unknown } | null
  if (!row || (row.plan !== 'pro' && row.plan !== 'premium' && row.plan !== 'custom')) return null
  const listed = Array.isArray(row.features) ? row.features : []
  return { plan: row.plan, features: ALL_FEATURES.filter((feature) => listed.includes(feature)) }
}

/** The same answer worked out from the recorded Stripe subscription, while the database function is not installed. */
export function accessFromSubscription(row: { plan_key?: unknown; custom_feature_keys?: unknown } | null): PlanAccess | null {
  if (!row) return null
  const features = row.plan_key === 'pro'
    ? ALL_FEATURES.filter((feature) => feature !== 'shared_household_workspace')
    // The options of a Custom plan are only recorded once the paywall migration has run.
    : row.plan_key === 'custom' && Array.isArray(row.custom_feature_keys) ? row.custom_feature_keys : ALL_FEATURES
  return parseAccess({ plan: row.plan_key, features })
}

export function canOpen(access: PlanAccess, path: string) {
  const needed = PAGE_FEATURES[clean(path)]
  return !needed || needed.some((feature) => access.features.includes(feature))
}

/** Where an account without a plan may be: the tour pages, once. */
export const openDuringTour = (path: string, tourDone: boolean) => !tourDone && TOUR_PAGES.includes(clean(path))

export const tourKey = (userId: string) => `subwatch.guided-tour.v2:${userId}`
/** Remembered on the account, so it holds on every device, and in this browser. */
export function isTourDone(user: { id: string; onboardingDone?: boolean }) {
  if (user.onboardingDone) return true
  try { return window.localStorage.getItem(tourKey(user.id)) === 'completed' } catch { return true }
}
