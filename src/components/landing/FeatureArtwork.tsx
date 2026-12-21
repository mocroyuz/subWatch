import {
  Activity,
  ArrowUpRight,
  Bell,
  Bot,
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock3,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Sparkles,
  Users,
  WandSparkles,
} from 'lucide-react'

export type FeatureArtworkVariant = 'ai' | 'team' | 'price' | 'renewals'

const shell =
  'relative isolate aspect-[1.18] overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-[#edf4ee] via-[#f8faf8] to-[#e9f0eb] p-5 shadow-sm sm:aspect-[1.28] sm:p-7'

function AiArtwork() {
  return (
    <div className={shell}>
      <div className="absolute -right-10 -top-12 size-52 rounded-full bg-[#d6e8d9]/70 blur-2xl" />
      <div className="absolute -bottom-16 -left-12 size-56 rounded-full bg-white/80 blur-2xl" />
      <div className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.15em] text-ink-3 sm:left-7 sm:top-7">
        <span className="size-1.5 rounded-full bg-accent" /> AI workspace
      </div>
      <div className="absolute left-[8%] top-[25%] grid size-12 place-items-center rounded-2xl border border-white bg-white text-accent shadow-sm sm:size-14">
        <Bot className="size-6 sm:size-7" strokeWidth={1.6} />
      </div>
      <div className="absolute right-[9%] top-[18%] grid size-10 place-items-center rounded-xl border border-white bg-white/90 text-[#8b9b8e] shadow-sm sm:size-12">
        <Sparkles className="size-5" strokeWidth={1.6} />
      </div>
      <div className="absolute bottom-[13%] right-[8%] flex items-center gap-2 rounded-xl border border-white bg-white/90 px-3 py-2 text-[10px] font-medium text-ink-2 shadow-sm sm:text-xs">
        <span className="grid size-6 place-items-center rounded-lg bg-accent-soft text-accent"><Check className="size-3.5" /></span>
        Secure connection
      </div>
      <div className="absolute left-[18%] top-[31%] w-[66%] rounded-2xl border border-white bg-white/95 p-4 shadow-[0_16px_50px_-30px_rgba(27,54,43,.35)] sm:p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-accent-soft text-accent"><WandSparkles className="size-4" /></span>
            <span className="text-[11px] font-semibold text-ink sm:text-xs">Ask your AI assistant</span>
          </div>
          <MoreHorizontal className="size-4 text-ink-3" />
        </div>
        <div className="mt-4 rounded-xl bg-[#f3f6f3] px-3 py-3 text-[10px] leading-5 text-ink-2 sm:text-xs">
          Which subscriptions renew this month?
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="grid size-6 place-items-center rounded-full bg-accent text-white"><Sparkles className="size-3" /></span>
          <div className="h-2 w-[48%] rounded-full bg-[#dce5de]" />
          <div className="h-2 w-[20%] rounded-full bg-[#edf1ed]" />
        </div>
        <div className="mt-3 flex gap-2">
          <span className="h-1.5 w-[70%] rounded-full bg-[#e8ede8]" />
          <span className="h-1.5 w-[18%] rounded-full bg-[#e8ede8]" />
        </div>
      </div>
      <div className="absolute bottom-[13%] left-[8%] flex items-center gap-2 rounded-xl border border-white bg-white/90 px-3 py-2 text-[10px] font-medium text-ink-2 shadow-sm sm:text-xs">
        <MessageSquare className="size-4 text-accent" /> MCP connected
      </div>
    </div>
  )
}

function TeamArtwork() {
  const members = ['bg-[#dce8df] text-[#426950]', 'bg-[#e9e2d7] text-[#8a6849]', 'bg-[#e1e6f0] text-[#52678a]']
  return (
    <div className={shell}>
      <div className="absolute -left-12 -top-14 size-56 rounded-full bg-white/90 blur-2xl" />
      <div className="absolute -bottom-12 -right-8 size-52 rounded-full bg-[#d8e8dc]/80 blur-2xl" />
      <div className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.15em] text-ink-3 sm:left-7 sm:top-7">
        <span className="size-1.5 rounded-full bg-accent" /> Shared workspace
      </div>
      <div className="absolute left-[8%] top-[21%] h-[65%] w-[84%] overflow-hidden rounded-2xl border border-white bg-white/95 shadow-[0_18px_50px_-32px_rgba(27,54,43,.38)]">
        <div className="flex h-full">
          <div className="hidden w-[22%] flex-col items-center gap-3 border-r border-line bg-[#f5f8f5] py-4 sm:flex">
            <span className="grid size-8 place-items-center rounded-xl bg-accent text-white"><Users className="size-4" /></span>
            {members.map((color, i) => <span key={i} className={`grid size-7 place-items-center rounded-full text-[9px] font-semibold ${color}`}>{['AM', 'JL', 'SK'][i]}</span>)}
            <span className="mt-auto grid size-7 place-items-center rounded-full border border-dashed border-line text-ink-3"><Plus className="size-3.5" /></span>
          </div>
          <div className="min-w-0 flex-1 p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-2 w-24 rounded-full bg-[#cad6cc]" />
                <div className="mt-2 h-1.5 w-16 rounded-full bg-[#e7ece8]" />
              </div>
              <div className="flex -space-x-2">
                {members.map((color, i) => <span key={i} className={`grid size-7 place-items-center rounded-full border-2 border-white text-[8px] font-bold ${color}`}>{['A', 'J', 'S'][i]}</span>)}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {['Subscriptions', 'Monthly total', 'Renewals'].map((label, i) => (
                <div key={label} className="rounded-lg bg-[#f5f8f5] p-2">
                  <div className="h-1 w-full rounded-full bg-[#dfe7e0]" />
                  <div className="mt-2 h-2 w-[62%] rounded-full bg-[#b9cbbd]" />
                  <div className="mt-1 text-[8px] text-ink-3">{label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {['Design tools', 'Cloud services', 'Team software'].map((label, i) => (
                <div key={label} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-2">
                  <span className={`size-6 rounded-md ${['bg-[#e7eee8]', 'bg-[#eee9e2]', 'bg-[#e8eaf1]'][i]}`} />
                  <div className="min-w-0 flex-1">
                    <div className="h-1.5 w-20 rounded-full bg-[#d5dfd7]" />
                    <div className="mt-1 h-1 w-12 rounded-full bg-[#edf1ed]" />
                  </div>
                  <span className="rounded-full bg-accent-soft px-2 py-1 text-[8px] font-medium text-accent">Shared</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-[10%] right-[6%] rounded-xl border border-white bg-white px-3 py-2 shadow-md">
        <div className="flex items-center gap-2 text-[10px] font-medium text-ink-2"><span className="size-1.5 rounded-full bg-[#70a47a]" /> 3 teammates online</div>
      </div>
    </div>
  )
}

function PriceArtwork() {
  return (
    <div className={shell}>
      <div className="absolute -right-12 -top-14 size-60 rounded-full bg-[#d7e8da]/80 blur-2xl" />
      <div className="absolute -bottom-16 -left-10 size-56 rounded-full bg-white/90 blur-2xl" />
      <div className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.15em] text-ink-3 sm:left-7 sm:top-7">
        <span className="size-1.5 rounded-full bg-accent" /> Price intelligence
      </div>
      <div className="absolute left-[7%] top-[23%] w-[86%] rounded-2xl border border-white bg-white/95 p-4 shadow-[0_18px_50px_-32px_rgba(27,54,43,.38)] sm:p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[10px] font-medium text-ink-3">Price history</div>
            <div className="mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl">€12.99 <span className="text-xs font-medium text-ink-3">/ month</span></div>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-accent-soft px-2 py-1 text-[9px] font-semibold text-accent"><Activity className="size-3" /> Tracked</span>
        </div>
        <div className="mt-5 h-32 w-full">
          <svg viewBox="0 0 420 125" className="h-full w-full" role="img" aria-label="Illustrative subscription price history chart">
            <defs>
              <linearGradient id="price-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#8fb59a" stopOpacity=".32" />
                <stop offset="100%" stopColor="#8fb59a" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[25, 60, 95].map(y => <line key={y} x1="8" x2="410" y1={y} y2={y} stroke="#e8eee9" strokeDasharray="4 5" />)}
            <path d="M8 96 C55 91 56 70 104 76 S151 88 194 59 S257 68 294 43 S348 52 410 18 L410 119 L8 119 Z" fill="url(#price-fill)" />
            <path d="M8 96 C55 91 56 70 104 76 S151 88 194 59 S257 68 294 43 S348 52 410 18" fill="none" stroke="#4f8660" strokeWidth="3" strokeLinecap="round" />
            {[8, 104, 194, 294, 410].map((x, i) => <circle key={x} cx={x} cy={[96, 76, 59, 43, 18][i]} r="4" fill="#fff" stroke="#4f8660" strokeWidth="2" />)}
          </svg>
        </div>
        <div className="mt-3 flex justify-between text-[9px] text-ink-3"><span>Jan</span><span>Mar</span><span>May</span><span>Jul</span><span>Sep</span></div>
      </div>
      <div className="absolute bottom-[10%] right-[7%] flex items-center gap-3 rounded-xl border border-white bg-white px-3 py-2.5 shadow-md">
        <span className="grid size-8 place-items-center rounded-lg bg-[#eef4ed] text-accent"><CircleDollarSign className="size-4" /></span>
        <div><div className="text-[9px] text-ink-3">Potential savings</div><div className="text-xs font-semibold text-ink">Compare plans</div></div>
        <ArrowUpRight className="size-4 text-ink-3" />
      </div>
    </div>
  )
}

function RenewalsArtwork() {
  return (
    <div className={shell}>
      <div className="absolute -bottom-12 -right-10 size-60 rounded-full bg-[#dce9df]/90 blur-2xl" />
      <div className="absolute -left-12 -top-12 size-52 rounded-full bg-white/90 blur-2xl" />
      <div className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.15em] text-ink-3 sm:left-7 sm:top-7">
        <span className="size-1.5 rounded-full bg-accent" /> Renewal calendar
      </div>
      <div className="absolute left-[8%] top-[23%] w-[84%] rounded-2xl border border-white bg-white/95 p-4 shadow-[0_18px_50px_-32px_rgba(27,54,43,.38)] sm:p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><CalendarDays className="size-4 text-accent" /><span className="text-xs font-semibold text-ink">Upcoming renewals</span></div>
          <div className="flex gap-1.5"><span className="size-1.5 rounded-full bg-[#dfe7e0]" /><span className="size-1.5 rounded-full bg-[#dfe7e0]" /><span className="size-1.5 rounded-full bg-[#dfe7e0]" /></div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="pb-1 text-[9px] font-medium text-ink-3">{d}</span>)}
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} className={`relative grid aspect-square place-items-center rounded-lg text-[9px] ${[5, 12, 19, 24].includes(i) ? 'bg-accent-soft font-semibold text-accent' : 'text-ink-2'}`}>
              {i + 1}
              {[5, 12, 19, 24].includes(i) && <span className="absolute bottom-1 size-1 rounded-full bg-accent" />}
            </span>
          ))}
        </div>
      </div>
      <div className="absolute bottom-[9%] right-[5%] w-[68%] rounded-xl border border-white bg-white px-3 py-3 shadow-lg sm:w-[62%]">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-[#f4eee5] text-[#9a754c]"><Bell className="size-4" /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold text-ink">Renewal coming up</div>
            <div className="mt-0.5 text-[9px] text-ink-3">A helpful reminder, at the right time</div>
          </div>
          <Clock3 className="size-4 text-ink-3" />
        </div>
      </div>
    </div>
  )
}

export function FeatureArtwork({ variant }: { variant: FeatureArtworkVariant }) {
  if (variant === 'ai') return <AiArtwork />
  if (variant === 'team') return <TeamArtwork />
  if (variant === 'price') return <PriceArtwork />
  return <RenewalsArtwork />
}
