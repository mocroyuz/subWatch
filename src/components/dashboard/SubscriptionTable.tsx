import { formatCurrency, formatDate, frequencyLabel } from '../../lib/format'
import type { Subscription } from '../../types'
import { ServiceLogo } from '../ui/ServiceLogo'
import { StatusBadge } from '../ui/StatusBadge'

interface SubscriptionTableProps {
  subscriptions: Subscription[]
}

const th = 'px-4 py-2.5 text-left text-xs font-medium text-ink-3 sm:px-5'
const td = 'px-4 py-3 sm:px-5'

export function SubscriptionTable({ subscriptions }: SubscriptionTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-sm">
        <thead className="border-b border-line bg-surface">
          <tr>
            <th scope="col" className={th}>
              Service
            </th>
            <th scope="col" className={`${th} hidden md:table-cell`}>
              Category
            </th>
            <th scope="col" className={`${th} text-right`}>
              Price
            </th>
            <th scope="col" className={`${th} hidden sm:table-cell`}>
              Billing
            </th>
            <th scope="col" className={th}>
              Next renewal
            </th>
            <th scope="col" className={th}>
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {subscriptions.map((sub) => (
            <tr key={sub.id}>
              <td className={td}>
                <div className="flex items-center gap-3">
                  <ServiceLogo name={sub.name} color={sub.brandColor} />
                  <span className="font-medium text-ink">{sub.name}</span>
                </div>
              </td>
              <td className={`${td} hidden text-ink-2 md:table-cell`}>{sub.category}</td>
              <td className={`${td} text-right font-medium tabular-nums text-ink`}>{formatCurrency(sub.price)}</td>
              <td className={`${td} hidden text-ink-2 sm:table-cell`}>{frequencyLabel[sub.frequency]}</td>
              <td className={`${td} whitespace-nowrap text-ink-2`}>{formatDate(sub.nextRenewal)}</td>
              <td className={`${td} whitespace-nowrap`}>
                <StatusBadge status={sub.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
