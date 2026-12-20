import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { initialSubscriptions } from '../data/mock'
import { toMonthly } from '../lib/format'
import type { Subscription } from '../types'

export type NewSubscription = Omit<Subscription, 'id' | 'status' | 'brandColor'>

interface SubscriptionsContextValue {
  subscriptions: Subscription[]
  addSubscription: (input: NewSubscription) => void
  monthlyTotal: number
  yearlyTotal: number
  activeCount: number
}

const SubscriptionsContext = createContext<SubscriptionsContextValue | null>(null)

const NEUTRAL_BRAND_COLORS = ['#4a5058', '#5b6470', '#6b5b4a', '#4a6b5b', '#5b4a6b']

export function SubscriptionsProvider({ children }: { children: ReactNode }) {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(initialSubscriptions)

  const addSubscription = useCallback((input: NewSubscription) => {
    setSubscriptions((current) => [
      ...current,
      {
        ...input,
        id: `sub-${Date.now()}`,
        status: 'active',
        brandColor: NEUTRAL_BRAND_COLORS[current.length % NEUTRAL_BRAND_COLORS.length],
      },
    ])
  }, [])

  const value = useMemo<SubscriptionsContextValue>(() => {
    const active = subscriptions.filter((s) => s.status !== 'cancelled')
    const monthlyTotal = active.reduce((sum, s) => sum + toMonthly(s.price, s.frequency), 0)
    return {
      subscriptions,
      addSubscription,
      monthlyTotal,
      yearlyTotal: monthlyTotal * 12,
      activeCount: active.length,
    }
  }, [subscriptions, addSubscription])

  return <SubscriptionsContext.Provider value={value}>{children}</SubscriptionsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSubscriptions(): SubscriptionsContextValue {
  const ctx = useContext(SubscriptionsContext)
  if (!ctx) throw new Error('useSubscriptions must be used within a SubscriptionsProvider')
  return ctx
}
