export function Asterisk({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="currentColor">
      <rect x="16.5" y="2" width="7" height="36" rx="2.2" />
      <rect x="16.5" y="2" width="7" height="36" rx="2.2" transform="rotate(60 20 20)" />
      <rect x="16.5" y="2" width="7" height="36" rx="2.2" transform="rotate(120 20 20)" />
    </svg>
  )
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h5.9a5.04 5.04 0 0 1-2.19 3.31v2.75h3.54c2.07-1.91 3.25-4.72 3.25-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.54-2.75c-.98.66-2.24 1.05-3.74 1.05-2.87 0-5.3-1.94-6.17-4.54H2.17v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.17a11 11 0 0 0 0 9.88l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.17 7.06l3.66 2.84C6.7 7.32 9.13 5.38 12 5.38z" />
    </svg>
  )
}

export function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#3b5998" />
      <path fill="#fff" d="M13.2 19v-6.2h2.1l.35-2.4H13.2V8.9c0-.7.2-1.17 1.2-1.17h1.28V5.57C15.46 5.54 14.7 5.47 13.8 5.47c-1.9 0-3.2 1.16-3.2 3.3v1.63H8.5v2.4h2.1V19h2.6z" />
    </svg>
  )
}
