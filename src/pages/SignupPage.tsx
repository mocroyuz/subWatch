import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/layout/AuthLayout'
import { Button } from '../components/ui/Button'
import { CheckboxField, InputField } from '../components/ui/Field'
import { useAuth } from '../context/AuthContext'
import { MIN_PASSWORD_LENGTH, validateEmail } from '../lib/validation'

interface FormState {
  name: string
  email: string
  password: string
  confirm: string
  terms: boolean
}

type Errors = Partial<Record<keyof FormState, string>>

function validate(form: FormState): Errors {
  const errors: Errors = {}
  if (!form.name.trim()) errors.name = 'Enter your full name.'
  errors.email = validateEmail(form.email)
  if (!form.password) errors.password = 'Choose a password.'
  else if (form.password.length < MIN_PASSWORD_LENGTH)
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (!form.confirm) errors.confirm = 'Confirm your password.'
  else if (form.confirm !== form.password) errors.confirm = 'Passwords do not match.'
  if (!form.terms) errors.terms = 'You need to accept the terms to continue.'
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as Errors
}

export function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState<FormState>({ name: '', email: '', password: '', confirm: '', terms: false })
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [formNotice, setFormNotice] = useState('')

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
    setFormNotice('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    setFormError('')
    setFormNotice('')
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      const user = await signup({ name: form.name.trim(), email: form.email.trim(), password: form.password })
      if (user) navigate('/app', { replace: true })
      else setFormNotice('Your account has been created. Check your inbox and confirm your email before logging in.')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking your subscriptions in a few minutes."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4">
            Login
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <InputField
          label="Full name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          autoFocus
        />
        <InputField
          label="Email address"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
        />
        <InputField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          error={errors.password}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        />
        <InputField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={(e) => update('confirm', e.target.value)}
          error={errors.confirm}
        />
        <CheckboxField
          checked={form.terms}
          onChange={(e) => update('terms', e.target.checked)}
          error={errors.terms}
          label={
            <>
              I agree to the{' '}
              <Link to="/terms" target="_blank" className="font-medium text-ink underline underline-offset-4">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" target="_blank" className="font-medium text-ink underline underline-offset-4">
                Privacy Policy
              </Link>
              .
            </>
          }
        />
        {formError && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {formError}
          </p>
        )}
        {formNotice && (
          <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {formNotice}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  )
}
