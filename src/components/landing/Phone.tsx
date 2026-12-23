import type { ReactNode } from 'react'
import { BatteryFull, Menu, Search, Signal, Wifi } from 'lucide-react'
import { formatMoney } from '../../lib/pro'
import { SubscriptionLogo } from '../dashboard/subscriptionLogos'
import { useText } from '../tools/kit'

/** One example account, the same figures in both phones. */
const PAYMENTS = [
  { name: 'iCloud+', amount: 2.99, days: 2 }, { name: 'Netflix', amount: 14.99, days: 4 }, { name: 'Claude Pro', amount: 21.6, days: 6 },
  { name: 'Spotify', amount: 12.14, days: 9 }, { name: 'Dropbox', amount: 11.99, days: 12 }, { name: 'YouTube Premium', amount: 12.99, days: 15 },
]
const soft = 'text-[#8b919d]'

/** The site as it opens on a phone. A picture: `label` describes it, or it is hidden when it only repeats one. */
function Phone({ title, label, children }: { title: string; label?: string; children: ReactNode }) {
  return (
    <div {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className="w-[306px] select-none rounded-[52px] bg-[linear-gradient(150deg,#a3adbd,#30353e_22%,#15181d_60%,#4a515d)] p-[1.5px] text-left">
      <div aria-hidden="true" className="h-[640px] overflow-hidden rounded-[50.5px] bg-[#030304] p-[7px] shadow-[inset_0_0_0_6px_#000000]">
        <div className="h-full overflow-hidden rounded-[44px] bg-[linear-gradient(#0b0d11,#050607_60%)] px-4 pt-3.5">
          <div className="flex items-center justify-between px-2.5 text-[13px] font-semibold"><span>9:41</span><span className="flex items-center gap-1"><Signal size={13} strokeWidth={2.6} /><Wifi size={13} strokeWidth={2.6} /><BatteryFull size={17} /></span></div>
          <div className="mt-4 flex items-center justify-between px-1"><Search size={17} /><span className="text-[14.5px] font-medium">{title}</span><Menu size={18} /></div>
          {children}
        </div>
      </div>
    </div>
  )
}

function Rows({ from, count }: { from: number; count: number }) {
  const { language, text } = useText()
  return (
    <ul className="m-0 mt-2 list-none p-0">
      {PAYMENTS.slice(from, from + count).map((item) => (
        <li key={item.name} className="mb-2 flex items-center gap-3 rounded-[16px] bg-[rgba(255,255,255,.04)] p-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,.05)]">
          <SubscriptionLogo name={item.name} className="!size-9 !rounded-full" />
          <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{item.name}</span><span className={`block text-[12px] ${soft}`}>{text(`in ${item.days} days`, `dans ${item.days} jours`)}</span></span>
          <span className="text-[14px]">{formatMoney(item.amount, 'EUR', language)}</span>
        </li>
      ))}
    </ul>
  )
}

export function OverviewPhone({ described = false }: { described?: boolean }) {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  return (
    <Phone title={text('Overview', 'Vue d’ensemble')} label={described ? text('Example on a phone: €98.15 this month for 8 subscriptions, and the next payments', 'Exemple sur téléphone : 98,15 € ce mois-ci pour 8 abonnements, et les prochains paiements') : undefined}>
      <div className="relative mt-5 h-[158px] overflow-hidden rounded-[22px] bg-[linear-gradient(145deg,#8693a8,#465064_32%,#1b2029_68%,#323a48)] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)]">
        <div className="absolute -right-10 -top-16 size-48 rounded-full bg-[radial-gradient(circle,rgba(226,236,255,.42),transparent_68%)]" />
        <div className="relative flex h-full flex-col justify-between">
          <img src="/banana_logo.png" alt="" width={36} height={22} className="h-[22px] w-auto self-start" />
          <p><span className="block text-[29px] font-medium leading-none tracking-[-.04em]">{euros(98.15)}</span><span className="mt-2 flex justify-between text-[12.5px] text-[#d5dbe6]"><span>{text('This month', 'Ce mois-ci')}</span><span>{text('8 subscriptions', '8 abonnements')}</span></span></p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 px-1">
        {[[text('Still to come', 'À venir'), 39.58], [text('Savings a year', 'Économies par an'), 602.64]].map(([name, value]) => <p key={name} className={`text-[12px] ${soft}`}>{name}<span className="mt-0.5 block text-[17px] font-medium tracking-[-.02em] text-[#ffffff]">{euros(value as number)}</span></p>)}
      </div>
      <p className={`mt-5 px-1 text-[12.5px] ${soft}`}>{text('Next payments', 'Prochains paiements')}</p>
      <Rows from={0} count={5} />
    </Phone>
  )
}

export function PaymentsPhone() {
  const { language, text } = useText()
  return (
    <Phone title={text('Subscriptions', 'Abonnements')} label={text('Example on a phone: €98.15 a month, and the list of subscriptions with their next payment', 'Exemple sur téléphone : 98,15 € par mois, et la liste des abonnements avec leur prochain paiement')}>
      <div className="mt-7 text-center">
        <p className="text-[44px] font-medium leading-none tracking-[-.05em]">{formatMoney(98.15, 'EUR', language)}</p>
        <p className={`mt-2.5 text-[13px] ${soft}`}>{text('per month for 8 subscriptions', 'par mois pour 8 abonnements')}</p>
        <p className="mt-4 inline-flex rounded-full bg-[rgba(255,255,255,.07)] p-1 text-[13px] font-medium"><span className="rounded-full bg-[#eef0f4] px-4 py-1.5 text-[#0a0b0d]">{text('Payments', 'Paiements')}</span><span className={`px-4 py-1.5 ${soft}`}>{text('Calendar', 'Calendrier')}</span></p>
      </div>
      <p className={`mt-7 px-1 text-[12.5px] ${soft}`}>{text('Next payments', 'Prochains paiements')}</p>
      <Rows from={1} count={5} />
    </Phone>
  )
}
