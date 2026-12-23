import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowUpRight, BellRing, FileText, Scissors, Sparkles, type LucideIcon } from 'lucide-react'
import { OverviewPhone, PaymentsPhone } from '../components/landing/Phone'
import { Slats } from '../components/landing/Slats'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'

const shell = 'mx-auto w-full max-w-[1320px] px-5 sm:px-10'
const column = 'relative mx-auto w-full max-w-[1160px] px-5 sm:px-10'
const grey = 'text-[#989ea9]'
const heading = 'text-[clamp(29px,3.5vw,46px)] font-normal leading-[1.16] tracking-[-.042em]'
const steel = 'inline-flex h-12 items-center justify-center rounded-full bg-[linear-gradient(100deg,#66738a,#2c3340)] px-6 text-[15.5px] font-medium shadow-[inset_0_0_0_1px_rgba(255,255,255,.2)] transition-[filter] duration-200 hover:brightness-125'

export function LandingPage() {
  const still = useReducedMotion() ?? false
  useEffect(() => {
    // The app may be in its light theme: the window around this page stays black.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    root.style.colorScheme = root.dataset.theme = 'dark'
    return () => { root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
  return (
    <div className="overflow-x-clip bg-[#000000] text-[#ffffff] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-[#ffffff]">
      <div className="relative flex min-h-svh flex-col p-2">
        <Header />
        <Hero still={still} />
      </div>
      <div className="relative">
        <Wave className="-left-[300px] top-[420px]" />
        <Wave className="-right-[310px] top-[980px] -scale-x-100" />
        <Figures still={still} />
        <Showcase />
        <Pocket />
        <Closing />
      </div>
      <Footer />
    </div>
  )
}

/** Two capsules held together by a drop. */
function Header() {
  const { text } = useText()
  const capsule = 'flex h-12 items-center rounded-full bg-[#242426]'
  const link = 'flex h-11 items-center px-3.5 text-[15px] text-[#cfcfd4] transition-colors hover:text-[#ffffff]'
  return (
    <header className="absolute inset-x-0 top-2.5 z-20 flex justify-center px-3">
      <Link to="/" aria-label="Banana Sub" className={`${capsule} gap-2 pl-4 pr-5 max-[359px]:pr-4`}>
        <img src="/banana_logo.png" alt="" width={36} height={22} draggable={false} className="h-[22px] w-auto" />
        <span className="whitespace-nowrap text-[16px] font-semibold tracking-[-.03em] max-[359px]:hidden">Banana Sub</span>
      </Link>
      <svg aria-hidden="true" viewBox="0 0 16 48" className="-mx-[4px] h-12 w-4 shrink-0 text-[#242426]"><path fill="currentColor" d="M0 11.5C4 19.5 12 19.5 16 11.5V36.5C12 28.5 4 28.5 0 36.5Z" /></svg>
      <div className={`${capsule} pl-1.5 pr-1`}>
        <nav aria-label={text('Main', 'Principale')} className="flex">
          <a href="#features" className={`${link} max-md:hidden`}>{text('Features', 'Fonctionnalités')}</a>
          <Link to="/about" className={`${link} max-md:hidden`}>{text('About', 'À propos')}</Link>
          <Link to="/help" className={`${link} max-md:hidden`}>{text('Help', 'Aide')}</Link>
          <Link to="/login" className={link}>{text('Log in', 'Connexion')}</Link>
        </nav>
        <Link to="/signup" className="ml-8 inline-flex h-10 items-center whitespace-nowrap rounded-full bg-[#f1f1f2] px-4 text-[15px] font-medium text-[#000000] transition-colors hover:bg-[#ffffff] max-md:hidden">{text('Create my account', 'Créer mon compte')}</Link>
      </div>
    </header>
  )
}

function Hero({ still }: { still: boolean }) {
  const { text } = useText()
  return (
    <main className="relative flex flex-1 flex-col items-center overflow-hidden rounded-[26px] bg-[linear-gradient(#000000_10%,#0d0d0e_38%,#1e1e20)] px-4 pb-[46svh] pt-[clamp(128px,25svh,250px)] text-center">
      <Slats still={still} className="absolute inset-0" />
      <h1 className="relative text-[min(7.2vw,40px)] md:text-[clamp(40px,4.4vw,60px)] font-medium leading-[1.09] tracking-[-.05em]">
        <span className="block">{text('Take back control', 'Reprenez le contrôle')}</span>
        <span className="block">{text('of all your subscriptions.', 'de tous vos abonnements.')}</span>
      </h1>
      <p className="relative mt-4 max-w-[46ch] text-[16.5px] leading-[1.5] text-balance text-[#e4e4e8]">{text('See what you pay and get warned before each payment. From €4.99 per month.', 'Voyez ce que vous payez et soyez prévenu avant chaque paiement. Dès\u00a04,99 € par mois.')}</p>
      <Link to="/signup" className="relative mt-6 inline-flex h-12 items-center rounded-full bg-[#f1f1f2] px-6 text-[16px] font-medium text-[#000000] shadow-[0_0_0_4px_rgba(0,0,0,.55)] transition-colors hover:bg-[#ffffff]">{text('Create my account', 'Créer mon compte')}</Link>
    </main>
  )
}

/** Folded glass along the sides of the page, on wide screens only. */
const Wave = ({ className }: { className: string }) => (
  <img src="/landing/glass-wave.webp" alt="" width={720} height={1300} loading="lazy" decoding="async" draggable={false} className={`pointer-events-none absolute w-[480px] max-w-none select-none opacity-75 [mask-image:linear-gradient(transparent,#000_18%,#000_80%,transparent)] max-xl:hidden ${className}`} />
)

/** Facts about the product. The guides and the compared services are counted in data/cancellationGuides.ts and lib/alternatives.ts. */
function Figures({ still }: { still: boolean }) {
  const { text } = useText()
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] })
  const ringY = useTransform(scrollYProgress, [0, 1], [70, -90])
  const ringTurn = useTransform(scrollYProgress, [0, 1], [-10, 14])
  const dropY = useTransform(scrollYProgress, [0, 1], [20, 120])
  const figures = [
    ['24', text('cancellation guides', 'guides de résiliation')],
    ['25', text('services compared', 'services comparés')],
    ['0', text('access to your bank', 'accès à votre banque')],
    [text('€4.99', '4,99 €'), text('a month to start', 'par mois pour commencer')],
  ]
  return (
    <section ref={section} className={`${column} pt-[230px] sm:pt-[330px]`}>
      <motion.img src="/landing/glass-ring.webp" alt="" width={1000} height={720} draggable={false} style={still ? undefined : { y: ringY, rotate: ringTurn }} className="pointer-events-none absolute left-1/2 top-0 w-[min(82vw,520px)] -translate-x-[60%] select-none mix-blend-screen sm:-top-6" />
      <motion.img src="/landing/glass-drop.webp" alt="" width={720} height={720} draggable={false} style={still ? undefined : { y: dropY }} className="pointer-events-none absolute right-[3%] top-2 w-[min(30vw,190px)] select-none mix-blend-screen" />
      <dl className="relative m-0 grid grid-cols-2 gap-y-10 md:grid-cols-4">
        {figures.map(([value, name], index) => (
          <div key={name} className={`flex flex-col-reverse px-2 text-center ${index ? 'md:border-l md:border-[rgba(255,255,255,.13)]' : ''} ${index % 2 ? 'max-md:border-l max-md:border-[rgba(255,255,255,.13)]' : ''}`}>
            <dt className={`mt-2 text-[15px] ${grey}`}>{name}</dt>
            <dd className="m-0 whitespace-nowrap text-[clamp(38px,4.6vw,58px)] font-normal leading-none tracking-[-.05em]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** The light and the phone of the panel. Drawn again, shifted, in each band of glass at its foot. */
function Scene({ described = false }: { described?: boolean }) {
  return (
    <div className="absolute inset-x-0 top-0 h-[var(--h)]">
      <div className="absolute -inset-x-8 inset-y-0 bg-[radial-gradient(46%_54%_at_50%_0%,rgba(118,139,176,.62),transparent),radial-gradient(52%_50%_at_30%_100%,rgba(128,148,184,.6),transparent),linear-gradient(100deg,transparent_4%,rgba(48,58,78,.55)_42%,rgba(20,25,34,.6)_70%,transparent)]" />
      <div className="absolute left-1/2 top-[316px] -translate-x-1/2 md:left-auto md:right-[8%] md:top-11 md:translate-x-0 lg:right-[11%]"><OverviewPhone described={described} /></div>
    </div>
  )
}

/** One band is as tall as one row of the phone: each shows a whole payment, pushed sideways like glass would. */
const BAND = 67
const PUSH = [16, -12, 24]
function Showcase() {
  const { text } = useText()
  return (
    <section id="features" className={`${column} scroll-mt-4 pt-28 sm:pt-40`}>
      <div className="grid items-end gap-5 md:grid-cols-[1.35fr_1fr] md:gap-12">
        <h2 className={`${heading} max-w-[17ch]`}>{text('Everything to follow, compare and cancel', 'Tout pour suivre, comparer et résilier')}</h2>
        <p className={`max-w-[44ch] text-[16px] leading-[1.6] text-pretty ${grey}`}>{text('One place for what you pay, what costs less elsewhere, and what you no longer use.', 'Un seul endroit pour ce que vous payez, ce qui coûte moins cher ailleurs et ce qui ne vous sert plus.')}</p>
      </div>
      <div className="relative mt-10 h-[var(--h)] overflow-hidden rounded-[10px] [--h:892px] [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)] md:[--h:620px]">
        <Scene described />
        {PUSH.map((push, index) => (
          <div key={index} aria-hidden="true" className="absolute inset-x-0 overflow-hidden bg-[#000000]" style={{ height: BAND + 1, bottom: (2 - index) * BAND }}>
            <div className="absolute inset-x-0 h-[var(--h)] blur-[.6px]" style={{ top: `calc(${(3 - index) * BAND + 12}px - var(--h))`, transform: `translateX(${push}px)` }}><Scene /></div>
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.05),rgba(0,0,0,.1)_30%,rgba(0,0,0,.34))]" />
            <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(214,226,248,.42)_30%,rgba(214,226,248,.3)_70%,transparent)]" />
          </div>
        ))}
        <div className="absolute left-7 top-9 max-w-[390px] pr-7 md:left-[7%] md:top-[130px] md:w-[36%] md:pr-0 lg:top-[150px]">
          <Glyph icon={FileText} />
          <h3 className="mt-4 text-[25px] font-normal leading-[1.2] tracking-[-.035em] text-balance">{text('One bank statement is enough', 'Un relevé bancaire suffit')}</h3>
          <p className="mt-2.5 text-[16px] leading-[1.6] text-pretty text-[#c3cad6] md:max-w-[34ch]">{text('Drop the file: the payments that come back are found for you. It stays on your device.', 'Déposez le fichier : les paiements qui reviennent sont repérés pour vous. Il reste sur votre appareil.')}</p>
          <Link to="/signup" className="mt-3 inline-flex h-11 items-center gap-1.5 text-[15.5px] font-medium underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current">{text('Create my account', 'Créer mon compte')}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="mt-9 text-center"><Link to="/features" className="inline-flex h-11 items-center rounded-full px-5 text-[15px] shadow-[inset_0_0_0_1px_rgba(255,255,255,.2)] transition-colors hover:bg-[rgba(255,255,255,.08)]">{text('See what is coming next', 'Voir les fonctions à venir')}</Link></div>
    </section>
  )
}

const Glyph = ({ icon: Icon }: { icon: LucideIcon }) => (
  <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-[radial-gradient(circle_at_32%_20%,#7e8ca4,#262c37_58%,#12151b)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]"><Icon size={17} strokeWidth={1.8} /></span>
)

function Benefit({ icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div>
      <Glyph icon={icon} />
      <h3 className="mt-3.5 text-[21px] font-normal tracking-[-.03em]">{title}</h3>
      <p className={`mt-2 max-w-[34ch] text-[15.5px] leading-[1.58] text-pretty ${grey}`}>{children}</p>
    </div>
  )
}

function Pocket() {
  const { text } = useText()
  const side = 'grid content-center gap-10 sm:max-lg:grid-cols-2 lg:gap-16'
  return (
    <section className={`${column} pt-32 sm:pt-44`}>
      <div className="mx-auto max-w-[620px] text-center">
        <h2 className={`${heading} text-balance`}>{text('Your subscriptions in your pocket', 'Vos abonnements dans votre poche')}</h2>
        <p className={`mx-auto mt-4 max-w-[46ch] text-[16px] leading-[1.6] text-pretty ${grey}`}>{text('The site adapts to your phone, and you can add it to your home screen like an app.', 'Le site s’adapte à votre téléphone, et vous pouvez l’ajouter à l’écran d’accueil comme une application.')}</p>
      </div>
      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_auto_1fr] lg:gap-14">
        <div className={`${side} max-lg:order-2`}>
          <Benefit icon={BellRing} title={text('Warned before you pay', 'Prévenu avant de payer')}>{text('An alert arrives before each payment, while there is still time to act.', 'Une alerte arrive avant chaque paiement, tant qu’il est encore temps d’agir.')}</Benefit>
          <Benefit icon={Sparkles} title={text('Cheaper offers', 'Offres moins chères')}>{text('Your prices are set against public offers in France, with the saving over a year.', 'Vos prix sont comparés aux offres publiques en France, avec l’économie sur un an.')}</Benefit>
        </div>
        <div className="relative justify-self-center">
          <div aria-hidden="true" className="absolute -inset-x-24 top-4 h-[380px] rounded-full bg-[#51648a] opacity-25 blur-[90px]" />
          <div className="relative h-[560px] overflow-hidden [mask-image:linear-gradient(#000_56%,transparent_96%)]"><PaymentsPhone /></div>
          <Link to="/signup" className={`${steel} absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap`}>{text('Create my account', 'Créer mon compte')}</Link>
        </div>
        <div className={`${side} max-lg:order-3`}>
          <Benefit icon={Scissors} title={text('Guided cancellation', 'Résiliation guidée')}>{text('The last day to act, the steps in order and the official page of the service.', 'Le dernier jour pour agir, les étapes dans l’ordre et la page officielle du service.')}</Benefit>
          <Benefit icon={FileText} title={text('Proof if it goes on', 'Des preuves si ça continue')}>{text('If a cancelled service still charges you, a claim letter is ready to send.', 'Si un service résilié prélève encore, une réclamation est prête à envoyer.')}</Benefit>
        </div>
      </div>
    </section>
  )
}

function Closing() {
  const { text } = useText()
  return (
    <section className={`${column} pb-24 pt-[250px] sm:pt-[330px]`}>
      <div className="relative">
        <img src="/landing/glass-drop.webp" alt="" width={720} height={720} loading="lazy" decoding="async" draggable={false} className="pointer-events-none absolute left-1/2 top-[-178px] w-[min(92vw,420px)] -translate-x-1/2 select-none sm:top-[-210px]" />
        <div className="relative overflow-hidden rounded-[26px] bg-[linear-gradient(rgba(74,86,110,.5),rgba(14,17,23,.78)_55%,rgba(6,7,10,.9))] px-6 py-16 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)] backdrop-blur-[16px] sm:py-24">
          <h2 className={`${heading} mx-auto max-w-[19ch] text-balance`}>{text('Know where your money goes every month', 'Sachez où part votre argent chaque mois')}</h2>
          <p className="mx-auto mt-4 max-w-[44ch] text-[16px] leading-[1.6] text-pretty text-[#b9c0cc]">{text('From €4.99 per month. You stop whenever you like.', 'Dès\u00a04,99 € par mois. Vous arrêtez quand vous voulez.')}</p>
          <Link to="/signup" className="mt-7 inline-flex h-12 items-center rounded-full bg-[#f1f1f2] px-6 text-[16px] font-medium text-[#000000] transition-colors hover:bg-[#ffffff]">{text('Create my account', 'Créer mon compte')}</Link>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const { text } = useText()
  const { language, setLanguage } = useLanguage()
  const links = [['/about', text('About', 'À propos')], ['/help', text('Help', 'Aide')], ['/legal-notice', text('Legal notice', 'Mentions légales')], ['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/privacy', text('Privacy', 'Confidentialité')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')]]
  const quiet = 'text-[14px] text-[#92929c] transition-colors hover:text-[#ffffff]'
  return (
    <footer className="relative z-10 bg-[#000000]">
      <div className={`${shell} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6`}>
        <nav aria-label={text('Legal', 'Informations légales')} className="flex flex-wrap gap-x-6">{links.map(([to, label]) => <Link key={to} to={to!} className={`${quiet} inline-flex min-h-11 items-center`}>{label}</Link>)}</nav>
        <div role="group" aria-label={text('Language', 'Langue')} className="-mx-2 flex">
          {(['fr', 'en'] as const).map((id) => <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)} className={`h-11 min-w-10 px-2 ${language === id ? 'text-[14px] text-[#ffffff]' : quiet}`}>{id.toUpperCase()}</button>)}
        </div>
      </div>
    </footer>
  )
}
