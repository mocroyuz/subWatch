import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabaseAuthService, type AuthService } from '../services/authService'
import type { User } from '../types'
import { OPENED_AS_GUEST } from '../lib/guest'
import { supabase } from '../lib/supabase'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: AuthService['login']
  signup: AuthService['signup']
  signInWithGoogle: AuthService['signInWithGoogle']
  requestPasswordReset: AuthService['requestPasswordReset']
  updatePassword: AuthService['updatePassword']
  updateProfile: AuthService['updateProfile']
  updateAvatar: (file: File) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
  children: ReactNode
  service?: AuthService
}

export function AuthProvider({ children, service = supabaseAuthService }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  // Without a saved session there is nothing to wait for.
  const [isLoading, setIsLoading] = useState(!OPENED_AS_GUEST)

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

  // Uploaded photos are read through a short-lived signed URL, so the storage bucket can be private.
  const storedAvatar = user?.avatarUrl
  const [signedAvatar, setSignedAvatar] = useState<{ source: string; url: string } | null>(null)
  useEffect(() => {
    if (!user?.id || !storedAvatar?.includes('/storage/v1/object/public/avatars/')) return
    let active = true
    void supabase.storage.from('avatars').createSignedUrl(`${user.id}/profile`, 60 * 60 * 24).then(({ data }) => {
      if (active && data) setSignedAvatar({ source: storedAvatar, url: data.signedUrl })
    })
    return () => { active = false }
  }, [user?.id, storedAvatar])
  const visibleUser = useMemo(
    () => (user && signedAvatar && signedAvatar.source === user.avatarUrl ? { ...user, avatarUrl: signedAvatar.url } : user),
    [user, signedAvatar],
  )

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

  const requestPasswordReset = useCallback<AuthService['requestPasswordReset']>(
    (email) => service.requestPasswordReset(email),
    [service],
  )

  const updatePassword = useCallback<AuthService['updatePassword']>(
    (password) => service.updatePassword(password),
    [service],
  )

  const updateProfile = useCallback<AuthService['updateProfile']>(async (input) => {
    const result = await service.updateProfile(input)
    setUser(result.user)
    return result
  }, [service])

  const updateAvatar = useCallback(async (file: File) => {
    if (!service.updateAvatar) throw new Error('Profile photo updates are not available.')
    const next = await service.updateAvatar(file)
    setUser(next)
    return next
  }, [service])

  const logout = useCallback(async () => {
    // An account that never paid is not kept. The server decides; before the paywall is active this call does nothing.
    await (supabase as any).rpc('discard_unpaid_account').then(() => undefined, () => undefined)
    await service.logout()
    setUser(null)
  }, [service])

  const value = useMemo(
    () => ({
      user: visibleUser,
      isAuthenticated: user !== null,
      isLoading,
      login,
      signup,
      signInWithGoogle,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      updateAvatar,
      logout,
    }),
    [user, visibleUser, isLoading, login, signup, signInWithGoogle, requestPasswordReset, updatePassword, updateProfile, updateAvatar, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
