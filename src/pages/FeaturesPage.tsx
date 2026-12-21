import { ArrowDownRight, ArrowUpRight, Check, Clock3, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FeatureArtwork, type FeatureArtworkVariant } from '../components/landing/FeatureArtwork'
import { buttonStyles } from '../components/ui/buttonStyles'

type UpcomingFeature = {
  number: string
  eyebrow: string
  title: string
  description: string
  points: string[]
  variant: FeatureArtworkVariant
  reverse?: boolean
}

const upcomingFeatures: UpcomingFeature[] = [
  {
    number: '01',
    eyebrow: 'AI integration',
    title: 'MCP Server for AI',
    description:
      'Bring your subscription overview closer to the AI tools you use. Connect an assistant to explore recurring costs, understand your spending and get useful answers with your data in context.',
    points: [
      'Connect compatible AI assistants',
      'Ask questions about your subscriptions in plain language',
      'Keep access and sensitive actions under your control',
    ],
    variant: 'ai',
  },
  {
    number: '02',
    eyebrow: 'Work together',
    title: 'Team Collaboration',
    description:
      'Manage shared subscriptions with the people who rely on them. A clearer view of ownership, access and team-wide spending helps everyone stay on the same page.',
    points: [
      'Shared subscription overview',
      'Teammate roles and permissions',
      'A clearer picture of team-wide recurring costs',
    ],
    variant: 'team',
    reverse: true,
  },
  {
    number: '03',
    eyebrow: 'Smarter decisions',
    title: 'Advanced Price Tracking',
    description:
      'Look beyond what a subscription costs today. Follow price movements over time, compare available plans and spot opportunities to get more value for your money.',
    points: [
      'Subscription price history',
      'Plan and price comparisons',
      'Clearer savings opportunities',
    ],
    variant: 'price',
  },
  {
    number: '04',
    eyebrow: 'Stay one step ahead',
    title: 'Smart Renewal Alerts',
    description:
      'Get more useful reminders around the subscriptions that matter. Stay aware of upcoming renewals, meaningful price changes and the moments worth reviewing.',
    points: [
      'More contextual renewal reminders',
      'Important price-change notifications',
      'A single place to review what needs attention',
    ],
    variant: 'renewals',
    reverse: true,
  },
]

export function FeaturesPage() {
  return (
    <div className="bg-canvas">
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-16 sm:px-6 sm:pb-20 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-ink-2">
              <Sparkles className="size-3.5 text-accent" /> The Banana Sub roadmap
            </span>
            <h1 className="mt-6 text-balance text-4xl font-semibold tracking-[-.045em] text-ink sm:text-5xl sm:leading-[1.08]">
              More control is on the way.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-[15px] leading-7 text-ink-2 sm:text-base">
              Four upcoming features designed to make subscription management more connected, collaborative and intelligent.
            </p>
            <div className="mt-7 inline-flex items-center gap-2 text-xs font-medium text-ink-3">
              <Clock3 className="size-3.5" /> In development
            </div>
          </div>
        </div>
      </section>

      {upcomingFeatures.map((feature, index) => (
        <section
          key={feature.number}
          className={`border-b border-line ${index % 2 === 0 ? 'bg-canvas' : 'bg-surface'}`}
        >
          <div className="mx-auto grid max-w-6xl items-center gap-9 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-2 md:gap-14 lg:gap-20">
            <div className={feature.reverse ? 'md:order-2' : 'md:order-1'}>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold tabular-nums tracking-[.12em] text-ink-3">{feature.number}</span>
                <span className="h-px w-8 bg-line-strong" />
                <span className="text-[10px] font-semibold uppercase tracking-[.15em] text-accent">{feature.eyebrow}</span>
              </div>
              <h2 className="mt-5 text-balance text-3xl font-semibold tracking-[-.04em] text-ink sm:text-[38px] sm:leading-[1.12]">
                {feature.title}
              </h2>
              <p className="mt-5 max-w-lg text-[14px] leading-7 text-ink-2 sm:text-[15px]">
                {feature.description}
              </p>
              <ul className="mt-6 space-y-3">
                {feature.points.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[13px] leading-6 text-ink-2">
                    <span className="mt-1 grid size-4 flex-none place-items-center rounded-full bg-accent-soft text-accent">
                      <Check className="size-2.5" strokeWidth={2.5} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-ink-3">
                <span className="size-1.5 rounded-full bg-[#b58a54]" /> Coming soon
              </div>
            </div>
            <div className={feature.reverse ? 'md:order-1' : 'md:order-2'}>
              <FeatureArtwork variant={feature.variant} />
            </div>
          </div>
        </section>
      ))}

      <section className="bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-accent">Stay in the loop</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">A clearer way to manage what you pay for.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-2">Start organising your subscriptions with Banana Sub today.</p>
          </div>
          <Link to="/signup" className={buttonStyles('primary', 'lg')}>
            Get started <ArrowUpRight className="ml-1 size-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}
