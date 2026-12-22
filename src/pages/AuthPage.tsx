import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/auth/AuthField'
import { AuthHeroPanel } from '../components/auth/AuthHeroPanel'
import { GoogleIcon } from '../components/auth/AuthIcons'
import { ExternalLink } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { MIN_PASSWORD_LENGTH, validateEmail } from '../lib/validation'

type Mode = 'login' | 'signup'

interface FormState {
  firstName: string
  lastName: string
  email: string
  password: string
  remember: boolean
  accepted: boolean
}

type Errors = Partial<Record<keyof FormState, string>>

function validate(mode: Mode, form: FormState): Errors {
  const errors: Errors = {}
  const emailError = validateEmail(form.email)
  if (emailError) errors.email = emailError

  if (mode === 'signup') {
    if (!form.firstName.trim()) errors.firstName = 'Enter your first name.'
    if (!form.lastName.trim()) errors.lastName = 'Enter your last name.'
    if (!form.password) errors.password = 'Choose a password.'
    else if (form.password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
    }
    if (!form.accepted) errors.accepted = 'Please accept the Terms of Service and the Privacy Policy to continue.'
  } else if (!form.password) {
    errors.password = 'Enter your password.'
  }

  return errors
}

/** Links to the legal texts. They open in a new tab so the form keeps what was typed. */
function LegalLinks() {
  const linkClass = 'text-white underline underline-offset-2 transition-colors hover:text-[#a6a6ac]'
  return (
    <>
      <Link to="/terms" target="_blank" rel="noopener noreferrer" className={linkClass}>
        Terms of Service
      </Link>{' '}
      and{' '}
      <Link to="/privacy" target="_blank" rel="noopener noreferrer" className={linkClass}>
        Privacy Policy
      </Link>
    </>
  )
}

const copy: Record<Mode, { title: string; subtitle: string; cta: string; busy: string }> = {
  login: {
    title: 'Log In Account',
    subtitle: 'Enter your details to access your SubWatch account.',
    cta: 'Log In',
    busy: 'Logging in…',
  },
  signup: {
    title: 'Sign Up Account',
    subtitle: 'Enter your personal data to create your account.',
    cta: 'Sign Up',
    busy: 'Creating account…',
  },
}

export function AuthPage({ mode }: { mode: Mode }) {
  const { login, signup, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/app'
  const isLogin = mode === 'login'

  const [form, setForm] = useState<FormState>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    remember: true,
    accepted: false,
  })
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
    if (notice) setNotice(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(mode, form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    setNotice(null)
    try {
      if (isLogin) {
        await login({
          email: form.email.trim(),
          password: form.password,
          remember: form.remember,
        })
        navigate(redirectTo, { replace: true })
      } else {
        const createdUser = await signup({
          name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
          email: form.email.trim(),
          password: form.password,
        })

        if (createdUser) {
          navigate('/app', { replace: true })
        } else {
          setNotice('Account created. Check your inbox and confirm your email before logging in.')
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

  return (
    <main className="min-h-screen bg-black p-2 sm:p-2.5 lg:p-3">
      <div className="grid min-h-[calc(100vh-1.5rem)] w-full grid-cols-1 overflow-hidden rounded-[16px] bg-black md:grid-cols-[1fr_1fr]">
        <AuthHeroPanel mode={mode} />

        <section className="relative flex min-h-full items-center justify-center px-4 pb-16 pt-8 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Return to landing page"
            title="Return to landing page"
            className="absolute right-5 top-5 inline-flex size-9 items-center justify-center rounded-full border border-[#303034] text-[#a6a6ac] transition-colors duration-300 hover:border-[#55555b] hover:bg-[#151518] hover:text-white sm:right-7 sm:top-7"
          >
            <span aria-hidden="true" className="text-lg leading-none">←</span>
          </Link>

          <nav
            aria-label="Legal links"
            className="absolute bottom-5 right-5 z-10 flex items-center gap-3 text-[12px] text-white sm:bottom-6 sm:right-7 sm:text-[13px]"
          >
            <Link
              to="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 underline underline-offset-4 transition-colors duration-300 hover:text-white/65"
            >
              Terms of Service
              <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </Link>
            <span aria-hidden="true" className="text-white/35">·</span>
            <Link
              to="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 underline underline-offset-4 transition-colors duration-300 hover:text-white/65"
            >
              Privacy Policy
              <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </nav>
          <div className="w-full max-w-[340px]">
            <div className="mb-6 text-center">
              <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-white sm:text-[25px]">
                {copy[mode].title}
              </h1>
              <p className="mt-1.5 text-[12px] text-[#929298]">
                {copy[mode].subtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
              className="flex h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#303034] bg-black text-[12px] font-medium text-white transition-colors hover:bg-[#151518] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleIcon />
              Continue with Google
            </button>
            <p className="mt-2 text-center text-[10.5px] leading-4 text-[#8b8b91]">
              By continuing with Google, you agree to our <LegalLinks />.
            </p>

            <div className="my-5 flex items-center gap-3 text-[11px] text-[#8b8b91]">
              <span className="h-px flex-1 bg-[#29292d]" />
              <span>Or continue with email</span>
              <span className="h-px flex-1 bg-[#29292d]" />
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              {!isLogin && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <AuthField
                    label="First Name"
                    autoComplete="given-name"
                    value={form.firstName}
                    onChange={(event) => update('firstName', event.target.value)}
                    error={errors.firstName}
                    placeholder="e.g. John"
                  />
                  <AuthField
                    label="Last Name"
                    autoComplete="family-name"
                    value={form.lastName}
                    onChange={(event) => update('lastName', event.target.value)}
                    error={errors.lastName}
                    placeholder="e.g. Francisco"
                  />
                </div>
              )}

              <AuthField
                label="Email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                error={errors.email}
                placeholder="e.g. johnfrans@gmail.com"
              />

              <div>
                <AuthField
                  label="Password"
                  type="password"
                  revealable
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  value={form.password}
                  onChange={(event) => update('password', event.target.value)}
                  error={errors.password}
                  placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                />
                {!isLogin && !errors.password && (
                  <p className="mt-1.5 text-[11px] text-[#8b8b91]">
                    Must be at least {MIN_PASSWORD_LENGTH} characters.
                  </p>
                )}
              </div>

              {!isLogin && (
                <div>
                  <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-4 text-[#a6a6ac]">
                    <input
                      type="checkbox"
                      checked={form.accepted}
                      onChange={(event) => update('accepted', event.target.checked)}
                      aria-invalid={Boolean(errors.accepted)}
                      className="mt-0.5 size-3.5 flex-none rounded border-[#444] bg-[#1a1a1c] accent-white"
                    />
                    <span>
                      I agree to the <LegalLinks />.
                    </span>
                  </label>
                  {errors.accepted && (
                    <p role="alert" className="mt-1.5 text-[11px] text-[#ff8a80]">
                      {errors.accepted}
                    </p>
                  )}
                </div>
              )}

              {isLogin && (
                <div className="flex items-center justify-between text-[11px] text-[#a6a6ac]">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.remember}
                      onChange={(event) => update('remember', event.target.checked)}
                      className="size-3.5 rounded border-[#444] bg-[#1a1a1c] accent-white"
                    />
                    Remember me
                  </label>
                  <Link
                    to="/forgot-password"
                    className="cursor-pointer text-white transition-colors duration-500 hover:text-[#a6a6ac]"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 h-[44px] w-full cursor-pointer rounded-[8px] bg-white text-[12px] font-semibold text-[#111] transition-colors hover:bg-[#e9e9eb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? copy[mode].busy : copy[mode].cta}
              </button>
            </form>

            {notice && (
              <p
                role="status"
                className="mt-4 rounded-lg border border-[#383838] bg-[#161616] px-3 py-2.5 text-center text-[11px] text-[#f5d247]"
              >
                {notice}
              </p>
            )}

            <p className="mt-6 text-center text-[11px] text-[#929298]">
              {isLogin ? 'Don’t have an account? ' : 'Already have an account? '}
              <Link
                to={isLogin ? '/signup' : '/login'}
                className="cursor-pointer font-medium text-white transition-colors duration-500 hover:text-[#a6a6ac]"
              >
                {isLogin ? 'Sign up' : 'Log in'}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
