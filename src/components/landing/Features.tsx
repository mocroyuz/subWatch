import { Bell, Bot, Eye, PiggyBank, Repeat, TrendingUp, type LucideIcon } from 'lucide-react'

export interface Feature {
  icon: LucideIcon
  title: string
  description: string
}

export const features: Feature[] = [
  {
    icon: Repeat,
    title: 'Subscription Tracking',
    description: 'Manage all your recurring subscriptions in one place.',
  },
  {
    icon: TrendingUp,
    title: 'Price Monitoring',
    description: 'Detect price increases and track pricing changes.',
  },
  {
    icon: Eye,
    title: 'Better Alternatives',
    description: 'Discover cheaper alternatives to your current services.',
  },
  {
    icon: PiggyBank,
    title: 'Smart Savings',
    description: 'Identify opportunities to reduce your monthly expenses.',
  },
  {
    icon: Bell,
    title: 'Renewal Alerts',
    description: 'Never miss an upcoming subscription renewal.',
  },
  {
    icon: Bot,
    title: 'AI Assistant',
    description: 'Get recommendations and assistance with subscription cancellations.',
  },
]

export function Features() {
  return (
    <section id="features" className="border-b border-line bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Everything you need to stay on top of your subscriptions</h2>
          <p className="mt-3 text-[15px] leading-7 text-ink-2">
            One place to see what you pay, what changed and where you can spend less.
          </p>
        </div>

        <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line shadow-xs sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="bg-canvas p-6">
              <span className="inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface text-ink">
                <feature.icon className="size-4" strokeWidth={1.75} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-ink">{feature.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-6 text-ink-2">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
