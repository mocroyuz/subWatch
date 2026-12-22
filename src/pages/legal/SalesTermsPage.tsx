import { legal } from '../../data/legal'
import { plans } from '../../data/mock'
import { PAYMENTS_ENABLED } from '../../lib/pro'
import { ContactEmail, LegalDocument, LegalLink, LegalList, type LegalSectionDef } from './LegalDocument'

const sections: LegalSectionDef[] = [
  { id: 'scope', title: 'Scope', body: (
    <p>These Terms of Sale apply to paid plans of {legal.productName} bought by consumers. The <LegalLink to="/terms">Terms of Service</LegalLink> also apply.{!PAYMENTS_ENABLED && ' Paid plans are not on sale yet: no payment can be made today.'}</p>
  ) },
  { id: 'price', title: 'Plans and prices', body: (
    <>
      {!PAYMENTS_ENABLED && <p>These are planned prices for information only. Paid plans are not currently available for purchase.</p>}
      <LegalList>{plans.filter((p) => p.price > 0).map((p) => <li key={p.id}><strong>{p.name}</strong>: €{p.price.toFixed(2)} per month.</li>)}</LegalList>
      {PAYMENTS_ENABLED && <p>The total price including any applicable tax is shown before you confirm an order.</p>}
    </>
  ) },
  { id: 'order', title: 'Order and payment', body: (
    {PAYMENTS_ENABLED
      ? <p>You choose a plan, review the summary and confirm with a button that clearly states that the order creates an obligation to pay. Payment is processed by {legal.paymentProvider}. You receive a confirmation by email with these terms.</p>
      : <p>Online ordering and payment are disabled. The checkout, payment confirmation and order confirmation email must be tested and activated before paid plans are offered.</p>}
  ) },
  { id: 'renewal', title: 'Duration and renewal', body: (
    <p>Plans are monthly, without a minimum commitment, and renew automatically until cancelled. A price change is announced at least 30 days in advance.</p>
  ) },
  { id: 'cancel', title: 'Cancellation', body: (
    {PAYMENTS_ENABLED
      ? <p>You can cancel at any time with the <LegalLink to="/cancel-subscription">online cancellation form</LegalLink>. Access continues until the end of the period already paid.</p>
      : <p>The cancellation form is present for testing, but paid contracts are not active and requests are not yet connected to a staffed support workflow. This process must be completed before the first paid order.</p>}
  ) },
  { id: 'withdrawal', title: 'Right of withdrawal', body: (
    {PAYMENTS_ENABLED
      ? <p>You have 14 days from the order to withdraw without giving a reason, using the <LegalLink to="/withdraw">online withdrawal form</LegalLink>. If you expressly asked for the service to start during this period, you pay only for the days used. Any refund is made within 14 days.</p>
      : <p>The withdrawal form is present for testing, but no paid order can currently be placed. The complete withdrawal and refund process must be tested and activated before sales begin.</p>}
  ) },
  { id: 'claims', title: 'Complaints and mediation', body: (
    <p>Contact <ContactEmail subject="Complaint" />. {legal.consumerMediator.name
      ? <>If the matter is not resolved, you may refer it free of charge to {legal.consumerMediator.name} ({legal.consumerMediator.url}).</>
      : 'A consumer mediator will be designated before paid plans go on sale.'} You also keep the legal guarantee of conformity for digital services.</p>
  ) },
]

export function SalesTermsPage() {
  return <LegalDocument title="Terms of Sale" intro="Price, renewal, cancellation and withdrawal for paid plans." sections={sections} />
}
