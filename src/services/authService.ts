import type { User } from '../types'

/**
 * Contract the UI depends on. The mock implementation below can be replaced
 * with a real backend (Supabase, Auth0, a custom API…) without touching components.
 */
export interface AuthService {
  getSession(): User | null
  login(input: { email: string; password: string; remember: boolean }): Promise<User>
  signup(input: { name: string; email: string; password: string }): Promise<User>
  logout(): Promise<void>
}

const STORAGE_KEY = 'subwatch.session'

function readStorage(): User | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

function writeStorage(user: User, remember: boolean) {
  try {
    const store = remember ? window.localStorage : window.sessionStorage
    store.setItem(STORAGE_KEY, JSON.stringify(user))
  } catch {
    /* storage unavailable: the session simply won't persist */
  }
}

function clearStorage() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'there'
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export const mockAuthService: AuthService = {
  getSession: readStorage,

  async login({ email, remember }) {
    await wait(500)
    const user: User = { id: 'user-1', name: nameFromEmail(email), email }
    writeStorage(user, remember)
    return user
  },

  async signup({ name, email }) {
    await wait(600)
    const user: User = { id: 'user-1', name, email }
    writeStorage(user, true)
    return user
  },

  async logout() {
    clearStorage()
  },
}
