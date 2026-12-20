import { Asterisk } from './AuthIcons'

type AuthMode = 'login' | 'signup'

const steps: Record<AuthMode, { title: string; subtitle: string; items: string[] }> = {
  signup: {
    title: 'Get Started with SubWatch',
    subtitle: 'A few simple steps to take control of your subscriptions.',
    items: ['Sign up your account', 'Set up your workspace', 'Start tracking subscriptions'],
  },
  login: {
    title: 'Welcome Back to SubWatch',
    subtitle: 'Your subscriptions and savings, all in one place.',
    items: ['Log in to your account', 'Review your subscriptions', 'Find new ways to save'],
  },
}

export function AuthHeroPanel({ mode }: { mode: AuthMode }) {
  const content = steps[mode]

  return (
    <aside className="relative flex min-h-[250px] flex-col justify-end overflow-hidden rounded-[16px] px-5 py-7 text-white sm:px-7 sm:py-8 md:min-h-[calc(100vh-1.5rem)] md:rounded-[18px] md:px-8 lg:px-10">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(95% 58% at 50% -4%, rgba(255,220,255,.92) 0%, rgba(224,143,255,.82) 24%, rgba(151,47,218,.88) 48%, rgba(74,25,116,.76) 68%, rgba(12,9,18,.98) 100%), linear-gradient(180deg, #dca4f4 0%, #7d27b5 42%, #08070b 100%)',
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent via-[#160c23]/10 to-black/85" />

      <div className="relative z-10 mx-auto w-full max-w-[340px] text-center">
        <div className="mb-5 flex items-center justify-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-full border-2 border-white">
            <span className="size-1.5 rounded-full bg-white" />
          </span>
          <span className="text-[13px] font-medium tracking-tight">SubWatch</span>
        </div>

        <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.035em] sm:text-[24px]">
          {content.title}
        </h2>
        <p className="mx-auto mt-2 max-w-[280px] text-[12px] leading-5 text-white/75">
          {content.subtitle}
        </p>

        <ol className="mx-auto mt-6 flex max-w-[300px] flex-col gap-2 text-left">
          {content.items.map((item, index) => (
            <li
              key={item}
              className={`flex min-h-[44px] items-center gap-3 rounded-[8px] px-3.5 py-2 text-[12px] font-medium transition-colors ${
                index === 0
                  ? 'bg-white text-[#17131d] shadow-[0_6px_18px_rgba(0,0,0,.12)]'
                  : 'bg-white/[0.13] text-white/80 ring-1 ring-inset ring-white/[0.06]'
              }`}
            >
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                  index === 0 ? 'bg-[#17131d] text-white' : 'bg-white/15 text-white/80'
                }`}
              >
                {index + 1}
              </span>
              {item}
            </li>
          ))}
        </ol>
      </div>

      <div className="relative z-10 mt-6 flex items-center justify-center gap-1.5 text-white/75 md:hidden">
        <Asterisk className="size-3.5" />
        <span className="text-[11px]">Track smarter. Save more.</span>
      </div>
    </aside>
  )
}
