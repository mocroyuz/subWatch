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
    <main className="min-h-screen bg-black p-2 sm:p-2.5 lg:p-3">
      <div className="grid min-h-[calc(100vh-1.5rem)] w-full grid-cols-1 overflow-hidden rounded-[16px] bg-black md:grid-cols-[1fr_1fr]">
        <AuthHeroPanel mode="login" />

        <section className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="w-full max-w-[340px]">
            <div className="mb-6 text-center">
              <h1 className="text-[23px] font-semibold tracking-[-0.035em] text-white sm:text-[25px]">
                Forgot Password?
              </h1>
              <p className="mt-1.5 text-[12px] text-[#929298]">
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
                className="mt-1 h-[44px] w-full cursor-pointer rounded-[8px] bg-white text-[12px] font-semibold text-[#111] transition-colors hover:bg-[#e9e9eb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send reset link'}
              </button>
            </form>

            {message && (
              <p
                role="status"
                className="mt-4 rounded-lg border border-[#244b35] bg-[#101c15] px-3 py-2.5 text-center text-[11px] leading-5 text-[#b7f7ce]"
              >
                {message}
              </p>
            )}

            <p className="mt-6 text-center text-[11px] text-[#929298]">
              Remember your password?{' '}
              <Link
                to="/login"
                className="cursor-pointer font-medium text-white transition-colors duration-500 hover:text-[#a6a6ac]"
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
