import type { User } from '../types'
import { supabase } from '../lib/supabase'

export interface AuthService {
  getSession(): Promise<User | null>
  onAuthStateChange(callback: (user: User | null) => void): () => void
  login(input: { email: string; password: string; remember: boolean }): Promise<User>
  signup(input: { name: string; email: string; password: string }): Promise<User | null>
  signInWithGoogle(): Promise<void>
  requestPasswordReset(email: string): Promise<void>
  updatePassword(password: string): Promise<void>
  logout(): Promise<void>
}

function mapUser(user: {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}): User {
  const metadataName = user.user_metadata?.full_name ?? user.user_metadata?.name
  const email = user.email ?? ''
  const fallbackName = email.split('@')[0]?.replace(/[._-]+/g, ' ') ?? 'SubWatch user'

  return {
    id: user.id,
    name: typeof metadataName === 'string' && metadataName.trim() ? metadataName : fallbackName,
    email,
    avatarUrl: typeof user.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : typeof user.user_metadata?.picture === "string" ? user.user_metadata.picture : undefined,
  }
}

export const supabaseAuthService: AuthService = {
  async getSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    return data.session?.user ? mapUser(data.session.user) : null
  },

  onAuthStateChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ? mapUser(session.user) : null)
    })
    return () => data.subscription.unsubscribe()
  },

  async login({ email, password, remember }) {
    window.localStorage.setItem('subwatch.remember', remember ? 'true' : 'false')
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    if (!data.user) throw new Error('Unable to sign in. Please try again.')
    return mapUser(data.user)
  },

  async signup({ name, email, password }) {
    window.localStorage.setItem('subwatch.remember', 'true')
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin + '/login' },
    })
    if (error) throw error
    return data.session?.user ? mapUser(data.session.user) : null
  },

  async signInWithGoogle() {
    window.localStorage.setItem('subwatch.remember', 'true')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + '/login',
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    })
    if (error) throw error
  },

  async requestPasswordReset(email) {
    const redirectTo = new URL('/reset-password', window.location.origin).toString()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo })
    if (error) throw error
  },

  async updatePassword(password) {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) throw sessionError
    if (!sessionData.session) {
      throw new Error('Your password reset link is invalid or has expired. Request a new link.')
    }

    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  },

  async logout() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },
}
