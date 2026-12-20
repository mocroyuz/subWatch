interface StatCardProps {
  label: string
  value: string
  detail?: string
  tone?: 'default' | 'positive'
}

export function StatCard({ label, value, detail, tone = 'default' }: StatCardProps) {
  return (
    <div className="rounded-lg border border-line bg-canvas px-4 py-3.5 shadow-xs sm:px-5 sm:py-4">
      <p className="text-[13px] text-ink-3">{label}</p>
      <p className={`mt-1 text-xl font-semibold tracking-tight tabular-nums ${tone === 'positive' ? 'text-accent' : 'text-ink'}`}>
        {value}
      </p>
      {detail && <p className="mt-0.5 text-xs text-ink-3">{detail}</p>}
    </div>
  )
}
