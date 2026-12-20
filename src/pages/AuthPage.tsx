import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/auth/AuthField'
import { AuthHeroPanel } from '../components/auth/AuthHeroPanel'
import { Asterisk, FacebookIcon, GoogleIcon } from '../components/auth/AuthIcons'
import { useAuth } from '../context/AuthContext'
import { MIN_PASSWORD_LENGTH, validateEmail } from '../lib/validation'

type Mode = 'login' | 'signup'

interface FormState {
  name: string
  email: string
  password: string
  confirm: string
  terms: boolean
  remember: boolean
}

type Errors = Partial<Record<keyof FormState, string>>

function validate(mode: Mode, form: FormState): Errors {
  const errors: Errors = {}
  errors.email = validateEmail(form.email)
  if (mode === 'login') {
    if (!form.password) errors.password = 'Enter your password.'
  } else {
    if (!form.name.trim()) errors.name = 'Enter your full name.'
    if (!form.password) errors.password = 'Choose a password.'
    else if (form.password.length < MIN_PASSWORD_LENGTH)
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
    if (!form.confirm) errors.confirm = 'Confirm your password.'
    else if (form.confirm !== form.password) errors.confirm = 'Passwords do not match.'
    if (!form.terms) errors.terms = 'You need to accept the terms to continue.'
  }
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as Errors
}

const copy: Record<Mode, { title: string; cta: string; busy: string }> = {
  login: { title: 'Welcome back', cta: 'Log in', busy: 'Logging in…' },
  signup: { title: 'Create an account', cta: 'Get Started', busy: 'Creating account…' },
}

const socials = [
  { label: 'Behance', content: <span className="text-[13px] font-bold text-black">Bē</span> },
  { label: 'Google', content: <GoogleIcon /> },
  { label: 'Facebook', content: <FacebookIcon /> },
]

export function AuthPage({ mode }: { mode: Mode }) {
  const { login, signup, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/app'

  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    password: '',
    confirm: '',
    terms: false,
    remember: true,
  })
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found = validate(mode, form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    setNotice(null)
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password, remember: form.remember })
        navigate(redirectTo, { replace: true })
      } else {
        const createdUser = await signup({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        })
        if (createdUser) {
          navigate('/app', { replace: true })
        } else {
          setNotice('Account created. Check your email and confirm your address before logging in.')
        }
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleSignIn() {
    setSubmitting(true)
    setNotice(null)
    try {
      await signInWithGoogle()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to continue with Google. Please try again.')
      setSubmitting(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f3ff] p-4 sm:p-8">
      <div className="grid w-full max-w-[1000px] gap-0 rounded-[30px] bg-white p-3.5 shadow-[0_30px_80px_-20px_rgba(90,70,230,0.35),0_8px_24px_-12px_rgba(90,70,230,0.2)] md:min-h-[640px] md:grid-cols-2">
        <AuthHeroPanel />

        <div className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[310px]">
            <Link to="/" aria-label="SubWatch home" className="inline-block text-[#4538ff]">
              <Asterisk className="size-6" />
            </Link>
            <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-tight text-black">{copy[mode].title}</h1>
            <p className="mt-3 text-[13px] leading-[1.35] text-[#7c7c86]">
              Access your tasks, notes, and projects anytime, anywhere - and keep everything flowing in one place.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
              {!isLogin && (
                <AuthField
                  label="Full name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  error={errors.name}
                />
              )}
              <AuthField
                label="Your email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                error={errors.email}
                placeholder="you@example.com"
              />
              <AuthField
                label="Password"
                type="password"
                revealable
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                error={errors.password}
                hint={isLogin ? undefined : `At least ${MIN_PASSWORD_LENGTH} characters.`}
              />
              {!isLogin && (
                <AuthField
                  label="Confirm password"
                  type="password"
                  revealable
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={(e) => update('confirm', e.target.value)}
                  error={errors.confirm}
                />
              )}

              {isLogin ? (
                <div className="flex items-center justify-between text-[13px] text-[#555]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.remember}
                      onChange={(e) => update('remember', e.target.checked)}
                      className="size-4 rounded accent-[#4538ff]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setNotice('Password reset will be available once accounts are connected to a backend.')}
                    className="text-[#4538ff] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              ) : (
                <div>
                  <label className="flex items-start gap-2 text-[13px] leading-5 text-[#555]">
                    <input
                      type="checkbox"
                      checked={form.terms}
                      onChange={(e) => update('terms', e.target.checked)}
                      className="mt-0.5 size-4 shrink-0 rounded accent-[#4538ff]"
                    />
                    <span>
                      I agree to the{' '}
                      <Link to="/terms" target="_blank" className="text-[#4538ff] hover:underline">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link to="/privacy" target="_blank" className="text-[#4538ff] hover:underline">
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                  {errors.terms && <p className="mt-1.5 text-xs text-danger">{errors.terms}</p>}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-xl bg-[#4538ff] text-[13px] font-semibold text-white shadow-[0_10px_24px_-6px_rgba(69,56,255,0.55)] ring-1 ring-inset ring-white/20 hover:bg-[#3b2ee8] disabled:opacity-60"
              >
                {submitting ? copy[mode].busy : copy[mode].cta}
              </button>
            </form>

            <div className="mt-6 flex items-center gap-3 text-[10px] text-[#8a8a94]">
              <span className="h-px flex-1 bg-[#d4d4d8]" />
              or continue with
              <span className="h-px flex-1 bg-[#d4d4d8]" />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {socials.map((social) => (
                <button
                  key={social.label}
                  type="button"
                  disabled={submitting}
                  aria-label={`Continue with ${social.label}`}
                  onClick={() => social.label === 'Google' ? void handleGoogleSignIn() : setNotice('This sign-in option is not available yet.')}
                  className="flex h-9 items-center justify-center rounded-lg bg-[#d9d9dc] hover:bg-[#cfcfd3]"
                >
                  {social.content}
                </button>
              ))}
            </div>

            {notice && (
              <p role="status" className="mt-4 text-center text-xs text-[#7c7c86]">
                {notice}
              </p>
            )}

            <p className="mt-7 text-center text-[13px] text-[#7c7c86]">
              {isLogin ? 'Don’t have an account? ' : 'Already have an account? '}
              <Link to={isLogin ? '/signup' : '/login'} className="text-[#4538ff] hover:underline">
                {isLogin ? 'Sign up' : 'Log in'}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
