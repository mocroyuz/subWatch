const steps = [
  {
    title: 'Add your subscriptions',
    description: 'Enter the services you pay for, with their price and renewal date.',
  },
  {
    title: 'Let Banana Sub monitor prices',
    description: 'We keep an eye on your plans and flag any increase as soon as it happens.',
  },
  {
    title: 'Discover opportunities to save money',
    description: 'Review cheaper plans and alternatives, then decide what is worth changing.',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-b border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="max-w-xl text-2xl font-semibold tracking-tight text-ink">How it works</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t border-ink pt-4">
              <span className="text-xs font-medium tabular-nums text-ink-3">0{index + 1}</span>
              <h3 className="mt-2 text-[15px] font-semibold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-6 text-ink-2">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
