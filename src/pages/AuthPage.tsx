import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/auth/AuthField'
import { AuthHeroPanel } from '../components/auth/AuthHeroPanel'
import { GoogleIcon } from '../components/auth/AuthIcons'
import { useAuth } from '../context/AuthContext'
import { MIN_PASSWORD_LENGTH, validateEmail } from '../lib/validation'

type Mode = 'login' | 'signup'

interface FormState {
  firstName: string
  lastName: string
  email: string
  password: string
  remember: boolean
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
  } else if (!form.password) {
    errors.password = 'Enter your password.'
  }

  return errors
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
    <main className="min-h-screen bg-black p-3 sm:p-4 lg:p-5">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] w-full max-w-[1600px] grid-cols-1 overflow-hidden rounded-[26px] bg-black md:grid-cols-[1.08fr_0.92fr]">
        <AuthHeroPanel mode={mode} />

        <section className="flex items-center justify-center px-5 py-12 sm:px-10 lg:px-14">
          <div className="w-full max-w-[460px]">
            <div className="mb-9 text-center">
              <h1 className="text-[27px] font-semibold tracking-[-0.035em] text-white sm:text-[30px]">
                {copy[mode].title}
              </h1>
              <p className="mt-2 text-[14px] text-[#929298]">
                {copy[mode].subtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
              className="flex h-[56px] w-full items-center justify-center gap-3 rounded-[10px] border border-[#303034] bg-black text-[14px] font-medium text-white transition-colors hover:bg-[#151518] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="my-7 flex items-center gap-4 text-[13px] text-[#8b8b91]">
              <span className="h-px flex-1 bg-[#29292d]" />
              <span>Or continue with email</span>
              <span className="h-px flex-1 bg-[#29292d]" />
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {!isLogin && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  <p className="mt-2 text-[12px] text-[#8b8b91]">
                    Must be at least {MIN_PASSWORD_LENGTH} characters.
                  </p>
                )}
              </div>

              {isLogin && (
                <div className="flex items-center justify-between text-[13px] text-[#a6a6ac]">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.remember}
                      onChange={(event) => update('remember', event.target.checked)}
                      className="size-4 rounded border-[#444] bg-[#1a1a1c] accent-white"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setNotice('Password reset is not set up yet.')}
                    className="text-white transition-colors hover:text-[#c7a2ff]"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 h-[58px] w-full rounded-[10px] bg-white text-[14px] font-semibold text-[#111] transition-colors hover:bg-[#e9e9eb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? copy[mode].busy : copy[mode].cta}
              </button>
            </form>

            {notice && (
              <p
                role="status"
                className="mt-5 rounded-lg border border-[#38303f] bg-[#17131d] px-4 py-3 text-center text-[13px] text-[#d8c6ef]"
              >
                {notice}
              </p>
            )}

            <p className="mt-8 text-center text-[13px] text-[#929298]">
              {isLogin ? 'Don’t have an account? ' : 'Already have an account? '}
              <Link
                to={isLogin ? '/signup' : '/login'}
                className="font-medium text-white transition-colors hover:text-[#c7a2ff]"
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
