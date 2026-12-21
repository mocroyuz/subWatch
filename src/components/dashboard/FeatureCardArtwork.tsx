import { ArrowDown, ArrowRight, Bell, Check, Users, Zap } from 'lucide-react'

interface FeatureCardArtworkProps {
  index: number
}

export function FeatureCardArtwork({ index }: FeatureCardArtworkProps) {
  if (index === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center px-5 pb-2 pt-5">
        <div className="relative w-full max-w-[390px] -rotate-[2deg] rounded-[18px] border border-white/10 bg-[#191919]/95 p-4 shadow-[0_22px_60px_-28px_rgba(0,0,0,.9)] transition-transform duration-700 group-hover:rotate-0">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[9px] font-semibold tracking-[.18em] text-white/45">MCP SERVER</p>
              <p className="mt-1 text-[13px] font-semibold text-white">AI connections</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[.05] px-2.5 py-1 text-[9px] font-medium text-white/65">AVAILABLE</span>
          </div>
          <div className="space-y-2">
            {[
              { name: 'List subscriptions', detail: 'Read account data' },
              { name: 'Upcoming renewals', detail: 'Check payment dates' },
              { name: 'Monthly spending', detail: 'Summarise recurring costs' },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-[10px] border border-white/[.07] bg-white/[.035] px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-semibold text-white/90">{item.name}</span>
                  <span className="mt-0.5 block text-[9px] text-white/40">{item.detail}</span>
                </span>
                <Check className="ml-3 size-3.5 shrink-0 text-white/65" />
              </div>
            ))}
          </div>
        </div>
        <span className="absolute right-5 top-6 grid size-9 place-items-center rounded-full border border-white/10 bg-[#d8d8d8] text-[#111111] shadow-[0_8px_24px_rgba(0,0,0,.3)] transition-transform duration-500 group-hover:translate-y-1">
          <Zap size={16} strokeWidth={2} />
        </span>
      </div>
    )
  }

  if (index === 1) {
    return (
      <div className="absolute inset-x-6 top-7 mx-auto max-w-[410px] rounded-[18px] border border-white/[.09] bg-[#191919]/95 p-4 shadow-[0_24px_65px_-30px_rgba(0,0,0,.9)] transition-transform duration-700 group-hover:-translate-y-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-semibold tracking-[.18em] text-white/40">TEAM SPACE</p>
            <p className="mt-1 text-[12px] font-semibold text-white">Shared subscriptions</p>
          </div>
          <Users size={16} className="text-white/65" />
        </div>
        <div className="mt-4 flex items-center gap-2.5">
          {['A', 'M', 'J'].map((initial, i) => (
            <span key={initial} className={`grid size-8 place-items-center rounded-full border-2 border-[#191919] text-[10px] font-semibold text-[#111] ${i === 0 ? 'bg-white' : i === 1 ? 'bg-[#c7c7c7]' : 'bg-[#929292]'}`}>
              {initial}
            </span>
          ))}
          <span className="ml-1 text-[10px] text-white/55">3 members</span>
        </div>
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between rounded-[10px] border border-white/[.07] bg-white/[.035] px-3 py-2.5">
            <span className="text-[10px] font-medium text-white/80">Shared library</span>
            <span className="text-[9px] text-white/45">12 services</span>
          </div>
          <div className="flex items-center justify-between rounded-[10px] border border-white/[.07] bg-white/[.035] px-3 py-2.5">
            <span className="text-[10px] font-medium text-white/80">Team access</span>
            <span className="text-[9px] text-white/45">Managed roles</span>
          </div>
        </div>
      </div>
    )
  }

  if (index === 2) {
    return (
      <div className="absolute inset-x-6 top-7 mx-auto max-w-[410px] rounded-[18px] border border-white/[.09] bg-[#191919]/95 p-4 shadow-[0_24px_65px_-30px_rgba(0,0,0,.9)] transition-transform duration-700 group-hover:-translate-y-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-semibold tracking-[.18em] text-white/40">PRICE HISTORY</p>
            <p className="mt-1 text-[12px] font-semibold text-white">Track plan changes</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/[.08] px-2.5 py-1 text-[10px] font-semibold text-white/75">
            <ArrowDown size={12} /> Price updates
          </span>
        </div>
        <div className="relative mt-4 h-[96px] overflow-hidden">
          <div className="absolute inset-0 flex flex-col justify-between">
            {[0, 1, 2, 3].map((line) => <span key={line} className="border-t border-dashed border-white/[.09]" />)}
          </div>
          <svg viewBox="0 0 360 96" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="subwatch-price-area-mono" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity=".2" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 20 C34 17 48 29 78 32 S125 24 155 40 S202 47 235 55 S292 48 360 75 L360 96 L0 96 Z" fill="url(#subwatch-price-area-mono)" />
            <path d="M0 20 C34 17 48 29 78 32 S125 24 155 40 S202 47 235 55 S292 48 360 75" fill="none" stroke="#e5e5e5" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="360" cy="75" r="4" fill="#ffffff" stroke="#191919" strokeWidth="2" />
          </svg>
        </div>
        <div className="mt-2 flex justify-between text-[9px] text-white/35">
          <span>JAN</span><span>FEB</span><span>MAR</span><span>APR</span><span>MAY</span><span>JUN</span>
        </div>
      </div>
    )
  }

  return (
    <div className="absolute inset-x-6 top-7 mx-auto max-w-[410px] rounded-[18px] border border-white/[.09] bg-[#191919]/95 p-4 shadow-[0_24px_65px_-30px_rgba(0,0,0,.9)] transition-transform duration-700 group-hover:-translate-y-1">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[9px] font-semibold tracking-[.18em] text-white/40">RENEWAL ALERTS</p>
          <p className="mt-1 text-[12px] font-semibold text-white">Upcoming payments</p>
        </div>
        <Bell size={15} className="text-white/70" />
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[8px] text-white/35">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => <span key={day + i}>{day}</span>)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1.5 text-center text-[9px]">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className={`grid h-6 place-items-center rounded-md ${i === 4 || i === 10 ? 'bg-white text-[#111111] font-semibold' : 'bg-white/[.045] text-white/65'}`}>
            {i + 8}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-[10px] border border-white/[.09] bg-white/[.05] px-3 py-2.5">
        <span className="text-[10px] font-medium text-white/80">Renewal reminder</span>
        <span className="inline-flex items-center gap-1 text-[9px] text-white/50"><Check size={10} /> Scheduled</span>
      </div>
      <ArrowRight className="absolute bottom-5 right-5 hidden size-3 text-white/40" />
    </div>
  )
}
