import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/auth/AuthField'
import { AuthHeroPanel } from '../components/auth/AuthHeroPanel'
import { GoogleIcon } from '../components/auth/AuthIcons'
import { ExternalLink } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { MIN_PASSWORD_LENGTH, validateEmail } from '../lib/validation'
import { legal } from '../data/legal'
import { supabase } from '../lib/supabase'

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
  const linkClass = 'text-[var(--au-ink)] underline underline-offset-2 transition-colors hover:text-[var(--au-ink-2)]'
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
    subtitle: 'Enter your details to access your Banana Sub account.',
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
  const { user, login, signup, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  /** `firstName` and `email` come from the form at the foot of the landing page. */
  const arrival = location.state as { from?: string; firstName?: string; email?: string } | null
  const redirectTo = arrival?.from ?? '/app'
  const isLogin = mode === 'login'

  const [form, setForm] = useState<FormState>({
    firstName: arrival?.firstName ?? '',
    lastName: '',
    email: arrival?.email ?? '',
    password: '',
    remember: true,
    accepted: false,
  })
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const acceptRef = useRef<HTMLInputElement>(null)

  // After Google redirects back, persist the version and time the user accepted.
  useEffect(() => {
    if (!user?.id) return
    let pending = ''
    try {
      pending = window.localStorage.getItem('subwatch.pending-legal-acceptance') ?? ''
    } catch {
      return
    }
    if (!pending) return
    let acceptance: { version?: string; acceptedAt?: string }
    try {
      acceptance = JSON.parse(pending) as { version?: string; acceptedAt?: string }
    } catch {
      window.localStorage.removeItem('subwatch.pending-legal-acceptance')
      return
    }
    if (acceptance.version !== legal.termsVersion || !acceptance.acceptedAt) return
    void supabase.auth.updateUser({
      data: { terms_version: acceptance.version, terms_accepted_at: acceptance.acceptedAt },
    }).then(({ error }) => {
      if (!error) window.localStorage.removeItem('subwatch.pending-legal-acceptance')
      else setNotice('Your sign-in succeeded, but the acceptance record could not be saved. Please contact support.')
    })
  }, [user?.id])

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
    if (notice) setNotice(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(mode, form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      // The box is under the button: bring it into view when it is all that is missing.
      if (Object.keys(found).join() === 'accepted') acceptRef.current?.focus()
      return
    }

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
    if (!isLogin && !form.accepted) {
      acceptRef.current?.focus()
      setErrors((current) => ({ ...current, accepted: 'Please accept the Terms of Service and Privacy Policy to continue with Google.' }))
      return
    }
    setSubmitting(true)
    setNotice(null)
    try {
      // Only recorded when the box was really ticked, which is on the sign-up page.
      if (!isLogin) {
        window.localStorage.setItem('subwatch.pending-legal-acceptance', JSON.stringify({
          version: legal.termsVersion,
          acceptedAt: new Date().toISOString(),
        }))
      }
      await signInWithGoogle()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to continue with Google. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page min-h-dvh bg-[var(--au-bg)] p-2 sm:p-2.5 lg:p-3">
      <div className="grid min-h-[calc(100dvh-1.5rem)] w-full grid-cols-1 grid-rows-[auto_1fr] md:grid-rows-none overflow-hidden rounded-[16px] bg-[var(--au-bg)] md:grid-cols-[1fr_1fr]">
        <AuthHeroPanel mode={mode} />

        <section className="relative flex min-h-full items-center justify-center px-4 pb-16 pt-8 max-md:flex-col max-md:justify-start max-md:pb-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Return to landing page"
            title="Return to landing page"
            className="absolute right-3 top-5 inline-flex size-9 max-lg:size-11 items-center justify-center rounded-full border border-[var(--au-line)] text-[var(--au-ink-2)] transition-colors duration-300 hover:border-[var(--au-ink-2)] hover:bg-[var(--au-hover)] hover:text-[var(--au-ink)] sm:right-7 sm:top-7"
          >
            <span aria-hidden="true" className="text-lg leading-none">←</span>
          </Link>

          <nav
            aria-label="Legal links"
            className="z-10 flex items-center gap-3 max-md:order-last max-md:mt-5 md:absolute md:bottom-5 md:right-5 text-[12px] max-lg:text-[14px] text-[var(--au-ink)] sm:bottom-6 sm:right-7 sm:text-[13px]"
          >
            <Link
              to="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 underline underline-offset-4 max-lg:min-h-11 transition-colors duration-300 hover:text-[var(--au-ink-2)]"
            >
              Terms of Service
              <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </Link>
            <span aria-hidden="true" className="text-[var(--au-line-2)]">·</span>
            <Link
              to="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 underline underline-offset-4 max-lg:min-h-11 transition-colors duration-300 hover:text-[var(--au-ink-2)]"
            >
              Privacy Policy
              <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </nav>
          <div className="w-full max-w-[340px]">
            <div className="mb-6 text-center">
              <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-[var(--au-ink)] sm:text-[25px]">
                {copy[mode].title}
              </h1>
              <p className="mt-1.5 text-[12px] max-lg:text-[14px] text-[var(--au-ink-2)]">
                {copy[mode].subtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
              className="flex h-[44px] max-lg:h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--au-line)] bg-[var(--au-bg)] text-[12px] max-lg:text-[14px] font-medium text-[var(--au-ink)] transition-colors hover:bg-[var(--au-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-[11px] max-lg:text-[13px] text-[var(--au-ink-2)]">
              <span className="h-px flex-1 bg-[var(--au-line)]" />
              <span>Or continue with email</span>
              <span className="h-px flex-1 bg-[var(--au-line)]" />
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
                  <p className="mt-1.5 text-[11px] max-lg:text-[13px] text-[var(--au-ink-2)]">
                    Must be at least {MIN_PASSWORD_LENGTH} characters.
                  </p>
                )}
              </div>

              {isLogin && (
                <div className="flex items-center justify-between text-[11px] max-lg:text-[13px] text-[var(--au-ink-2)]">
                  <label className="flex cursor-pointer items-center gap-1.5 max-lg:min-h-11 max-lg:gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.remember}
                      onChange={(event) => update('remember', event.target.checked)}
                      className="size-3.5 max-lg:size-[18px] rounded border-[var(--au-line-2)] bg-[var(--au-field)] accent-[var(--au-btn)]"
                    />
                    Remember me
                  </label>
                  <Link
                    to="/forgot-password"
                    className="inline-flex cursor-pointer items-center max-lg:min-h-11 text-[var(--au-ink)] transition-colors duration-500 hover:text-[var(--au-ink-2)]"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 h-[44px] max-lg:h-12 w-full cursor-pointer rounded-[8px] bg-[var(--au-btn)] text-[12px] max-lg:text-[14px] font-semibold text-[var(--au-on-btn)] transition-colors hover:bg-[var(--au-btn-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? copy[mode].busy : copy[mode].cta}
              </button>
            </form>

            {notice && (
              <p
                role="status"
                className="mt-4 rounded-lg border border-[var(--au-line)] bg-[var(--au-field)] px-3 py-2.5 text-center text-[11px] max-lg:text-[13px] text-[var(--au-note)]"
              >
                {notice}
              </p>
            )}

            <p className="mt-6 text-center text-[11px] max-lg:text-[13px] text-[var(--au-ink-2)]">
              {isLogin ? 'Don’t have an account? ' : 'Already have an account? '}
              <Link
                to={isLogin ? '/signup' : '/login'}
                className="inline-block cursor-pointer max-lg:px-1 max-lg:py-2.5 font-medium text-[var(--au-ink)] transition-colors duration-500 hover:text-[var(--au-ink-2)]"
              >
                {isLogin ? 'Sign up' : 'Log in'}
              </Link>
            </p>

            {!isLogin && (
              <div className="mt-3 text-center">
                <label className="inline-flex cursor-pointer items-start gap-2 text-left text-[11px] max-lg:text-[13px] leading-4 max-lg:gap-3 max-lg:py-2 max-lg:leading-5 text-[var(--au-ink-2)]">
                  <input
                    ref={acceptRef}
                    type="checkbox"
                    checked={form.accepted}
                    onChange={(event) => update('accepted', event.target.checked)}
                    aria-invalid={Boolean(errors.accepted)}
                    className="mt-px size-3.5 max-lg:size-[18px] flex-none rounded border-[var(--au-line-2)] bg-[var(--au-field)] accent-[var(--au-btn)]"
                  />
                  <span>I agree to the <LegalLinks />.</span>
                </label>
                {errors.accepted && (
                  <p role="alert" className="mt-1.5 text-[11px] max-lg:text-[13px] text-[var(--au-err)]">
                    {errors.accepted}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
