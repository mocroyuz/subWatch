import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { mockAuthService, type AuthService } from '../services/authService'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  login: AuthService['login']
  signup: AuthService['signup']
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
  children: ReactNode
  service?: AuthService
}

export function AuthProvider({ children, service = mockAuthService }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(() => service.getSession())

  const login = useCallback<AuthService['login']>(
    async (input) => {
      const next = await service.login(input)
      setUser(next)
      return next
    },
    [service],
  )

  const signup = useCallback<AuthService['signup']>(
    async (input) => {
      const next = await service.signup(input)
      setUser(next)
      return next
    },
    [service],
  )

  const logout = useCallback(async () => {
    await service.logout()
    setUser(null)
  }, [service])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, login, signup, logout }),
    [user, login, signup, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
