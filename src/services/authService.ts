import type { User } from '../types'
import { legal } from '../data/legal'
import { supabase } from '../lib/supabase'

export interface AuthService {
  getSession(): Promise<User | null>
  onAuthStateChange(callback: (user: User | null) => void): () => void
  login(input: { email: string; password: string; remember: boolean }): Promise<User>
  signup(input: { name: string; email: string; password: string }): Promise<User | null>
  signInWithGoogle(): Promise<void>
  requestPasswordReset(email: string): Promise<void>
  updatePassword(password: string): Promise<void>
  updateProfile(input: { firstName: string; lastName: string; email: string }): Promise<{ user: User; emailChangeRequested: boolean }>
  updateAvatar?(file: File): Promise<User>
  logout(): Promise<void>
}

function mapUser(user: {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
  identities?: Array<{
    provider?: string
    identity_data?: Record<string, unknown> | null
  }> | null
}): User {
  const metadata = user.user_metadata ?? {}
  const metadataName = metadata.full_name ?? metadata.name
  const email = user.email ?? ''
  const fallbackName = email.split('@')[0]?.replace(/[._-]+/g, ' ') ?? 'Banana Sub user'
  const name = typeof metadataName === 'string' && metadataName.trim() ? metadataName.trim() : fallbackName
  const nameParts = name.split(/\s+/).filter(Boolean)
  const firstName = metadata.first_name
  const lastName = metadata.last_name
  const googleIdentity = user.identities?.find((identity) => identity.provider === 'google')
  const googleIdentityData = googleIdentity?.identity_data ?? {}
  const googleAvatarUrl = [
    googleIdentityData.picture,
    metadata.picture,
    googleIdentityData.avatar_url,
  ].find((value): value is string => typeof value === 'string' && value.trim().length > 0)
  const profileAvatarUrl = metadata.profile_avatar_url
  const legacyAvatarUrl = metadata.avatar_url
  const avatarUrl =
    (typeof profileAvatarUrl === 'string' && profileAvatarUrl.trim() ? profileAvatarUrl : undefined) ??
    googleAvatarUrl ??
    (typeof legacyAvatarUrl === 'string' && legacyAvatarUrl.trim() ? legacyAvatarUrl : undefined)

  return {
    id: user.id,
    name,
    firstName: typeof firstName === 'string' ? firstName : nameParts[0] ?? '',
    lastName: typeof lastName === 'string' ? lastName : nameParts.slice(1).join(' '),
    email,
    avatarUrl,
    onboardingDone: metadata.onboarding_done === true,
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
      // The sign-up form requires ticking the Terms: keep which version was accepted.
      options: { data: { full_name: name.trim(), terms_version: legal.termsVersion, terms_accepted_at: new Date().toISOString() }, emailRedirectTo: window.location.origin + '/login' },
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

  async updateProfile({ firstName, lastName, email }) {
    const cleanFirstName = firstName.trim()
    const cleanLastName = lastName.trim()
    const cleanEmail = email.trim().toLowerCase()

    if (!cleanFirstName) throw new Error('Enter your first name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Enter a valid email address.')
    }

    const { data: currentData, error: currentError } = await supabase.auth.getUser()
    if (currentError) throw currentError
    if (!currentData.user) throw new Error('You must be signed in to update your profile.')

    const currentEmail = (currentData.user.email ?? '').trim().toLowerCase()
    const emailChanged = cleanEmail !== currentEmail
    const fullName = [cleanFirstName, cleanLastName].filter(Boolean).join(' ')
    const { data, error } = await supabase.auth.updateUser({
      ...(emailChanged ? { email: cleanEmail } : {}),
      data: {
        first_name: cleanFirstName,
        last_name: cleanLastName,
        full_name: fullName,
      },
    })
    if (error) throw error
    if (!data.user) throw new Error('Your profile could not be refreshed. Please try again.')

    const emailChangeRequested = emailChanged && (data.user.email ?? '').trim().toLowerCase() !== cleanEmail
    return { user: mapUser(data.user), emailChangeRequested }
  },

  async updateAvatar(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      throw new Error('Choose a JPG, PNG or WebP image.')
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Profile photos must be 5 MB or less.')
    }

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError) throw userError
    if (!userData.user) throw new Error('You must be signed in to change your photo.')

    const filePath = `${userData.user.id}/profile`
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: true,
      })
    if (uploadError) throw uploadError

    const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath)
    const avatarUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`
    const { data, error } = await supabase.auth.updateUser({
      data: { profile_avatar_url: avatarUrl },
    })
    if (error) throw error
    if (!data.user) throw new Error('Your photo was uploaded but the profile could not be refreshed.')

    return mapUser(data.user)
  },

  async logout() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },
}
