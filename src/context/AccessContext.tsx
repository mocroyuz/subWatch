import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { accessFromSubscription, parseAccess, type Feature, type PlanAccess } from '../lib/access'
import { BILLING_FUNCTION, BILLING_TABLE, isNotActivated } from '../lib/pro'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

type State = { status: 'loading' | 'error' } | { status: 'none'; /** The server deletes accounts that never pay. */ deletesUnpaid: boolean } | { status: 'plan'; access: PlanAccess }
type AccessValue = State & { refresh: () => Promise<State['status']>; can: (feature: Feature) => boolean }

const AccessContext = createContext<AccessValue | null>(null)

async function loadAccess(userId: string): Promise<State> {
  const { data, error } = await (supabase as any).rpc('my_access')
  if (!error) {
    const access = parseAccess(data)
    return access ? { status: 'plan', access } : { status: 'none', deletesUnpaid: true }
  }
  if (!isNotActivated(error)) return { status: 'error' }

  // The paywall migration is not applied: read the subscription that the Stripe webhook records.
  const read = () => (supabase as any).from(BILLING_TABLE).select('*')
    .eq('user_id', userId).in('status', ['active', 'trialing', 'past_due'])
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  let { data: row, error: failure } = await read()
  // The paid period is over: ask Stripe whether it was renewed or stopped, in case its webhook did not tell.
  if (row?.current_period_end && new Date(row.current_period_end).getTime() < Date.now()) {
    await supabase.functions.invoke(BILLING_FUNCTION, { body: { action: 'details' } }).catch(() => undefined)
    ;({ data: row, error: failure } = await read())
  }
  if (failure) return { status: 'error' }
  const access = accessFromSubscription(row)
  return access ? { status: 'plan', access } : { status: 'none', deletesUnpaid: false }
}

export function AccessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [loaded, setLoaded] = useState<{ userId?: string; state: State }>({ state: { status: 'loading' } })

  useEffect(() => {
    if (!userId) return
    let active = true
    const check = () => void loadAccess(userId).then((state) => {
      if (!active) return
      // A network hiccup must not throw out someone whose plan is already known.
      setLoaded((current) => (state.status === 'error' && current.userId === userId && current.state.status !== 'loading' ? current : { userId, state }))
    })
    check()
    // A plan can end or change in the Stripe portal, opened in another tab.
    window.addEventListener('focus', check)
    return () => { active = false; window.removeEventListener('focus', check) }
  }, [userId])

  const refresh = useCallback(async () => {
    if (!userId) return 'loading' as const
    const state = await loadAccess(userId)
    setLoaded({ userId, state })
    return state.status
  }, [userId])

  const value = useMemo<AccessValue>(() => {
    const state: State = loaded.userId === userId ? loaded.state : { status: 'loading' }
    return { ...state, refresh, can: (feature) => state.status !== 'plan' || state.access.features.includes(feature) }
  }, [loaded, userId, refresh])

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAccess() {
  const value = useContext(AccessContext)
  if (!value) throw new Error('useAccess must be used within an AccessProvider')
  return value
}
