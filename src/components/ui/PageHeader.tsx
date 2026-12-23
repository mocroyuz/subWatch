import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description: string
  action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <header className="mb-7 flex flex-col gap-4 border-b border-[#e7e7e7] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <span aria-hidden="true" className="mb-3 block h-1 w-10 rounded-full bg-brand" />
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.17em] text-ink-3">Banana Sub workspace</p>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-.045em] text-ink sm:text-[30px]">{title}</h1>
        <p className="mt-2 max-w-2xl text-[13px] leading-6 text-ink-2">{description}</p>
      </div>
      {action && <div className="flex shrink-0 items-center">{action}</div>}
    </header>
  )
}
