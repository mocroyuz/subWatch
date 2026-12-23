import { legal } from '../../data/legal'
import { PAYMENTS_ENABLED } from '../../lib/pro'
import {
  ContactEmail,
  LegalDocument,
  LegalLink,
  LegalList,
  legalLinkClass,
  type LegalSectionDef,
} from './LegalDocument'

const { editor, productName } = legal

const editorLine = editor.name ? [editor.name, editor.status, editor.country].filter(Boolean).join(', ') : ''

const notice: [string, string | null][] = [
  ['Publisher', editorLine || 'Legal identity to be completed before public launch'],
  ['Address', editor.address || null],
  ['Registration', editor.registration || null],
  ['Director of publication', editor.publicationDirector || editor.name],
  ['Host', [legal.hosting.name, legal.hosting.address].filter(Boolean).join(', ') || null],
]

const sections: LegalSectionDef[] = [
  {
    id: 'agreement',
    title: 'About these Terms',
    body: (
      <>
        <p>
          These Terms of Service govern your use of {productName}, a web application that helps you keep track of your
          subscriptions, follow price changes and prepare for renewals. By creating an account or using {productName},
          you agree to them. If you do not agree, please do not use the service.
        </p>
        <p>
          Our <LegalLink to="/privacy">Privacy Policy</LegalLink> explains how we handle personal data and forms part of
          your relationship with us.
        </p>
      </>
    ),
  },
  {
    id: 'service',
    title: 'The service',
    body: (
      <>
        <p>
          {productName} lets you record the subscriptions you pay for, see totals and renewal dates, receive alerts and
          compare options. You add your subscriptions yourself: {productName} does not connect to your bank, does not
          make payments for you and cannot cancel a subscription on your behalf.
        </p>
        <p>
          What {productName} shows, including amounts, renewal dates, price changes, alternatives and savings estimates,
          comes from what you enter and from general information. It can be incomplete or out of date, and it is not
          financial, legal or tax advice. Check the details with the provider before you act, in particular before
          cancelling or switching.
        </p>
      </>
    ),
  },
  {
    id: 'account',
    title: 'Your account',
    body: (
      <>
        <LegalList>
          <li>
            You must be at least 16 years old and able to enter into a binding contract where you live, or have the
            permission of a parent or guardian.
          </li>
          <li>Give accurate information and keep it up to date.</li>
          <li>
            Keep your password confidential. You are responsible for what happens under your account, so tell us quickly
            if you think someone else has access.
          </li>
          <li>One account is for one person. Do not share your sign-in details.</li>
        </LegalList>
      </>
    ),
  },
  {
    id: 'plans',
    title: 'Plans, billing and cancellation',
    body: (
      <>
        <p>
          Using {productName} requires a paid plan: Pro, Premium or Custom. The features and monthly price in euros of each
          plan are shown in the Pricing section of our website. Features announced on our roadmap are not part of a plan
          until they are released.
        </p>
        {PAYMENTS_ENABLED ? (
          <p>
            <strong className="font-medium text-ink">Billing.</strong> Paid plans are billed monthly in advance through{' '}
            {legal.paymentProvider} and renew automatically until you cancel. Applicable taxes are shown before you pay.
          </p>
        ) : (
          <p>
            <strong className="font-medium text-ink">Paid plans are not currently available for purchase.</strong>{' '}
            Complete sales terms, payment details and the cancellation process will be published before paid plans are enabled.
          </p>
        )}
        <p>
          <strong className="font-medium text-ink">Cancelling.</strong> You can cancel a paid plan at any time with the{' '}
          <LegalLink to="/cancel-subscription">online cancellation form</LegalLink>. Access continues until the end of the period already paid.
          Prices and payment are described in the <LegalLink to="/sales-terms">Terms of Sale</LegalLink>.
        </p>
        <p>
          <strong className="font-medium text-ink">Price changes.</strong> We may change our prices. We will tell you at
          least 30 days before a change applies to you, and you can cancel before it takes effect.
        </p>
        <p>
          <strong className="font-medium text-ink">Right of withdrawal.</strong> If you are a consumer in the European
          Union, you may withdraw from a paid plan within 14 days of subscribing, without giving a reason. If you asked
          us to start the service during that period, you pay a proportionate amount for what you used until you told us
          you were withdrawing. To withdraw, use the online withdrawal form linked in our Terms of Sale, or write to us.
          We refund what is due within 14 days, using the payment method you used.
        </p>
      </>
    ),
  },
  {
    id: 'your-data',
    title: 'Your data',
    body: (
      <>
        <p>
          The information you enter remains yours. You give us the right to store and process it only to provide the
          service to you, as described in the Privacy Policy.
        </p>
        <p>
          Do not enter card numbers, bank details, passwords or other sensitive information in notes or any other field.{' '}
          {productName} is not designed to hold them.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'Acceptable use',
    body: (
      <>
        <p>You agree not to:</p>
        <LegalList>
          <li>use {productName} for anything unlawful or to harm others;</li>
          <li>try to access another person’s account or data;</li>
          <li>probe, scan or test the security of the service without our written permission;</li>
          <li>overload the service, or use bots or scrapers to extract data from it;</li>
          <li>copy, decompile or reverse engineer the service, except where the law allows it;</li>
          <li>upload malware or content that you do not have the right to share.</li>
        </LegalList>
        <p>
          If you find a security problem, please report it to us privately at{' '}
          <ContactEmail subject="Security report" fallback={<LegalLink to="/help">our support team</LegalLink>} />.
        </p>
      </>
    ),
  },
  {
    id: 'third-parties',
    title: 'Third-party services and brands',
    body: (
      <p>
        {productName} is independent from the services you track. Their names and logos belong to their owners and are
        shown only to help you recognise your subscriptions; they do not imply any partnership or endorsement. Links to
        providers’ own pages lead to sites we do not control, and we are not responsible for their content or terms.
      </p>
    ),
  },
  {
    id: 'ip',
    title: 'Intellectual property',
    body: (
      <p>
        The {productName} application, its design, text and code belong to us or our licensors and are protected by
        intellectual property law. We give you a personal, non-exclusive, non-transferable right to use the service
        under these Terms. No other right is granted.
      </p>
    ),
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    body: (
      <p>
        We work to keep {productName} available, but we cannot promise that it will always be uninterrupted or free of
        errors. We may improve, change or remove features, for example for maintenance, security or legal reasons. If a
        change removes a feature of a paid plan in a way that matters to you, you can cancel as described above.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'Liability',
    body: (
      <>
        <p>
          Nothing in these Terms excludes or limits liability that cannot be excluded or limited by law, including
          liability for fraud, for death or personal injury, or the legal rights you have as a consumer.
        </p>
        <p>
          Subject to that, we are not liable for indirect or consequential losses. In particular, you remain responsible
          for your own subscriptions: an alert that is late, missing or inaccurate does not make us liable for a renewal
          you missed or a charge you did not expect. Our total liability for any claim relating to the service is
          limited to the amount you paid us in the 12 months before the event or, if you paid nothing, to €50.
        </p>
      </>
    ),
  },
  {
    id: 'termination',
    title: 'Suspension and termination',
    body: (
      <>
        <p>
          You can stop using {productName} at any time and ask us to delete your account at the contact address below.
          Deleting your account does not by itself cancel a paid plan; cancel it first if you want to avoid a further
          charge.
        </p>
        <p>
          We may suspend or close an account if you seriously or repeatedly breach these Terms, if the law requires it or
          if your use puts the service or others at risk. We will give you notice when it is reasonable to do so. When
          an account is closed, your right to use the service ends and your data is handled as described in the Privacy
          Policy.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these Terms',
    body: (
      <p>
        We may update these Terms, for example when we add features or when the law changes. We will give you at least 30
        days’ notice of a material change by email or in the app. If you do not accept the new Terms, you can stop using
        the service and cancel your plan before they apply; if you keep using {productName} after that date, you accept
        them.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'Governing law and disputes',
    body: (
      <>
        <p>
          These Terms are governed by {legal.governingLaw}. If you are a consumer, you also keep the mandatory consumer
          protection rules of the country where you live, and you may bring a claim before the courts of that country.
        </p>
        <p>
          If something goes wrong, please write to us first so that we can try to solve it together.
          {legal.consumerMediator.name && (
            <>
              {' '}
              You may also refer a dispute to our consumer mediator,{' '}
              {legal.consumerMediator.url ? (
                <a href={legal.consumerMediator.url} target="_blank" rel="noopener noreferrer" className={legalLinkClass}>
                  {legal.consumerMediator.name}
                </a>
              ) : (
                legal.consumerMediator.name
              )}
              .
            </>
          )}
        </p>
      </>
    ),
  },
  {
    id: 'legal-notice',
    title: 'Legal notice',
    body: (
      <>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[170px_minmax(0,1fr)]">
          {notice
            .filter((row): row is [string, string] => Boolean(row[1]))
            .map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-ink-3">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          <div className="contents">
            <dt className="text-ink-3">Contact</dt>
            <dd className="text-ink">
              <ContactEmail
                subject={`${productName} support`}
                fallback={<LegalLink to="/help">Help &amp; Support</LegalLink>}
              />
            </dd>
          </div>
        </dl>
      </>
    ),
  },
]

export function TermsPage() {
  return (
    <LegalDocument
      title="Terms of Service"
      intro={`These terms set out the rules for using ${productName}: what the service is, what you can expect from us and what we expect from you.`}
      sections={sections}
    />
  )
}
