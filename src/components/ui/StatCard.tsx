interface StatCardProps {
  label: string
  value: string
  detail?: string
  tone?: 'default' | 'positive'
}

export function StatCard({ label, value, detail, tone = 'default' }: StatCardProps) {
  return (
    <div className="flex min-h-[124px] min-w-0 flex-col justify-between rounded-[17px] border border-[#e6e6e6] bg-white px-4 py-4 shadow-[0_8px_26px_-24px_rgba(0,0,0,.4)] sm:px-5 sm:py-[18px]">
      <p className="text-[11px] font-medium text-ink-3">{label}</p>
      <p className={`mt-3 text-[24px] font-semibold leading-tight tracking-[-.04em] tabular-nums ${tone === 'positive' ? 'text-accent' : 'text-ink'}`}>
        {value}
      </p>
      {detail && <p className="mt-1 text-[11px] text-ink-3">{detail}</p>}
    </div>
  )
}
