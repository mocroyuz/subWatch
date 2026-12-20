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
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-[14px] font-medium text-[#ededf0]">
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
          className={`block h-[58px] w-full rounded-[10px] border bg-[#1b1b1d] px-4 text-[14px] text-white placeholder:text-[#85858d] focus:outline-none focus:ring-4 ${
            error
              ? 'border-red-500/80 focus:ring-red-500/10'
              : 'border-[#252529] focus:border-[#a855f7] focus:ring-[#a855f7]/10'
          } ${revealable ? 'pr-12' : ''} ${className}`}
          {...props}
        />
        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#8b8b91] transition-colors hover:text-white"
          >
            {revealed ? <EyeOff className="size-[17px]" /> : <Eye className="size-[17px]" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#8b8b91]">{hint}</p>
      ) : null}
    </div>
  )
}
