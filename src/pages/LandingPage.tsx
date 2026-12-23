import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import { BANANA_GLOW } from '../components/auth/AuthHeroPanel'
import { STYLE } from '../components/corbelStyle'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { Row, Rows, showDate, useText, type Language } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'
import { findCancellationGuide } from '../data/cancellationGuides'
import { plans, plansFr } from '../data/mock'
import { bestSavings } from '../lib/alternatives'
import { formatMoney } from '../lib/pro'
import { addDays, inDays, iso, startOfToday } from '../lib/schedule'

/** Example amounts: the visitor sees them as such, and types the real ones in the app. `day` spreads the payments. */
const SERVICES = [
  { name: 'Netflix', amount: 14.99, day: 4 },
  { name: 'Spotify', amount: 12.14, day: 9 },
  { name: 'Disney+', amount: 10.99, day: 17 },
  { name: 'YouTube Premium', amount: 12.99, day: 22 },
  { name: 'Deezer', amount: 11.99, day: 27 },
  { name: 'Crunchyroll', amount: 7.99, day: 13 },
  { name: 'ChatGPT Plus', amount: 23, day: 15 },
  { name: 'iCloud+', amount: 2.99, day: 2 },
  { name: 'Notion', amount: 11.5, day: 25 },
  { name: 'Dropbox', amount: 11.99, day: 20 },
  { name: 'Adobe Creative Cloud', amount: 67, day: 11 },
  { name: 'Basic-Fit', amount: 24.99, day: 7 },
]
type Service = (typeof SERVICES)[number]

const yellow = 'inline-flex h-12 items-center justify-center rounded-full bg-[#f7d11e] px-6 text-[15.5px] font-semibold text-[#111111] transition-colors hover:bg-[#ffdf45]'
const shell = 'mx-auto w-full max-w-[1180px] px-4 sm:px-8'

export function LandingPage() {
  const { language, text } = useText()
  const [theme] = useState(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  const [picked, setPicked] = useState(['Netflix', 'Spotify', 'ChatGPT Plus'])
  const chosen = SERVICES.filter((service) => picked.includes(service.name))
  const monthly = chosen.reduce((sum, service) => sum + service.amount, 0)
  const savings = useMemo(() => bestSavings(
    SERVICES.filter((service) => picked.includes(service.name)).map((service) => ({ id: service.name, name: service.name, amount: service.amount, currency: 'EUR', frequency: 'monthly' as const, status: 'active' })),
    [], language,
  ), [picked, language])
  const toggle = (name: string) => setPicked((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name])
  const euros = (amount: number) => formatMoney(amount, 'EUR', language)

  return (
    <div className="cb min-h-dvh overflow-x-clip" data-theme={theme} data-palette="mono">
      <style>{STYLE}</style>
      <Header />

      <main>
        <section className={`${shell} pb-20 pt-10 sm:pb-28 sm:pt-16`}>
          <h1 className="max-w-[17ch] text-[clamp(40px,7.2vw,84px)] font-semibold leading-[1] tracking-[-.05em] text-balance">{text('What do your subscriptions really cost you?', 'Combien vous coûtent vraiment vos abonnements ?')}</h1>
          <p className="cb-muted mt-6 max-w-[54ch] text-[18px] leading-8">{text('Tap the ones you pay for. Banana Sub does the sum, warns you before each payment and shows you where to save.', 'Touchez ceux que vous payez. Banana Sub fait le total, vous prévient avant chaque paiement et vous montre où économiser.')}</p>

          <div className="mt-11 grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div role="group" aria-label={text('Services you pay for', 'Services que vous payez')} className="grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3 sm:gap-3">
              {SERVICES.map((service) => {
                const on = picked.includes(service.name)
                return (
                  <button key={service.name} type="button" aria-pressed={on} onClick={() => toggle(service.name)}
                    className={`relative flex min-h-[112px] flex-col justify-between rounded-[20px] p-3.5 text-left transition-colors ${on ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]' : 'bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] hover:bg-[var(--cb-glass-3)]'}`}>
                    <SubscriptionLogo name={service.name} className="!h-9 !w-9 !rounded-[11px]" />
                    <span aria-hidden="true" className={`absolute right-3.5 top-3.5 grid size-6 place-items-center rounded-full ${on ? 'bg-[#f7d11e] text-[#111111]' : 'cb-muted shadow-[inset_0_0_0_1px_var(--cb-line-2)]'}`}>{on ? <Check size={14} strokeWidth={2.6} /> : <Plus size={14} />}</span>
                    <span className="mt-3 block"><span className="block text-[15px] font-semibold leading-tight tracking-[-.01em]">{service.name}</span><span className="mt-0.5 block text-[14px] opacity-75">{euros(service.amount)}</span></span>
                  </button>
                )
              })}
            </div>

            <div className="cb-tile cb-sky flex flex-col justify-between gap-10 p-6 sm:p-9 lg:sticky lg:top-6 lg:self-stretch">
              <div>
                <p className="cb-muted text-[16px]">{text('Per year', 'Par an')}</p>
                <Counting value={monthly * 12} language={language} />
                <p className="cb-muted mt-4 text-[16px] leading-7">{chosen.length ? text(`${euros(monthly)} per month for ${chosen.length} ${chosen.length === 1 ? 'subscription' : 'subscriptions'}.`, `${euros(monthly)} par mois pour ${chosen.length} ${chosen.length === 1 ? 'abonnement' : 'abonnements'}.`) : text('Choose at least one service.', 'Choisissez au moins un service.')}</p>
                {savings.length > 0 && <p className="mt-2 text-[16px] leading-7">{text(`Up to ${euros(savings.reduce((sum, item) => sum + item.saving * 12, 0))} could stay with you.`, `Jusqu’à ${euros(savings.reduce((sum, item) => sum + item.saving * 12, 0))} pourraient rester chez vous.`)}</p>}
              </div>
              <div>
                <Link to="/signup" className={`${yellow} w-full sm:w-auto`}>{text('Follow my subscriptions', 'Suivre mes abonnements')}</Link>
                <p className="cb-muted mt-4 text-[14px] leading-6">{text('Example amounts. In the app, you enter yours.', 'Montants d’exemple. Dans l’app, vous entrez les vôtres.')}</p>
              </div>
            </div>
          </div>
        </section>

        <Feature id="features" title={text('You know before the money leaves', 'Vous le savez avant que l’argent parte')}
          body={text('Every payment to come is on one line. When a subscription is about to renew, the app warns you three days before.', 'Tous les paiements à venir sont sur une ligne. Quand un abonnement va se renouveler, l’app vous prévient trois jours avant.')}>
          <Days chosen={chosen} language={language} />
        </Feature>

        <Feature title={text('Cheaper, without searching', 'Moins cher, sans chercher')}
          body={text('We compare what you pay with public prices in France. You see what changes before you switch.', 'Nous comparons ce que vous payez aux prix publics en France. Vous voyez ce qui change avant de décider.')}>
          {savings.length ? (
            <Rows>{savings.slice(0, 3).map((item) => (
              <Row key={item.id} leading={<SubscriptionLogo name={item.subscription} className="!h-12 !w-12 !rounded-[14px]" />} title={item.subscription}
                meta={<>{text(`Switch to ${item.provider}`, `Passer à ${item.provider}`)}<span className="block">{item.note}</span></>} value={`− ${euros(item.saving * 12)}`} valueMeta={text('per year', 'par an')} />
            ))}</Rows>
          ) : <Nothing>{text('No cheaper offer for this selection. Add another service at the top.', 'Pas d’offre moins chère pour cette sélection. Ajoutez un autre service en haut.')}</Nothing>}
        </Feature>

        <Feature title={text('Cancelling stops being a maze', 'Résilier n’est plus un labyrinthe')}
          body={text('The right page, the steps in order and the last day to act. Then we check your statements to see that the payments really stopped.', 'La bonne page, les étapes dans l’ordre et le dernier jour pour agir. Ensuite, vos relevés permettent de vérifier que le prélèvement a bien cessé.')}>
          <Guide chosen={chosen} />
        </Feature>

        <section className={`${shell} py-14 sm:py-20`}>
          <div className="rounded-[28px] p-7 text-[#14100e] sm:p-12 lg:p-16" style={{ background: BANANA_GLOW }}>
            <h2 className="max-w-[17ch] text-[clamp(32px,5vw,58px)] font-semibold leading-[1.04] tracking-[-.045em] text-balance">{text('We never ask for access to your bank', 'Nous ne demandons jamais l’accès à votre banque')}</h2>
            <p className="mt-6 max-w-[52ch] text-[18px] leading-8 text-[#14100e]/85">{text('You type in your subscriptions, or drop a bank statement: the file is read on your device, and you choose what is kept. You can export everything or delete your account at any time.', 'Vous saisissez vos abonnements, ou vous déposez un relevé : le fichier est lu sur votre appareil, et vous choisissez ce qui est gardé. Vous pouvez tout exporter ou supprimer votre compte à tout moment.')}</p>
          </div>
        </section>

        <Pricing />
        <Questions />

        <section className={`${shell} pb-24 pt-10 sm:pb-32`}>
          <h2 className="max-w-[18ch] text-[clamp(32px,5vw,58px)] font-semibold leading-[1.04] tracking-[-.045em] text-balance">{text('Start with your first subscription', 'Commencez par votre premier abonnement')}</h2>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/signup" className={yellow}>{text('Create my account', 'Créer mon compte')}</Link>
            <Link to="/login" className="cb-btn !h-12 !px-6 !text-[15.5px]">{text('Log in', 'Se connecter')}</Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  return (
    <div role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'} className="flex rounded-full bg-[var(--cb-glass)] p-1 shadow-[inset_0_0_0_1px_var(--cb-line)]">
      {(['fr', 'en'] as const).map((id) => (
        <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)}
          className={`h-9 min-w-10 rounded-full px-2.5 text-[14px] font-semibold ${language === id ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]' : 'cb-muted hover:text-[var(--cb-text)]'}`}>{id.toUpperCase()}</button>
      ))}
    </div>
  )
}

function Header() {
  const { text } = useText()
  return (
    <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
      <Link to="/" className="flex items-center gap-2.5" aria-label="Banana Sub">
        <img src="/banana_logo.png" alt="" width={53} height={32} draggable={false} className="h-7 w-auto sm:h-8" />
        <span className="text-[16px] font-semibold tracking-[-.02em] max-[400px]:hidden">Banana Sub</span>
      </Link>
      <nav aria-label={text('Page sections', 'Sections de la page')} className="hidden rounded-full bg-[var(--cb-glass)] p-1 shadow-[inset_0_0_0_1px_var(--cb-rim)] md:flex">
        {[['#features', text('Features', 'Fonctions')], ['#pricing', text('Pricing', 'Tarifs')], ['#questions', text('Questions', 'Questions')]].map(([href, label]) => (
          <a key={href} href={href} className="flex h-10 items-center rounded-full px-5 text-[14.5px] font-semibold hover:bg-[var(--cb-well)]">{label}</a>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <span className="hidden sm:block"><LanguageSwitch /></span>
        <Link to="/login" className="cb-btn cb-btn-ghost !h-11 !px-3.5 !text-[14.5px] sm:!px-4">{text('Log in', 'Connexion')}</Link>
        <Link to="/signup" className="cb-btn cb-btn-ink !h-11 !px-5 !text-[14.5px]">{text('Get started', 'Commencer')}</Link>
      </div>
    </header>
  )
}

/** The total runs to its new value when a service is added or removed, so the change is seen. */
function Counting({ value, language }: { value: number; language: Language }) {
  const [shown, setShown] = useState(value)
  const current = useRef(value)
  useEffect(() => {
    const from = current.current
    if (from === value) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = still ? 1 : Math.min(1, (now - start) / 520)
      current.current = t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 4)
      setShown(current.current)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return (
    <p className="mt-3 text-[clamp(44px,6vw,72px)] font-semibold leading-none tracking-[-.055em]">
      <span aria-hidden="true">{formatMoney(shown, 'EUR', language)}</span>
      <span role="status" className="sr-only">{formatMoney(value, 'EUR', language)}</span>
    </p>
  )
}

function Feature({ id, title, body, children }: { id?: string; title: string; body: string; children: ReactNode }) {
  return (
    <section id={id} className={shell}>
      <div className="grid items-start gap-x-16 gap-y-9 border-t border-[var(--cb-line-2)] py-14 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className="max-w-[14ch] text-[clamp(28px,3.6vw,42px)] font-semibold leading-[1.08] tracking-[-.04em] text-balance">{title}</h2>
          <p className="cb-muted mt-5 max-w-[42ch] text-[17px] leading-8">{body}</p>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  )
}

const Nothing = ({ children }: { children: ReactNode }) => <p className="cb-muted border-y border-[var(--cb-line-2)] py-9 text-[16px] leading-7">{children}</p>

/** The next 30 days, with the services chosen at the top of the page. */
function Days({ chosen, language }: { chosen: Service[]; language: Language }) {
  const { text } = useText()
  const today = startOfToday()
  const next = [...chosen].sort((a, b) => a.day - b.day)
  if (!next.length) return <Nothing>{text('Choose a service at the top to see its next payment.', 'Choisissez un service en haut pour voir son prochain paiement.')}</Nothing>
  return (
    <div>
      <div aria-hidden="true" className="relative mb-9 hidden h-[92px] sm:block">
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between">
          {Array.from({ length: 30 }, (_, day) => <span key={day} className={`w-[3px] rounded-full ${next.some((service) => service.day === day) ? 'h-9 bg-[var(--cb-text)]' : day === 0 ? 'h-9 bg-[#f7d11e]' : 'h-4 bg-[var(--cb-line-2)]'}`} />)}
        </div>
        {next.map((service) => <span key={service.name} className="absolute top-0 -translate-x-1/2" style={{ left: `${service.day / 29 * 100}%` }}><SubscriptionLogo name={service.name} className="!h-10 !w-10 !rounded-[12px]" /></span>)}
      </div>
      <Rows>{next.slice(0, 3).map((service) => (
        <Row key={service.name} leading={<SubscriptionLogo name={service.name} className="!h-12 !w-12 !rounded-[14px]" />} title={service.name}
          meta={showDate(iso(addDays(today, service.day)), language, { weekday: 'long', day: 'numeric', month: 'long' })}
          value={formatMoney(service.amount, 'EUR', language)} valueMeta={inDays(service.day, language)} />
      ))}</Rows>
    </div>
  )
}

/** The app's own cancellation guide for one of the chosen services. */
function Guide({ chosen }: { chosen: Service[] }) {
  const { language, text } = useText()
  const [open, setOpen] = useState('')
  const service = chosen.find((item) => item.name === open) ?? chosen[0]
  const guide = service && findCancellationGuide(service.name)
  if (!service || !guide) return <Nothing>{text('Choose a service at the top to see how to leave it.', 'Choisissez un service en haut pour voir comment le quitter.')}</Nothing>
  const last = addDays(startOfToday(), Math.max(0, service.day - 1))
  const late = (guide.noticeDays ?? 1) > service.day
  return (
    <div>
      <div role="group" aria-label={text('Service to cancel', 'Service à résilier')} className="flex flex-wrap gap-2">
        {chosen.map((item) => <button key={item.name} type="button" aria-pressed={item === service} onClick={() => setOpen(item.name)} className={`cb-btn !h-11 ${item === service ? 'cb-btn-ink' : ''}`}>{item.name}</button>)}
      </div>
      <p className="mt-7 text-[18px] leading-8">{late
        ? text('Gyms ask for four weeks’ notice: the sooner you ask, the sooner it stops.', 'Les salles de sport demandent quatre semaines de préavis : plus tôt vous demandez, plus tôt cela s’arrête.')
        : <>{text('Cancel by', 'Résiliez au plus tard le')} <strong className="rounded-[7px] bg-[var(--cb-accent-soft)] px-1.5 py-0.5 font-semibold">{showDate(iso(last), language, { day: 'numeric', month: 'long' })}</strong> {text(`to avoid the next ${formatMoney(service.amount, 'EUR', language)}.`, `pour éviter les ${formatMoney(service.amount, 'EUR', language)} suivants.`)}</>}</p>
      <ol className="m-0 mt-6 grid list-none gap-5 p-0">
        {guide.steps.map((step, index) => (
          <li key={step[0]} className="flex gap-4">
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f7d11e] text-[15px] font-semibold text-[#111111]">{index + 1}</span>
            <p className="max-w-[54ch] pt-0.5 text-[16.5px] leading-7">{text(step[0], step[1])}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Pricing() {
  const { language, text } = useText()
  const offers = [
    ...plans.filter((plan) => plan.id === 'pro' || plan.id === 'premium').map((plan) => ({ id: plan.id as string, name: plan.name, price: plan.price, from: false, features: language === 'fr' ? plansFr[plan.id].features : plan.features })),
    { id: 'custom', name: 'Custom', price: 6.99, from: true, features: [text('Up to 5 subscriptions', 'Jusqu’à 5 abonnements'), text('Monthly and yearly totals', 'Totaux mensuels et annuels'), text('Renewal calendar and alerts', 'Calendrier et alertes de renouvellement'), text('Then only the tools you choose', 'Puis seulement les outils que vous choisissez')] },
  ]
  return (
    <section id="pricing" className={`${shell} py-14 sm:py-20`}>
      <h2 className="text-[clamp(32px,5vw,58px)] font-semibold leading-[1.04] tracking-[-.045em] text-balance">{text('Three plans, no commitment', 'Trois offres, sans engagement')}</h2>
      <p className="cb-muted mt-5 max-w-[52ch] text-[17px] leading-8">{text('Paid monthly. Change or cancel in Settings: you keep your access until the end of the month already paid.', 'Paiement chaque mois. Changez ou annulez dans les paramètres : vous gardez l’accès jusqu’à la fin du mois déjà payé.')}</p>
      <div className="mt-10 grid gap-3 lg:grid-cols-3">
        {offers.map((offer) => (
          <article key={offer.id} className={`flex flex-col rounded-[24px] p-6 sm:p-8 ${offer.id === 'premium' ? 'cb-tile cb-sky !rounded-[24px]' : 'bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)]'}`}>
            <h3 className="text-[20px] font-semibold tracking-[-.025em]">{offer.name}</h3>
            <p className="mt-5 text-[46px] font-semibold leading-none tracking-[-.05em]">{offer.from && <span className="cb-muted mr-1.5 text-[16px] font-medium tracking-normal">{text('from', 'dès')}</span>}{formatMoney(offer.price, 'EUR', language)}</p>
            <p className="cb-muted mt-2 text-[15px]">{text('per month', 'par mois')}</p>
            <ul className="m-0 mb-9 mt-7 grid list-none gap-3 p-0">
              {offer.features.map((feature) => <li key={feature} className="flex gap-3 text-[15.5px] leading-6"><Check size={17} strokeWidth={2.2} aria-hidden="true" className="mt-[3px] shrink-0" />{feature}</li>)}
            </ul>
            <Link to="/signup" className={`mt-auto ${offer.id === 'premium' ? yellow : 'cb-btn !h-12 !text-[15.5px]'}`}>{text(`Start with ${offer.name}`, `Commencer avec ${offer.name}`)}</Link>
          </article>
        ))}
      </div>
    </section>
  )
}

function Questions() {
  const { text } = useText()
  const list = [
    [text('Is there a free plan?', 'Y a-t-il une offre gratuite ?'), text('No. A paid plan, from €4.99 per month, is needed to open the app. The simulation at the top of this page is free and saves nothing.', 'Non. Une offre payante, dès 4,99 € par mois, est nécessaire pour ouvrir l’app. La simulation en haut de cette page est libre et n’enregistre rien.')],
    [text('Do you cancel my subscriptions for me?', 'Résiliez-vous mes abonnements à ma place ?'), text('No. We show you the official page, the steps and the last day to act. You keep control of your accounts.', 'Non. Nous vous donnons la page officielle, les étapes et le dernier jour pour agir. Vous gardez la main sur vos comptes.')],
    [text('Which services does it work with?', 'Avec quels services ça marche ?'), text('All of them: you can add anything you pay regularly. 24 common services come with a cancellation guide, written for France.', 'Tous : vous pouvez ajouter tout ce que vous payez régulièrement. 24 services courants ont un guide de résiliation, rédigé pour la France.')],
    [text('What happens to my data if I leave?', 'Que deviennent mes données si je pars ?'), text('You can export it, then delete your account yourself in Settings. This also stops your Banana Sub plan.', 'Vous pouvez les exporter, puis supprimer vous-même votre compte dans les paramètres. Cela arrête aussi votre offre Banana Sub.')],
  ]
  return (
    <section id="questions" className={`${shell} py-14 sm:py-20`}>
      <div className="grid items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className="text-[clamp(28px,3.6vw,42px)] font-semibold leading-[1.08] tracking-[-.04em] text-balance">{text('Before you start', 'Avant de commencer')}</h2>
          <Link to="/help" className="cb-muted mt-4 inline-flex min-h-11 items-center text-[16px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-4 hover:text-[var(--cb-text)]">{text('Open the help center', 'Ouvrir le centre d’aide')}</Link>
        </div>
        <div className="border-t border-[var(--cb-line-2)]">
          {list.map(([question, answer]) => (
            <details key={question} className="group border-b border-[var(--cb-line-2)]">
              <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-5 py-4 text-[18px] font-semibold tracking-[-.02em] [&::-webkit-details-marker]:hidden">{question}<Plus size={20} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45" /></summary>
              <p className="cb-muted max-w-[60ch] pb-6 text-[16.5px] leading-7">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const { text } = useText()
  const links = [
    ['/help', text('Help', 'Aide')], ['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/privacy', text('Privacy', 'Confidentialité')],
    ['/legal-notice', text('Legal notice', 'Mentions légales')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')],
  ]
  return (
    <footer className={shell}>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-t border-[var(--cb-line-2)] py-8">
        <nav aria-label={text('Legal and help', 'Aide et informations légales')} className="flex flex-wrap gap-x-6">
          {links.map(([to, label]) => <Link key={to} to={to!} className="cb-muted inline-flex min-h-11 items-center text-[14.5px] hover:text-[var(--cb-text)]">{label}</Link>)}
        </nav>
        <LanguageSwitch />
      </div>
    </footer>
  )
}
