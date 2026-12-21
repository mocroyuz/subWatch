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
    <main className="min-h-screen bg-black p-2 sm:p-2.5 lg:p-3">
      <div className="grid min-h-[calc(100vh-1.5rem)] w-full grid-cols-1 overflow-hidden rounded-[16px] bg-black md:grid-cols-[1fr_1fr]">
        <AuthHeroPanel mode="login" />

        <section className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="w-full max-w-[340px]">
            {isLoading ? (
              <p className="text-center text-[12px] text-[#929298]">Checking your recovery link…</p>
            ) : complete ? (
              <div className="text-center">
                <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-white">
                  Password updated
                </h1>
                <p className="mt-2 text-[12px] leading-5 text-[#929298]">
                  Your Banana Sub password has been changed successfully.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/app', { replace: true })}
                  className="mt-6 h-[44px] w-full cursor-pointer rounded-[8px] bg-white text-[12px] font-semibold text-[#111] transition-colors hover:bg-[#e9e9eb]"
                >
                  Continue to Banana Sub
                </button>
              </div>
            ) : !isAuthenticated ? (
              <div className="text-center">
                <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-white">
                  Reset link unavailable
                </h1>
                <p className="mt-2 text-[12px] leading-5 text-[#929298]">
                  This password reset link is invalid or has expired. Request a new link to continue.
                </p>
                <Link
                  to="/forgot-password"
                  className="mt-6 flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[8px] bg-white text-[12px] font-semibold text-[#111] transition-colors hover:bg-[#e9e9eb]"
                >
                  Request a new link
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-6 text-center">
                  <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-white sm:text-[25px]">
                    Set a new password
                  </h1>
                  <p className="mt-1.5 text-[12px] text-[#929298]">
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
                  <p className="mt-1.5 text-[11px] text-[#8b8b91]">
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
                    <p role="alert" className="rounded-lg border border-red-900/70 bg-red-950/30 px-3 py-2.5 text-[11px] leading-5 text-red-300">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-1 h-[44px] w-full cursor-pointer rounded-[8px] bg-white text-[12px] font-semibold text-[#111] transition-colors hover:bg-[#e9e9eb] disabled:cursor-not-allowed disabled:opacity-60"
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
