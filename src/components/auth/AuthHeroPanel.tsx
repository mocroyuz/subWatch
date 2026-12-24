type AuthMode = 'login' | 'signup'

const copy: Record<AuthMode, { lead: string; title: string }> = {
  signup: { lead: 'You can easily', title: 'Keep every subscription, date and price in one place.' },
  login: { lead: 'Welcome back', title: 'See what you pay, and what is coming next.' },
}

/** Soft colour fields, blurred into one another by their gradients. */
export const BANANA_GLOW = [
  'radial-gradient(46% 40% at 58% 88%, #f7cf1e 0%, rgba(247,207,30,.92) 34%, rgba(247,207,30,0) 100%)',
  'radial-gradient(34% 34% at 66% 62%, rgba(250,217,82,.85) 0%, rgba(250,217,82,0) 100%)',
  'radial-gradient(42% 46% at 100% 58%, #f9b93a 0%, rgba(249,185,58,0) 100%)',
  'radial-gradient(40% 34% at 100% 100%, #fdf3c9 0%, rgba(253,243,201,0) 100%)',
  'radial-gradient(70% 44% at 58% 24%, #fbe9a6 0%, rgba(251,233,166,0) 100%)',
  'linear-gradient(200deg, #f7f3e6 0%, #f8edc8 34%, #f1e3b0 68%, #f8d965 100%)',
].join(', ')

export function AuthHeroPanel({ mode }: { mode: AuthMode }) {
  const { lead, title } = copy[mode]

  return (
    <aside
      className="relative flex min-h-[188px] flex-col justify-between gap-6 overflow-hidden rounded-[14px] p-6 text-[#14100e] sm:p-8 md:min-h-[calc(100dvh-1.5rem)] lg:p-10"
      style={{ background: BANANA_GLOW }}
    >
      <p className="text-[19px] font-semibold tracking-[-0.03em]">Banana Sub</p>

      <div>
        <p className="text-[15px] text-[#14100e]/80 lg:text-[17px]">{lead}</p>
        <p className="mt-2 max-w-[15em] md:mt-3 text-balance text-[25px] font-medium leading-[1.12] tracking-[-0.035em] sm:text-[34px] lg:mt-4 lg:text-[42px]">{title}</p>
      </div>
    </aside>
  )
}
