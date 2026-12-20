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

export function AuthField({ label, error, hint, revealable, aside, className = '', type = 'text', ...props }: AuthFieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-[15px] text-black">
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
          className={`block h-11 w-full rounded-xl border-[1.5px] bg-white px-4 text-[13px] text-[#444] placeholder:text-[#a1a1aa] focus:outline-none focus:ring-4 ${
            error
              ? 'border-danger focus:ring-danger/15'
              : 'border-[#d4d4d8] focus:border-[#4538ff] focus:ring-[#4538ff]/15'
          } ${revealable ? 'pr-11' : ''} ${className}`}
          {...props}
        />
        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#6b6b76] hover:text-black"
          >
            {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#8a8a94]">{hint}</p>
      ) : null}
    </div>
  )
}
