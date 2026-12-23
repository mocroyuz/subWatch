import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { plans } from '../../data/mock'
import { formatCurrency } from '../../lib/format'
import { buttonStyles } from '../ui/buttonStyles'

export function Pricing() {
  return (
    <section id="pricing" className="border-b border-line bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Pricing</h2>
          <p className="mt-3 text-[15px] leading-7 text-ink-2">Choose Pro or Premium, or build a Custom plan from €6.99 a month once you have signed up.</p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {plans.filter((plan) => plan.price > 0).map((plan) => (
            <div
              key={plan.id}
              className={`flex flex-col rounded-lg border bg-canvas p-6 ${
                plan.highlighted ? 'border-ink shadow-sm' : 'border-line shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">{plan.name}</h3>
                {plan.highlighted && (
                  <span className="rounded-sm bg-ink px-1.5 py-0.5 text-[11px] font-medium text-white">Popular</span>
                )}
              </div>
              <p className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tracking-tight tabular-nums text-ink">
                  {formatCurrency(plan.price).replace(/\.00$/, '')}
                </span>
                <span className="text-[13px] text-ink-3">/month</span>
              </p>
              <p className="mt-2 text-[13.5px] text-ink-2">{plan.description}</p>

              <Link
                to="/signup"
                className={`${buttonStyles(plan.highlighted ? 'primary' : 'secondary', 'md')} mt-6 w-full`}
              >
                Choose {plan.name}
              </Link>

              <ul className="mt-6 space-y-2.5 border-t border-line pt-6">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-[13.5px] text-ink-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2} />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <p className="mx-auto mt-6 max-w-6xl px-4 text-center text-[12px] text-ink-3">
        <Link className="underline" to="/sales-terms">Terms of Sale</Link> · <Link className="underline" to="/cancel-subscription">Cancel your contract</Link> · <Link className="underline" to="/withdraw">Withdraw from contract</Link>
      </p>
    </section>
  )
}
