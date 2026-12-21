import { ArrowUpRight, BellRing, Bot, TrendingDown, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

export interface Feature {
  icon: LucideIcon
  title: string
  description: string
}

export const features: Feature[] = [
  {
    icon: Bot,
    title: 'MCP Server for AI',
    description: 'Connect SubWatch to AI assistants and access your subscription data through MCP.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Share subscription visibility and manage recurring costs together with your team.',
  },
  {
    icon: TrendingDown,
    title: 'Advanced Price Tracking',
    description: 'Track plan prices over time, compare changes and spot ways to pay less.',
  },
  {
    icon: BellRing,
    title: 'Smart Renewal Alerts',
    description: 'Get reminders before renewals and price changes so you are never caught off guard.',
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

        <div className="mt-10 grid grid-cols-4 gap-3">
          {features.map((feature) => (
            <div key={feature.title} className="min-h-[180px] rounded-2xl border border-line bg-surface p-4 shadow-xs transition-all duration-500 ease-out hover:-translate-y-1 hover:border-line-strong hover:shadow-md sm:p-5">
              <span className="inline-flex size-7 items-center justify-center rounded-md border border-line bg-surface text-ink">
                <feature.icon className="size-3.5" strokeWidth={1.75} />
              </span>
              <h3 className="mt-3 text-xs font-semibold text-ink sm:text-sm">{feature.title}</h3>
              <p className="mt-1.5 text-[11px] leading-5 text-ink-2 sm:text-xs">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            to="/features"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-white"
          >
            Explore all upcoming features <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
