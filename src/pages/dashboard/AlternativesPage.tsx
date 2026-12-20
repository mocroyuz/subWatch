import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { ServiceLogo } from '../../components/ui/ServiceLogo'
import { alternatives } from '../../data/mock'
import { formatCurrency } from '../../lib/format'

export function AlternativesPage() {
  return (
    <>
      <PageHeader
        title="Alternatives"
        description="Comparable services that cost less than the ones you use today."
      />
      <div className="space-y-6">
        {alternatives.map((item) => (
          <Panel key={item.id} flush>
            <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <ServiceLogo name={item.service} color={item.brandColor} />
              <div>
                <h2 className="text-sm font-semibold text-ink">{item.service}</h2>
                <p className="text-xs text-ink-3">Currently {formatCurrency(item.currentPrice)} per month</p>
              </div>
            </div>
            <ul className="divide-y divide-line">
              {item.options.map((option) => (
                <li key={option.name} className="flex items-start justify-between gap-4 px-4 py-3 sm:px-5">
                  <div>
                    <p className="text-sm font-medium text-ink">{option.name}</p>
                    <p className="text-[13px] text-ink-2">{option.note}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-medium tabular-nums text-ink">{formatCurrency(option.price)}</p>
                    <p className="text-xs font-medium tabular-nums text-accent">
                      Save {formatCurrency(item.currentPrice - option.price)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  )
}
