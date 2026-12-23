import { Link } from 'react-router-dom'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { Empty, Headline, Row, Rows, Section, ToolPage, inkButton, showDate, useText } from '../../components/tools/kit'
import { checkCancellation, monthlyAmount, savedSince, type Payment } from '../../lib/insights'
import { formatMoney, sumByCurrency, today } from '../../lib/pro'
import { listImportedTransactions } from '../../services/financeService'
import { listChecks, type CancellationCheck } from '../../services/proService'
import { useData } from './shared'

async function load() {
  const [checks, payments] = await Promise.all([listChecks(), listImportedTransactions()])
  return { checks, payments: payments as Payment[] }
}

export function SavingsReportPage() {
  const { language, text } = useText()
  const { data, error, loading } = useData(load, { checks: [] as CancellationCheck[], payments: [] as Payment[] })
  const verified = data.checks.filter((c) => checkCancellation(c, data.payments).status === 'verified')
  const saved = verified.map((c) => ({ currency: c.currency, amount: savedSince(c, today()) }))
  const monthly = verified.map((c) => ({ currency: c.currency, amount: monthlyAmount(c.amount, c.billing_cycle) }))
  const waiting = data.checks.length - verified.length

  return (
    <ToolPage title={text('Savings report', 'Rapport d’économies')} loading={loading} error={error}
      description={text('What you really saved. Only cancellations confirmed by your bank statements count.', 'Ce que vous avez vraiment économisé. Seules les résiliations confirmées par vos relevés bancaires comptent.')}>
      {verified.length === 0 && !error && (
        <div className="mt-9"><Empty title={text('Nothing confirmed yet', 'Rien de confirmé pour le moment')} action={<Link to="/app/cancellation-check" className={inkButton}>{waiting ? text('See my checks', 'Voir mes vérifications') : text('Record a cancellation', 'Enregistrer une résiliation')}</Link>}>
          {waiting ? text('Your cancellations are waiting for a more recent bank statement.', 'Vos résiliations attendent un relevé bancaire plus récent.') : text('Record a cancellation, then import your next statement: the savings appear here.', 'Enregistrez une résiliation, puis importez votre relevé suivant : les économies apparaîtront ici.')}
        </Empty></div>
      )}
      {verified.length > 0 && <>
        <Headline label={text('Saved so far', 'Économisé à ce jour')} value={sumByCurrency(saved, language)} others={[{ label: text('Less every month', 'En moins chaque mois'), value: sumByCurrency(monthly, language) }]} />
        <Section title={text('Confirmed cancellations', 'Résiliations confirmées')}>
          <Rows>{verified.map((c) => <Row key={c.id} leading={<SubscriptionLogo name={c.service_name} className="!h-12 !w-12 !rounded-[14px]" />} title={c.service_name} meta={text(`Since ${showDate(c.requested_on, language)}`, `Depuis le ${showDate(c.requested_on, language)}`)} value={formatMoney(savedSince(c, today()), c.currency, language)} valueMeta={`${formatMoney(monthlyAmount(c.amount, c.billing_cycle), c.currency, language)} ${text('per month', 'par mois')}`} />)}</Rows>
        </Section>
      </>}
    </ToolPage>
  )
}
