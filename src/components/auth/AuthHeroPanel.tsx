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
    <aside className="relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-[20px] px-6 py-9 text-white sm:px-10 sm:py-12 md:min-h-[calc(100vh-2rem)] md:rounded-[22px] md:px-12 lg:px-16">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(95% 58% at 50% -4%, rgba(255,220,255,.92) 0%, rgba(224,143,255,.82) 24%, rgba(151,47,218,.88) 48%, rgba(74,25,116,.76) 68%, rgba(12,9,18,.98) 100%), linear-gradient(180deg, #dca4f4 0%, #7d27b5 42%, #08070b 100%)',
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent via-[#160c23]/10 to-black/85" />

      <div className="relative z-10 mx-auto w-full max-w-[430px] text-center">
        <div className="mb-7 flex items-center justify-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-full border-[3px] border-white">
            <span className="size-2 rounded-full bg-white" />
          </span>
          <span className="text-[16px] font-medium tracking-tight">SubWatch</span>
        </div>

        <h2 className="text-[27px] font-semibold leading-tight tracking-[-0.035em] sm:text-[32px]">
          {content.title}
        </h2>
        <p className="mx-auto mt-3 max-w-[340px] text-[14px] leading-6 text-white/75 sm:text-[15px]">
          {content.subtitle}
        </p>

        <ol className="mx-auto mt-8 flex max-w-[370px] flex-col gap-3 text-left">
          {content.items.map((item, index) => (
            <li
              key={item}
              className={`flex min-h-[58px] items-center gap-4 rounded-[10px] px-5 py-3 text-[14px] font-medium transition-colors ${
                index === 0
                  ? 'bg-white text-[#17131d] shadow-[0_8px_24px_rgba(0,0,0,.12)]'
                  : 'bg-white/[0.13] text-white/80 ring-1 ring-inset ring-white/[0.06]'
              }`}
            >
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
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

      <div className="relative z-10 mt-8 flex items-center justify-center gap-2 text-white/75 md:hidden">
        <Asterisk className="size-4" />
        <span className="text-xs">Track smarter. Save more.</span>
      </div>
    </aside>
  )
}
