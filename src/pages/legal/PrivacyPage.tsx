import { legal } from '../../data/legal'
import { PAYMENTS_ENABLED } from '../../lib/pro'
import {
  ContactEmail,
  LegalDocument,
  LegalLink,
  LegalList,
  LegalTable,
  legalLinkClass,
  type LegalSectionDef,
} from './LegalDocument'

const { editor, productName } = legal

const editorLine = editor.name ? [editor.name, editor.status, editor.country].filter(Boolean).join(', ') : ''

const sections: LegalSectionDef[] = [
  {
    id: 'controller',
    title: 'Who is responsible for your data',
    body: (
      <>
        {editorLine ? (
          <p>
            {productName} is operated by {editorLine}
            {editor.address ? `, ${editor.address}` : ''}. We are the controller of the personal data described in this
            policy, which means we decide why and how it is used.
          </p>
        ) : (
          <p>
            The legal identity and contact details of the publisher responsible for {productName} have not yet been
            completed. This draft must be completed and checked before public launch.
          </p>
        )}
        <p>
          For any question about your data, or to exercise your rights, contact us at{' '}
          <ContactEmail
            subject="Privacy request"
            fallback={<LegalLink to="/help">the Help &amp; Support page</LegalLink>}
          />
          .
        </p>
      </>
    ),
  },
  {
    id: 'data',
    title: 'The data we collect',
    body: (
      <>
        <p>We collect only what is needed to run {productName}.</p>
        <LegalList>
          <li>
            <strong className="font-medium text-ink">Account data.</strong> Your first name, last name and email
            address. Your password is handled by our authentication provider and stored only as a hash: we cannot read
            it.
          </li>
          <li>
            <strong className="font-medium text-ink">Sign in with Google.</strong> If you choose it, Google gives us
            your name, email address and a link to your profile picture. We do not receive your Google password and we
            do not access your emails, contacts or files.
          </li>
          <li>
            <strong className="font-medium text-ink">Profile photo (optional).</strong> Photos are stored in a private
            storage bucket and displayed through a signed link that expires after 24 hours.
          </li>
          <li>
            <strong className="font-medium text-ink">Subscription data you enter.</strong> For each subscription: the
            service name, amount, currency, billing frequency, status, last payment date, next renewal date and an
            optional note. Please do not put card numbers, bank details, passwords or other sensitive information in the
            note.
          </li>
          <li>
            <strong className="font-medium text-ink">Alerts.</strong> Reminders and price-change notices generated from
            your subscriptions, with their read status.
          </li>
          {PAYMENTS_ENABLED && (
            <li>
              <strong className="font-medium text-ink">Billing data (paid plans).</strong> Payments are handled by{' '}
              {legal.paymentProvider}. We receive your plan, its status and invoice references. We never see or store your
              full card number.
            </li>
          )}
          <li>
            <strong className="font-medium text-ink">Optional tools.</strong> Imported bank statement lines, cancellation
            records, visit counts per service (only if you record them or send them from our extension), the names and
            shares you enter to split a cost, and price changes you agree to share. Shared price changes are shown to
            others only as totals reported by at least 3 accounts.
          </li>
          <li>
            <strong className="font-medium text-ink">Legal records.</strong> The version of the Terms you accepted and
            when, and any cancellation or withdrawal notice you send.
          </li>
          <li>
            <strong className="font-medium text-ink">Support messages.</strong> Your email address and what you write to
            us.
          </li>
          <li>
            <strong className="font-medium text-ink">Technical data.</strong> IP address, browser type and timestamps,
            recorded in the logs of our hosting and database providers for security and troubleshooting.
          </li>
        </LegalList>
        <p>
          {productName} does not connect to your bank accounts, does not read your transactions and does not ask for
          your location, contacts or any special category of data.
        </p>
      </>
    ),
  },
  {
    id: 'purposes',
    title: 'Why we use it',
    body: (
      <>
        <LegalTable
          head={['Purpose', 'Data used', 'Legal basis (GDPR art. 6)']}
          rows={[
            [
              'Create and run your account, sign you in, and provide the dashboard, calendar, price tracker and alerts',
              'Account, subscription and alert data',
              'Performance of our contract with you (6(1)(b))',
            ],
            [
              'Send service emails: account confirmation, password reset, email change',
              'Name, email address',
              'Performance of our contract with you (6(1)(b))',
            ],
            ...(PAYMENTS_ENABLED ? [[
              'Manage paid plans and payments',
              'Billing data',
              'Contract (6(1)(b)); legal obligation for accounting records (6(1)(c))',
            ]] : []),
            
            [
              'Keep the service secure, prevent abuse and fix errors',
              'Technical data',
              'Legitimate interest in the security of the service (6(1)(f))',
            ],
            [
              'Answer your messages and data requests',
              'Email address, message content',
              'Contract, legal obligation to answer rights requests, or legitimate interest',
            ],
          ]}
        />
        <p>
          We do not sell your data and we do not use it for advertising. We do not take decisions about you by automated
          means that have legal or similarly significant effects. We do not currently send marketing emails; if that
          changes, we will ask for your consent first.
        </p>
      </>
    ),
  },
  {
    id: 'recipients',
    title: 'Who receives it',
    body: (
      <>
        <p>We share data only with the providers that help us run {productName}, and only as needed:</p>
        <LegalList>
          <li>
            <strong className="font-medium text-ink">Supabase</strong>: authentication, database and file storage for
            your account and subscription data.
          </li>
          {legal.hosting.name && (
            <li>
              <strong className="font-medium text-ink">{legal.hosting.name}</strong>: hosting of the website.
            </li>
          )}
          <li>
            <strong className="font-medium text-ink">Google</strong>: sign-in, if you use “Continue with Google”.
          </li>
          {PAYMENTS_ENABLED && (
            <li>
              <strong className="font-medium text-ink">{legal.paymentProvider}</strong>: payment processing for paid
              plans.
            </li>
          )}
          
        </LegalList>
        <p>
          We may also disclose data when the law requires it, for example to answer a valid request from an authority.
        </p>
      </>
    ),
  },
  {
    id: 'transfers',
    title: 'Transfers outside the EEA',
    body: (
      <p>
        Our website is hosted by Render in the United States, and Google may process sign-in data outside the European
        Economic Area. Where an international transfer takes place, it must rely on an applicable adequacy decision or
        appropriate safeguards such as the European Commission’s Standard Contractual Clauses. Our Supabase project
        stores its database in the Paris (eu-west-3) region. {PAYMENTS_ENABLED ? `The payment provider ${legal.paymentProvider} may also process billing data outside the EEA.` : ''}
      </p>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <>
        <LegalTable
          head={['Data', 'Retention']}
          rows={[
            [
              'Account, subscription and alert data, profile photo',
              'While your account is open. Deleted within one month of an account deletion request; residual copies disappear from routine backups when those backups are overwritten.',
            ],
            [
              'Billing and invoice records',
              `For the period required by accounting and tax law (${editor.country === 'France' ? '10 years in France' : 'as set by applicable law'}).`,
            ],
            ['Support messages', 'As long as needed to handle your request, then up to 12 months.'],
            ['Server and security logs', 'For the short periods set by our hosting and database providers.'],
            ['Items in your browser', 'Until you sign out, clear your browser data or we replace them (see “Cookies and browser storage”).'],
          ]}
        />
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: (
      <>
        <p>Under the GDPR you have the right to:</p>
        <LegalList>
          <li>access the personal data we hold about you and get a copy;</li>
          <li>have inaccurate data corrected;</li>
          <li>have your data erased, including by deleting your account;</li>
          <li>restrict the processing of your data in the cases the law provides;</li>
          <li>receive your data in a structured, commonly used, machine-readable format (portability);</li>
          <li>object to processing based on our legitimate interests;</li>
          <li>withdraw your consent at any time, where processing relies on it.</li>
        </LegalList>
        <p>
          You can already correct your name, email address and photo in <strong className="font-medium text-ink">Settings</strong>,
          and remove any subscription from your dashboard. You can download your data or delete your account on the <LegalLink to="/app/data-privacy">Your data</LegalLink> page.
          For anything else, write to{' '}
          <ContactEmail subject="Data request" fallback={<LegalLink to="/help">the Help &amp; Support page</LegalLink>} />. We
          answer within one month, and the request is free.
        </p>
        <p>
          If you think we are not handling your data properly, you can complain to the data protection authority of your
          country; in France this is{' '}
          <a href={legal.supervisoryAuthority.url} target="_blank" rel="noopener noreferrer" className={legalLinkClass}>
            {legal.supervisoryAuthority.name}
          </a>
          . If you live in France, you can also give instructions about what happens to your data after your death.
        </p>
      </>
    ),
  },
  {
    id: 'storage',
    title: 'Cookies and browser storage',
    body: (
      <>
        <p>
          {productName} does not use advertising or analytics cookies and does not run third-party analytics or
          trackers. It stores a few items in your browser, only to provide the service you asked for. Because of that,
          they do not require a consent banner.
        </p>
        <LegalTable
          head={['Item', 'Purpose', 'Duration']}
          rows={[
            ['Sign-in session', 'Keeps you signed in', 'Until you sign out. If you untick “Remember me”, until you close the browser.'],
            ['“Remember me” choice', 'Remembers whether to keep your session', 'Until you clear your browser data'],
            ['Theme', 'Remembers light or dark mode', 'Until you clear your browser data'],
            ['Price history', 'Shows the price history on the Price Tracker, kept on your device', 'Until you clear your browser data'],
            ['Interface hints', 'Remembers that you saw the intro and the country you picked in the cancellation assistant', 'Until you clear your browser data'],
          ]}
        />
        
      </>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    body: (
      <p>
        We take technical and organisational measures that fit the risk, including encryption in transit (HTTPS), hashed
        passwords and access controls that keep each account’s data separate. If a data breach is likely to put your
        rights at risk, we will notify the authority and you as the law requires.
      </p>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    body: (
      <p>
        {productName} is not aimed at children under 16 and we do not knowingly collect their data. If you believe a
        child has created an account, contact us and we will delete it.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: (
      <p>
        We may update this policy, for example when we add a feature or a provider. The date at the top shows the latest
        version. If a change significantly affects how we use your data, we will tell you by email or in the app before
        it applies.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <p>
        Questions about this policy or your data:{' '}
        <ContactEmail
          subject="Privacy question"
          fallback={<LegalLink to="/help">the Help &amp; Support page</LegalLink>}
        />
        . See also our <LegalLink to="/terms">Terms of Service</LegalLink>.
      </p>
    ),
  },
]

export function PrivacyPage() {
  return (
    <LegalDocument
      title="Privacy Policy"
      intro={`This policy explains what personal data ${productName} collects, why, who receives it, how long we keep it and how you can control it.`}
      sections={sections}
    />
  )
}
