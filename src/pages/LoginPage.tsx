import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/layout/AuthLayout'
import { Button } from '../components/ui/Button'
import { CheckboxField, InputField } from '../components/ui/Field'
import { useAuth } from '../context/AuthContext'
import { validateEmail } from '../lib/validation'

interface Errors {
  email?: string
  password?: string
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/app'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [showResetNotice, setShowResetNotice] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found: Errors = {
      email: validateEmail(email),
      password: password ? undefined : 'Enter your password.',
    }
    setErrors(found)
    if (found.email || found.password) return

    setSubmitting(true)
    try {
      await login({ email: email.trim(), password, remember })
      navigate(redirectTo, { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Log in to SubWatch"
      subtitle="Welcome back. Enter your details to continue."
      footer={
        <>
          Don’t have an account?{' '}
          <Link to="/signup" className="font-medium text-ink underline underline-offset-4">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <InputField
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
          autoFocus
        />
        <InputField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          labelAside={
            <button
              type="button"
              onClick={() => setShowResetNotice(true)}
              className="text-xs text-ink-2 underline-offset-4 hover:text-ink hover:underline"
            >
              Forgot password?
            </button>
          }
        />
        {showResetNotice && (
          <p role="status" className="rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink-2">
            Password reset will be available once accounts are connected to a backend.
          </p>
        )}
        <CheckboxField label="Remember me" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Login'}
        </Button>
      </form>
      <p className="mt-4 text-center text-xs text-ink-3">Demo mode: any valid email and password will work.</p>
    </AuthLayout>
  )
}
