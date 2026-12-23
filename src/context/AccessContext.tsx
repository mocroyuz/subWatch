import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { parseAccess, type Feature, type PlanAccess } from '../lib/access'
import { isNotActivated } from '../lib/pro'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

/** `off`: the paywall migration is not applied yet, so nothing is locked. */
type State = { status: 'loading' | 'off' | 'error' | 'none' } | { status: 'plan'; access: PlanAccess }
type AccessValue = ({ status: 'loading' | 'off' | 'error' | 'none' } | { status: 'plan'; access: PlanAccess }) & { refresh: () => Promise<State['status']>; can: (feature: Feature) => boolean }

const AccessContext = createContext<AccessValue | null>(null)

async function loadAccess(): Promise<State> {
  const { data, error } = await (supabase as any).rpc('my_access')
  if (error) return { status: isNotActivated(error) ? 'off' : 'error' }
  const access = parseAccess(data)
  return access ? { status: 'plan', access } : { status: 'none' }
}

export function AccessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [loaded, setLoaded] = useState<{ userId?: string; state: State }>({ state: { status: 'loading' } })

  useEffect(() => {
    if (!userId) return
    let active = true
    const check = () => void loadAccess().then((state) => {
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
    const state = await loadAccess()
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
