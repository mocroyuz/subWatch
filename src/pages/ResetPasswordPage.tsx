import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/auth/AuthField'
import { AuthHeroPanel } from '../components/auth/AuthHeroPanel'
import { useAuth } from '../context/AuthContext'
import { MIN_PASSWORD_LENGTH } from '../lib/validation'

export function ResetPasswordPage() {
  const { isAuthenticated, isLoading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [complete, setComplete] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Your password must contain at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await updatePassword(password)
      setComplete(true)
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Unable to update your password. Request a new reset link and try again.',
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
            {isLoading ? (
              <p className="text-center text-[12px] max-lg:text-[14px] text-[var(--au-ink-2)]">Checking your recovery link…</p>
            ) : complete ? (
              <div className="text-center">
                <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-[var(--au-ink)]">
                  Password updated
                </h1>
                <p className="mt-2 text-[12px] max-lg:text-[14px] leading-5 text-[var(--au-ink-2)]">
                  Your Banana Sub password has been changed successfully.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/app', { replace: true })}
                  className="mt-6 h-[44px] max-lg:h-12 w-full cursor-pointer rounded-[8px] bg-[var(--au-btn)] text-[12px] max-lg:text-[14px] font-semibold text-[var(--au-on-btn)] transition-colors hover:bg-[var(--au-btn-hover)]"
                >
                  Continue to Banana Sub
                </button>
              </div>
            ) : !isAuthenticated ? (
              <div className="text-center">
                <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-[var(--au-ink)]">
                  Reset link unavailable
                </h1>
                <p className="mt-2 text-[12px] max-lg:text-[14px] leading-5 text-[var(--au-ink-2)]">
                  This password reset link is invalid or has expired. Request a new link to continue.
                </p>
                <Link
                  to="/forgot-password"
                  className="mt-6 flex h-[44px] max-lg:h-12 w-full cursor-pointer items-center justify-center rounded-[8px] bg-[var(--au-btn)] text-[12px] max-lg:text-[14px] font-semibold text-[var(--au-on-btn)] transition-colors hover:bg-[var(--au-btn-hover)]"
                >
                  Request a new link
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-6 text-center">
                  <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-[var(--au-ink)] sm:text-[25px]">
                    Set a new password
                  </h1>
                  <p className="mt-1.5 text-[12px] max-lg:text-[14px] text-[var(--au-ink-2)]">
                    Choose a new password for your Banana Sub account.
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                  <AuthField
                    label="New password"
                    type="password"
                    revealable
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your new password"
                  />
                  <p className="mt-1.5 text-[11px] max-lg:text-[13px] text-[var(--au-ink-2)]">
                    Must be at least {MIN_PASSWORD_LENGTH} characters.
                  </p>
                  <AuthField
                    label="Confirm new password"
                    type="password"
                    revealable
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm your new password"
                  />

                  {error && (
                    <p role="alert" className="rounded-lg border border-[var(--au-err-line)] bg-[var(--au-err-bg)] px-3 py-2.5 text-[11px] max-lg:text-[13px] leading-5 text-[var(--au-err)]">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-1 h-[44px] max-lg:h-12 w-full cursor-pointer rounded-[8px] bg-[var(--au-btn)] text-[12px] max-lg:text-[14px] font-semibold text-[var(--au-on-btn)] transition-colors hover:bg-[var(--au-btn-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'Updating password…' : 'Update password'}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
