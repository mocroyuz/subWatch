import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, Mail } from 'lucide-react'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { legal } from '../../data/legal'
import { ContactEmail, LegalLink, legalLinkClass } from '../legal/LegalDocument'

interface Faq {
  question: string
  answer: ReactNode
}

interface FaqGroup {
  id: string
  title: string
  items: Faq[]
}

const groups: FaqGroup[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    items: [
      {
        question: 'How do I add a subscription?',
        answer: (
          <p>
            Use the + button above the sidebar of your dashboard. Enter the service, the amount and the billing
            frequency, plus the dates you know.
          </p>
        ),
      },
      {
        question: `Does ${legal.productName} connect to my bank?`,
        answer: (
          <p>
            No. You add your subscriptions yourself, and {legal.productName} never accesses your bank accounts or your
            transactions.
          </p>
        ),
      },
      {
        question: 'Why does a subscription have no logo?',
        answer: <p>Logos are available for a selection of popular services. The others appear with a simple placeholder.</p>,
      },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    items: [
      {
        question: 'I forgot my password',
        answer: (
          <p>
            Go to <LegalLink to="/forgot-password">Forgot password</LegalLink>, enter your email address and we will send
            you a link to choose a new one.
          </p>
        ),
      },
      {
        question: 'How do I change my name, email address or photo?',
        answer: (
          <p>
            Open Settings from your dashboard and edit your profile. If you change your email address, you will be asked
            to confirm it from your inbox.
          </p>
        ),
      },
      {
        question: 'I did not receive the confirmation email',
        answer: (
          <p>
            Check your spam folder and give it a few minutes. If it still has not arrived, write to us from the address
            you signed up with and we will help.
          </p>
        ),
      },
    ],
  },
  {
    id: 'alerts-prices',
    title: 'Alerts and prices',
    items: [
      {
        question: 'When do I get a renewal alert?',
        answer: (
          <p>
            An alert appears in the notifications bell of your dashboard when a renewal date you entered falls within the
            next three days. A price alert appears when you change the amount of a subscription.
          </p>
        ),
      },
      {
        question: 'Does it check prices automatically?',
        answer: (
          <p>
            Not yet. {legal.productName} records the price changes you enter and keeps their history in the Price
            Tracker. See the <LegalLink to="/features">Features</LegalLink> page for what is planned.
          </p>
        ),
      },
    ],
  },
  {
    id: 'plans-billing',
    title: 'Plans and billing',
    items: [
      {
        question: 'How do I change or cancel my plan?',
        answer: (
          <p>
            Plans and prices are in the Pricing section of the home page. Paid plans are billed monthly through{' '}
            {legal.paymentProvider} and you can cancel at any time; the cancellation takes effect at the end of the period
            you have paid for. For help with billing, write to us. Details are in the{' '}
            <LegalLink to="/terms#plans">Terms of Service</LegalLink>.
          </p>
        ),
      },
      {
        question: 'Can I get a refund?',
        answer: (
          <p>
            If you are a consumer in the European Union, you can withdraw from a paid plan within 14 days of
            subscribing. The conditions are in the <LegalLink to="/terms#plans">Terms of Service</LegalLink>.
          </p>
        ),
      },
    ],
  },
  {
    id: 'your-data',
    title: 'Your data',
    items: [
      {
        question: 'How do I export my data or delete my account?',
        answer: (
          <p>
            Write to{' '}
            <ContactEmail subject="Data request" fallback="our support team" /> from the address of your account and tell
            us what you need. We answer within one month. Your other rights are listed in the{' '}
            <LegalLink to="/privacy#rights">Privacy Policy</LegalLink>.
          </p>
        ),
      },
      {
        question: 'Do you sell my data?',
        answer: (
          <p>
            No. We do not sell it and we do not use it for advertising. The{' '}
            <LegalLink to="/privacy#recipients">Privacy Policy</LegalLink> lists the providers that process it.
          </p>
        ),
      },
      {
        question: 'How do I report a bug or a security issue?',
        answer: (
          <p>
            Write to <ContactEmail subject="Bug or security report" fallback="our support team" /> and describe what
            happened. Please never send your password.
          </p>
        ),
      },
    ],
  },
]

function FaqItem({ question, answer }: Faq) {
  return (
    <details className="group py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-medium text-ink [&::-webkit-details-marker]:hidden">
        {question}
        <ChevronDown
          aria-hidden="true"
          className="size-4 flex-none text-ink-3 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="mt-3 space-y-3 pr-8 text-[14px] leading-7 text-ink-2">{answer}</div>
    </details>
  )
}

export function HelpPage() {
  const { hash } = useLocation()

  useEffect(() => {
    document.title = `Help & Support · ${legal.productName}`
    return () => {
      document.title = legal.productName
    }
  }, [])

  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [hash])

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <header>
        <p className="text-[11px] font-medium uppercase tracking-[.14em] text-ink-3">Support</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Help &amp; Support</h1>
        <p className="mt-4 max-w-xl text-[15px] leading-7 text-ink-2">
          Answers to the questions we hear most. If you cannot find what you need, write to us.
        </p>
      </header>

      {legal.supportEmail && (
        <section
          aria-labelledby="contact-title"
          className="mt-10 flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2 id="contact-title" className="text-[15px] font-semibold text-ink">
              Contact us
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-ink-2">
              Tell us what happened and which account you use. We reply by email.
            </p>
          </div>
          <a
            href={`mailto:${legal.supportEmail}?subject=${encodeURIComponent(`${legal.productName} support`)}`}
            className={`${buttonStyles('primary', 'md')} flex-none`}
          >
            <Mail className="size-4" aria-hidden="true" />
            Email support
          </a>
        </section>
      )}

      <div className="mt-12 space-y-10">
        {groups.map((group) => (
          <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`}>
            <h2
              id={`${group.id}-title`}
              className="text-[11px] font-medium uppercase tracking-[.14em] text-ink-3"
            >
              {group.title}
            </h2>
            <div className="mt-3 divide-y divide-line border-y border-line">
              {group.items.map((item) => (
                <FaqItem key={item.question} {...item} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <nav
        aria-label="Legal"
        className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-[13px] text-ink-2"
      >
        <Link to="/terms" className={legalLinkClass}>
          Terms of Service
        </Link>
        <Link to="/privacy" className={legalLinkClass}>
          Privacy Policy
        </Link>
        <Link to="/privacy#rights" className={legalLinkClass}>
          Your data rights
        </Link>
      </nav>
    </div>
  )
}
