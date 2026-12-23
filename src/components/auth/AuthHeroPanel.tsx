type AuthMode = 'login' | 'signup'

const copy: Record<AuthMode, { lead: string; title: string }> = {
  signup: { lead: 'You can easily', title: 'Keep every subscription, date and price in one place.' },
  login: { lead: 'Welcome back', title: 'See what you pay, and what is coming next.' },
}

/** Soft colour fields, blurred into one another by their gradients. */
const GLOW = [
  'radial-gradient(46% 40% at 58% 88%, #ee7a48 0%, rgba(238,122,72,.92) 34%, rgba(238,122,72,0) 100%)',
  'radial-gradient(34% 34% at 66% 62%, rgba(240,146,92,.85) 0%, rgba(240,146,92,0) 100%)',
  'radial-gradient(42% 46% at 100% 58%, #f3cb85 0%, rgba(243,203,133,0) 100%)',
  'radial-gradient(40% 34% at 100% 100%, #f6e8c8 0%, rgba(246,232,200,0) 100%)',
  'radial-gradient(70% 44% at 58% 24%, #efbdb0 0%, rgba(239,189,176,0) 100%)',
  'linear-gradient(200deg, #efe6e4 0%, #ecd5cd 34%, #ddc9b9 68%, #e9a582 100%)',
].join(', ')

export function AuthHeroPanel({ mode }: { mode: AuthMode }) {
  const { lead, title } = copy[mode]

  return (
    <aside
      className="relative flex min-h-[270px] flex-col justify-between gap-10 overflow-hidden rounded-[14px] p-6 text-[#14100e] sm:p-8 md:min-h-[calc(100vh-1.5rem)] lg:p-10"
      style={{ background: GLOW }}
    >
      <div className="flex items-center gap-2">
        <img src="/banana_logo.png" alt="" aria-hidden="true" draggable={false} className="h-8 w-14 object-cover object-center" />
        <span className="text-[17px] font-semibold tracking-[-0.03em]">SubWatch</span>
      </div>

      <div>
        <p className="text-[15px] text-[#14100e]/80 lg:text-[17px]">{lead}</p>
        <p className="mt-3 max-w-[15em] text-balance text-[28px] font-medium leading-[1.12] tracking-[-0.035em] sm:text-[34px] lg:mt-4 lg:text-[42px]">{title}</p>
      </div>
    </aside>
  )
}
