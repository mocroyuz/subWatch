/** What each plan opens. The database applies the same rules (see the paywall migration): keep both in step. */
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
  '/app/split': ['cost_splitting_report'],
  '/app/savings-report': ['cost_splitting_report'],
  '/app/family': ['shared_household_workspace'],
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

export function canOpen(access: PlanAccess, path: string) {
  const needed = PAGE_FEATURES[clean(path)]
  return !needed || needed.some((feature) => access.features.includes(feature))
}

/** Where an account without a plan may be: the tour pages, once. */
export const openDuringTour = (path: string, tourDone: boolean) => !tourDone && TOUR_PAGES.includes(clean(path))

export const tourKey = (userId: string) => `subwatch.guided-tour.v2:${userId}`
export function isTourDone(userId: string) {
  try { return window.localStorage.getItem(tourKey(userId)) === 'completed' } catch { return true }
}
