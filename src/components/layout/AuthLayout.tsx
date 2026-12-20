import type { ReactNode } from 'react'
import { Logo } from '../ui/Logo'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="flex h-14 items-center px-4 sm:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-8 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">
          <div className="rounded-lg border border-line bg-canvas p-6 shadow-sm sm:p-8">
            <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
            <p className="mt-1 text-[13.5px] text-ink-2">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          <p className="mt-5 text-center text-[13px] text-ink-2">{footer}</p>
        </div>
      </main>
    </div>
  )
}
