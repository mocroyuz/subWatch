import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

const control =
  'block w-full rounded-md border bg-canvas px-3 text-sm text-ink shadow-xs placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-ink/15 disabled:bg-surface'

function controlClass(hasError: boolean) {
  return `${control} h-9 ${hasError ? 'border-danger' : 'border-line-strong focus:border-ink'}`
}

interface FieldShellProps {
  id: string
  label: string
  error?: string
  hint?: string
  labelAside?: ReactNode
  children: ReactNode
}

function FieldShell({ id, label, error, hint, labelAside, children }: FieldShellProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {labelAside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  labelAside?: ReactNode
}

export function InputField({ label, error, hint, labelAside, className = '', ...props }: InputFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} labelAside={labelAside}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlClass(Boolean(error))} ${className}`}
        {...props}
      />
    </FieldShell>
  )
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
  options: { value: string; label: string }[]
}

export function SelectField({ label, error, options, className = '', ...props }: SelectFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlClass(Boolean(error))} ${className}`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  error?: string
}

export function CheckboxField({ label, error, className = '', ...props }: CheckboxFieldProps) {
  const id = useId()
  return (
    <div>
      <div className="flex items-start gap-2">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          className={`mt-0.5 size-4 rounded-sm border-line-strong accent-ink ${className}`}
          {...props}
        />
        <label htmlFor={id} className="text-[13px] leading-5 text-ink-2">
          {label}
        </label>
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  )
}
