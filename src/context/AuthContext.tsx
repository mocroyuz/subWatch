import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabaseAuthService, type AuthService } from '../services/authService'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: AuthService['login']
  signup: AuthService['signup']
  signInWithGoogle: AuthService['signInWithGoogle']
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
  children: ReactNode
  service?: AuthService
}

export function AuthProvider({ children, service = supabaseAuthService }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    const unsubscribe = service.onAuthStateChange((nextUser) => {
      if (!active) return
      setUser(nextUser)
      setIsLoading(false)
    })

    service.getSession()
      .then((sessionUser) => {
        if (active) setUser(sessionUser)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
      unsubscribe()
    }
  }, [service])

  const login = useCallback<AuthService['login']>(async (input) => {
    const next = await service.login(input)
    setUser(next)
    return next
  }, [service])

  const signup = useCallback<AuthService['signup']>(async (input) => {
    const next = await service.signup(input)
    if (next) setUser(next)
    return next
  }, [service])

  const signInWithGoogle = useCallback<AuthService['signInWithGoogle']>(
    () => service.signInWithGoogle(),
    [service],
  )

  const logout = useCallback(async () => {
    await service.logout()
    setUser(null)
  }, [service])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, isLoading, login, signup, signInWithGoogle, logout }),
    [user, isLoading, login, signup, signInWithGoogle, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
