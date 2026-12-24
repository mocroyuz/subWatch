import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthField } from '../components/auth/AuthField'
import { AuthHeroPanel } from '../components/auth/AuthHeroPanel'
import { useAuth } from '../context/AuthContext'
import { validateEmail } from '../lib/validation'

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationError = validateEmail(email)
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    setMessage(null)
    setError(null)
    try {
      await requestPasswordReset(email.trim())
      setMessage(
        'If an account exists for this email, you will receive a password reset link shortly. Please check your inbox and spam folder.',
      )
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to send the reset email. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page min-h-dvh bg-[var(--au-bg)] p-2 sm:p-2.5 lg:p-3">
      <div className="grid min-h-[calc(100dvh-1.5rem)] w-full grid-cols-1 grid-rows-[auto_1fr] md:grid-rows-none overflow-hidden rounded-[16px] bg-[var(--au-bg)] md:grid-cols-[1fr_1fr]">
        <AuthHeroPanel mode="login" />

        <section className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="w-full max-w-[340px]">
            <div className="mb-6 text-center">
              <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-[var(--au-ink)] sm:text-[25px]">
                Forgot Password?
              </h1>
              <p className="mt-1.5 text-[12px] max-lg:text-[14px] text-[var(--au-ink-2)]">
                Enter the email linked to your Banana Sub account and we’ll send you a reset link.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              <AuthField
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError(null)
                  setMessage(null)
                }}
                error={error ?? undefined}
                placeholder="e.g. johnfrans@gmail.com"
              />

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 h-[44px] max-lg:h-12 w-full cursor-pointer rounded-[8px] bg-[var(--au-btn)] text-[12px] max-lg:text-[14px] font-semibold text-[var(--au-on-btn)] transition-colors hover:bg-[var(--au-btn-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send reset link'}
              </button>
            </form>

            {message && (
              <p
                role="status"
                className="mt-4 rounded-lg border border-[var(--au-line)] bg-[var(--au-field)] px-3 py-2.5 text-center text-[11px] max-lg:text-[13px] leading-5 text-[var(--au-note)]"
              >
                {message}
              </p>
            )}

            <p className="mt-6 text-center text-[11px] max-lg:text-[13px] text-[var(--au-ink-2)]">
              Remember your password?{' '}
              <Link
                to="/login"
                className="cursor-pointer font-medium text-[var(--au-ink)] transition-colors duration-500 hover:text-[var(--au-ink-2)]"
              >
                Log in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
