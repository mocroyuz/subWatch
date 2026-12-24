import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  /** Adds the show/hide toggle shown at the right of password inputs. */
  revealable?: boolean
  aside?: ReactNode
}

export function AuthField({
  label,
  error,
  hint,
  revealable,
  aside,
  className = '',
  type = 'text',
  ...props
}: AuthFieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-[12px] font-medium text-[var(--au-ink)] max-lg:text-[14px]">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={revealable && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`block h-[42px] w-full max-lg:h-12 rounded-[8px] border bg-[var(--au-field)] px-3 text-[12px] text-[var(--au-ink)] placeholder:text-[var(--au-ink-2)] focus:outline-none focus:ring-4 ${
            error
              ? 'border-red-500/80 focus:ring-red-500/10'
              : 'border-[var(--au-line)] focus:border-[var(--au-ink-2)] focus:ring-[var(--au-ring)]'
          } ${revealable ? 'pr-10 max-lg:pr-12' : ''} ${className}`}
          {...props}
        />
        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex w-9 max-lg:w-12 items-center justify-center text-[var(--au-ink-2)] transition-colors hover:text-[var(--au-ink)]"
          >
            {revealed ? <EyeOff className="size-3.5 max-lg:size-[18px]" /> : <Eye className="size-3.5 max-lg:size-[18px]" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-[11px] text-[var(--au-err)]">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-[var(--au-ink-2)]">{hint}</p>
      ) : null}
    </div>
  )
}
