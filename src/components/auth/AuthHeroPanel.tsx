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
            'radial-gradient(ellipse 135% 86% at 50% -16%, rgba(177,197,179,.96) 0%, rgba(108,139,112,.95) 23%, rgba(49,83,54,.96) 43%, #132615 62%, rgba(19,38,21,.55) 78%, transparent 91%), linear-gradient(180deg, #8ca590 0%, #132615 52%, #050705 100%)',
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent via-[#071b10]/10 to-black/85" />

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
                  ? 'bg-white text-[#102016] shadow-[0_6px_18px_rgba(0,0,0,.12)]'
                  : 'bg-white/[0.13] text-white/80 ring-1 ring-inset ring-white/[0.06]'
              }`}
            >
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                  index === 0 ? 'bg-[#132615] text-white' : 'bg-white/15 text-white/80'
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
