import type { SavingsOpportunity } from '../types'

export function totalSavings(opportunities: SavingsOpportunity[]): number {
  return opportunities.reduce((sum, item) => sum + (item.currentPrice - item.suggestedPrice), 0)
}
