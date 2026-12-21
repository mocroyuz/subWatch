import { Link } from 'react-router-dom'
import { buttonStyles } from '../ui/buttonStyles'
import { DashboardPreview } from './DashboardPreview'

export function Hero() {
  return (
    <section id="product" className="border-b border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-balance text-4xl font-semibold tracking-tight text-ink sm:text-[44px] sm:leading-[1.1]">
            Take control of your subscriptions.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-ink-2">
            Track recurring payments, detect price increases and discover better deals. Keep more of your money without
            the hassle.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link to="/signup" className={buttonStyles('primary', 'lg')}>
              Get started
            </Link>
            <Link to="/features" className={buttonStyles('secondary', 'lg')}>
              Explore features
            </Link>
          </div>
        </div>

        <div className="mt-14 sm:mt-16">
          <DashboardPreview />
        </div>
      </div>
    </section>
  )
}
