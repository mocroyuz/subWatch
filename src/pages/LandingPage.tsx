import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { ArrowRight, Bell, CalendarDays, Check, FileText, House, LayoutGrid, PiggyBank, Plus, X } from 'lucide-react'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'
import { plans, plansFr } from '../data/mock'
import { formatMoney } from '../lib/pro'

/** A black sheet, two greys, one yellow. The only other colours come from the arch and what it sheds on the cards. */
const shell = 'mx-auto w-full max-w-[1180px] px-5 sm:px-8'
const grey = 'text-[#8f8f8c]'
const card = 'rounded-[18px] bg-[rgba(255,255,255,.045)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.07)]'
const chip = 'rounded-[12px] bg-[rgba(255,255,255,.06)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]'
const button = 'inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[15.5px] font-semibold transition-colors duration-200'
const yellow = `${button} bg-[#fbd945] text-[#14120a] hover:bg-[#ffe677]`
const quiet = `${button} bg-[rgba(255,255,255,.08)] hover:bg-[rgba(255,255,255,.14)]`
const EASE = [.22, 1, .36, 1] as const
const DAY = 86_400_000

/** Example payments, the same everywhere on the page. */
const PAYMENTS = [
  { name: 'iCloud+', amount: 2.99, days: 2, past: 1 }, { name: 'Netflix', amount: 14.99, days: 4, past: 1 }, { name: 'Claude Pro', amount: 21.6, days: 6, past: .54 },
  { name: 'Spotify', amount: 12.14, days: 9, past: 1 }, { name: 'Dropbox', amount: 11.99, days: 12, past: 1 }, { name: 'YouTube Premium', amount: 12.99, days: 15, past: 1 },
]
/** What the eight example subscriptions cost in each of the last six months, as they were added one by one. */
const MONTHS = [55.1, 66.6, 88.2, 98.15, 98.15, 98.15]

export function LandingPage() {
  const still = useReducedMotion() ?? false
  useEffect(() => {
    if (still) return
    // Wheel and trackpad only. Touch screens keep their own scrolling, which is already smooth.
    const lenis = new Lenis({ autoRaf: true, lerp: .1, anchors: true })
    return () => lenis.destroy()
  }, [still])
  useEffect(() => {
    // The app may be in its light theme: the window around this page stays black.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    document.body.style.setProperty('background', '#000000', 'important')
    root.style.colorScheme = root.dataset.theme = 'dark'
    return () => { document.body.style.removeProperty('background'); root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
  return (
    <div className="overflow-x-clip bg-[#000000] text-[#ffffff] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-[#ffffff]">
      <Header />
      <main>
        <Hero still={still} />
        <Steps still={still} />
        <Watch still={still} />
        <Pricing />
        <Questions />
        <Closing still={still} />
      </main>
      <Footer />
    </div>
  )
}

function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion()
  return <motion.div className={className} initial={still ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: .8, delay, ease: EASE }}>{children}</motion.div>
}

/** A short yellow label, then a sentence that starts white and ends grey. */
function Heading({ label, first, second }: { label: string; first: string; second: string }) {
  return (
    <Rise className="mx-auto max-w-[760px] text-center">
      <p className="text-[14px] font-medium text-[#fbd945]">{label}</p>
      <h2 className="mt-3 text-[clamp(27px,3.1vw,40px)] font-medium leading-[1.14] tracking-[-.04em] text-balance">{first} <span className={`block text-balance ${grey}`}>{second}</span></h2>
    </Rise>
  )
}

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  return (
    <div role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'} className="flex text-[14.5px] font-medium">
      {(['fr', 'en'] as const).map((id) => (
        <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)}
          className={`h-11 min-w-10 rounded-full px-2 transition-colors ${language === id ? '' : `${grey} hover:text-[#ffffff]`}`}>{id.toUpperCase()}</button>
      ))}
    </div>
  )
}

function Wordmark() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Banana Sub">
      <img src="/banana_logo.png" alt="" width={39} height={24} draggable={false} className="h-6 w-auto" />
      <span className="text-[16px] font-semibold tracking-[-.025em] max-[359px]:hidden">Banana Sub</span>
    </Link>
  )
}

function Header() {
  const { text } = useText()
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); menu.current?.querySelector('button')?.focus() } }
    const outside = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', outside)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', outside) }
  }, [open])
  const link = 'flex min-h-11 items-center rounded-[12px] px-3 text-[16px] font-medium transition-colors hover:bg-[rgba(255,255,255,.07)]'
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-[linear-gradient(#000000_66%,transparent)] pb-7 pt-4">
      <div className={`${shell} flex items-center justify-between`}>
        <Wordmark />
        <div className="flex items-center gap-1.5">
          <Link to="/login" className="flex h-11 items-center px-3 text-[15px] font-medium text-[#c9c9c5] transition-colors hover:text-[#ffffff]">{text('Log in', 'Connexion')}</Link>
          <div ref={menu} className="relative">
            <button type="button" aria-expanded={open} aria-controls="landing-menu" onClick={() => setOpen(!open)} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ffffff] pl-4 pr-5 text-[15px] font-semibold text-[#000000] transition-colors hover:bg-[#e6e6e2]">
              {open ? <X size={17} strokeWidth={2.4} aria-hidden="true" /> : <span aria-hidden="true" className="grid w-[17px] gap-[5px]"><span className="h-[2px] rounded-full bg-[#000000]" /><span className="h-[2px] rounded-full bg-[#000000]" /></span>}{text('Menu', 'Menu')}
            </button>
            <div id="landing-menu" inert={!open} className={`absolute right-0 top-[52px] w-[244px] origin-top-right rounded-[20px] bg-[#141413] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,.1),0_30px_60px_-20px_#000000] transition-[opacity,transform] duration-200 ${open ? '' : '-translate-y-1 scale-[.97] opacity-0'}`}>
              <nav aria-label={text('Page sections', 'Sections de la page')}>
                {[['#product', text('Product', 'Produit')], ['#pricing', text('Pricing', 'Tarifs')], ['#questions', text('Questions', 'Questions')]].map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)} className={link}>{label}</a>)}
                <Link to="/help" className={link}>{text('Help center', 'Centre d’aide')}</Link>
              </nav>
              <div className="mt-1 border-t border-[rgba(255,255,255,.09)] px-1 pt-1"><LanguageSwitch /></div>
              <Link to="/signup" className={`${yellow} mt-1 w-full`}>{text('Create my account', 'Créer mon compte')}</Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

/** The arch, and the light it sheds inside whatever stands in front of it. */
const Arch = ({ className = '' }: { className?: string }) => <img src="/landing/arch.webp" alt="" width={1240} height={419} draggable={false} decoding="async" className={`pointer-events-none block h-auto w-full select-none ${className}`} />

function Hero({ still }: { still: boolean }) {
  const { text } = useText()
  const { scrollY } = useScroll()
  const eased = useSpring(scrollY, { stiffness: 120, damping: 30, mass: .4 })
  const lift = useTransform(eased, [0, 700], [0, -64])
  const glow = useTransform(eased, [0, 700], [0, 70])
  return (
    <section className="pt-36 sm:pt-44">
      <div className={`${shell} text-center`}>
        <Rise><h1 className="text-[clamp(36px,5.3vw,70px)] font-medium leading-[1.04] tracking-[-.052em]"><span className={`block ${grey}`}>{text('All your subscriptions,', 'Tous vos abonnements,')}</span>{text('under control.', 'sous contrôle.')}</h1></Rise>
        <Rise delay={.08}><p className={`mx-auto mt-5 max-w-[50ch] text-[16.5px] leading-[1.6] text-pretty ${grey}`}>{text('Banana Sub shows what you pay, warns you before each payment and helps you cancel what you no longer use.', 'Banana Sub vous montre ce que vous payez, vous prévient avant chaque paiement et vous aide à résilier ce qui ne sert plus.')}</p></Rise>
        <Rise delay={.16} className="mt-7"><Link to="/signup" className={yellow}>{text('Create my account', 'Créer mon compte')}<ArrowRight size={18} strokeWidth={2.3} aria-hidden="true" /></Link></Rise>
      </div>
      <div className={`${shell} relative mt-[clamp(120px,15vw,184px)]`}>
        <motion.div style={still ? undefined : { y: lift }} className="absolute left-1/2 top-[clamp(-138px,-11vw,-74px)] w-[min(78%,640px)] -translate-x-1/2">
          <motion.div initial={still ? false : { opacity: 0, y: 130, scale: .94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1.5, delay: .25, ease: EASE }}><Arch /></motion.div>
        </motion.div>
        <motion.div initial={still ? false : { opacity: 0, y: 70 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: .15, ease: EASE }} className="relative [mask-image:linear-gradient(#000_66%,transparent)]">
          <AppWindow glow={<motion.div style={still ? undefined : { y: glow }} className="absolute left-1/2 top-[-34px] w-[min(92%,820px)] sm:top-[-90px] -translate-x-1/2 opacity-80 blur-[26px] sm:opacity-60 sm:blur-[52px]"><Arch /></motion.div>} still={still} />
        </motion.div>
      </div>
    </section>
  )
}

/** The dashboard, drawn with the figures of the example. It is a picture: one label describes it all. */
function AppWindow({ glow, still }: { glow: ReactNode; still: boolean }) {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const tile = 'rounded-[16px] bg-[rgba(255,255,255,.075)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.05)]'
  const label = 'text-[13px] text-[rgba(255,255,255,.72)]'
  const month = (back: number) => { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - back); return date.toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short' }) }
  const nav = [[House, text('Overview', 'Vue d’ensemble')], [LayoutGrid, text('Subscriptions', 'Abonnements')], [CalendarDays, text('Calendar', 'Calendrier')], [PiggyBank, text('Savings', 'Économies')], [Bell, text('Notifications', 'Notifications')]] as const
  return (
    <div role="img" aria-label={text('Example of the app: €98.15 this month for 8 subscriptions, €602.64 of possible savings a year, the last six months and the next payments', 'Exemple de l’app : 98,15 € ce mois-ci pour 8 abonnements, 602,64 € d’économies possibles par an, les six derniers mois et les prochains paiements')}
      className="relative overflow-hidden rounded-t-[24px] bg-[#0a0a0a] shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)]">
      {glow}
      <div aria-hidden="true" className="relative grid lg:grid-cols-[212px_minmax(0,1fr)]">
        <div className="hidden border-r border-[rgba(255,255,255,.07)] p-4 pt-5 lg:block">
          <p className="flex items-center gap-2 px-2 text-[15px] font-semibold tracking-[-.02em]"><img src="/banana_logo.png" alt="" width={33} height={20} className="h-5 w-auto" />Banana Sub</p>
          <ul className="m-0 mt-6 grid list-none gap-1 p-0">
            {nav.map(([Icon, name], index) => <li key={name} className={`flex h-10 items-center gap-2.5 rounded-[11px] px-3 text-[14px] font-medium ${index ? 'text-[rgba(255,255,255,.62)]' : 'bg-[rgba(255,255,255,.09)]'}`}><Icon size={16} strokeWidth={1.9} />{name}</li>)}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-3 p-3 sm:gap-3.5 sm:p-4 md:grid-cols-6">
          {[[text('This month', 'Ce mois-ci'), euros(98.15), text(`${euros(39.58)} to come`, `${euros(39.58)} à venir`)], [text('Subscriptions', 'Abonnements'), '8', text('Next in 2 days', 'Prochain dans 2 jours')], [text('Possible savings', 'Économies possibles'), euros(602.64), text('per year', 'par an')]].map(([name, value, note], index) => (
            <div key={name} className={`${tile} p-4 sm:p-5 md:col-span-2 ${index === 2 ? 'max-md:col-span-2' : ''}`}>
              <p className={label}>{name}</p>
              <p className="mt-1.5 text-[clamp(23px,2.5vw,31px)] font-medium leading-tight tracking-[-.045em]">{value}</p>
              <p className={`${label} mt-1`}>{note}</p>
            </div>
          ))}
          <div className={`${tile} col-span-2 p-4 sm:p-5 md:col-span-3`}>
            <p className={label}>{text('Last six months', 'Six derniers mois')}</p>
            <div className="mt-5 grid h-[236px] grid-cols-6 items-end gap-[clamp(10px,2vw,24px)]">
              {MONTHS.map((value, index) => (
                <div key={index} className="flex h-full flex-col justify-end gap-2.5 text-center">
                  <motion.div initial={still ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 1, delay: .7 + index * .08, ease: EASE }} style={{ height: `${value / 98.15 * 84}%` }} className={`origin-bottom rounded-[7px] ${index === 5 ? 'bg-[linear-gradient(180deg,#ffe98d,#f3c722)]' : 'bg-[linear-gradient(180deg,#e9cd5c,#b8931c)]'}`} />
                  <span className="text-[12px] text-[rgba(255,255,255,.62)]">{month(5 - index)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className={`${tile} p-4 max-md:hidden sm:p-5 md:col-span-3`}>
            <p className={label}>{text('Next payments', 'Prochains paiements')}</p>
            <ul className="m-0 mt-2.5 list-none p-0">
              {PAYMENTS.map((item) => (
                <li key={item.name} className="flex items-center gap-3 py-[7px]">
                  <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-[10px]" />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{item.name}</span>
                  <span className="text-[13px] text-[rgba(255,255,255,.62)]">{text(`in ${item.days} days`, `dans ${item.days} jours`)}</span>
                  <span className="w-[62px] text-right text-[14px] font-medium">{euros(item.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Text first, white then grey; under it a piece of the app that sinks into the black. */
function Panel({ lead, rest, children, className = '', delay = 0 }: { lead: string; rest: string; children: ReactNode; className?: string; delay?: number }) {
  return (
    <Rise delay={delay} className={`${card} flex flex-col overflow-hidden ${className}`}>
      <p className={`p-6 pb-0 text-[16px] leading-[1.5] text-pretty sm:p-7 sm:pb-0 ${grey}`}><strong className="font-medium text-[#ffffff]">{lead}</strong> {rest}</p>
      <div className="flex flex-1 flex-col justify-end px-6 pt-8 sm:px-7">{children}</div>
    </Rise>
  )
}

function Steps({ still }: { still: boolean }) {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const lastDay = new Date(Date.now() + 3 * DAY).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })
  const enter = (index: number) => ({ initial: still ? false as const : { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '0px 0px -6% 0px' }, transition: { duration: .7, delay: .25 + index * .12, ease: EASE } })
  const sink = '[mask-image:linear-gradient(#000_52%,transparent_98%)]'
  return (
    <section id="product" className={`${shell} pt-24 sm:pt-32`}>
      <Heading label={text('How it works', 'Comment ça marche')} first={text('Know what you pay for,', 'Sachez ce que vous payez,')} second={text('then keep only what you use.', 'puis gardez ce qui vous sert.')} />
      <div className="mt-12 grid gap-4 lg:grid-cols-3">
        <Panel lead={text('One bank statement is enough.', 'Un relevé bancaire suffit.')} rest={text('Drop the file: the payments that come back are found for you. It stays on your device.', 'Déposez le fichier : les paiements qui reviennent sont repérés pour vous. Il reste sur votre appareil.')}>
          <div className={`grid h-[250px] content-start gap-2.5 ${sink}`}>
            <p className="flex items-center gap-2 text-[14px] text-[#c9c9c5]"><FileText size={16} aria-hidden="true" />{text('statement-december.csv', 'releve-decembre.csv')}</p>
            {PAYMENTS.slice(1, 5).map((item, index) => (
              <motion.div key={item.name} {...enter(index)} className={`${chip} flex items-center gap-3 px-3.5 py-2.5`}>
                <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-[10px]" /><span className="flex-1 text-[14.5px] font-medium">{item.name}</span>
                <span className="grid size-6 place-items-center rounded-full bg-[#fbd945] text-[#14120a]"><Check size={14} strokeWidth={2.8} aria-hidden="true" /></span>
              </motion.div>
            ))}
          </div>
        </Panel>
        <Panel delay={.08} lead={text('The same thing, for less.', 'La même chose, pour moins cher.')} rest={text('Your prices are set against public offers in France. You see the saving over a year before you decide.', 'Vos prix sont comparés aux offres publiques en France. Vous voyez l’économie sur un an avant de décider.')}>
          <div className={`grid h-[250px] content-start gap-2.5 ${sink}`}>
            {([['Claude Pro', 'Google AI Plus', 199.32], ['Notion', text('Notion free', 'Notion gratuit'), 138], ['Netflix', text('Disney+ with ads', 'Disney+ avec pub'), 96]] as const).map(([name, other, saved], index) => (
              <motion.div key={name} {...enter(index)} className={`${chip} p-3.5`}>
                <p className="flex items-center gap-2.5 text-[14.5px] font-medium"><SubscriptionLogo name={name} className="!h-8 !w-8 !rounded-[10px]" /><span className="flex-1">{name}</span><span className="text-[#fbd945]">− {euros(saved)}</span></p>
                <p className={`mt-1.5 flex items-center gap-1.5 pl-[42px] text-[13.5px] ${grey}`}><ArrowRight size={14} aria-hidden="true" />{other}</p>
              </motion.div>
            ))}
          </div>
        </Panel>
        <Panel delay={.16} lead={text('Cancel in time.', 'Résiliez à temps.')} rest={text('The last day to act, the steps in order and the official page, for 24 common services.', 'Le dernier jour pour agir, les étapes dans l’ordre et la page officielle, pour 24 services courants.')}>
          <div className={`h-[250px] ${sink}`}>
            <motion.div {...enter(0)} className="flex items-center gap-3 rounded-[14px] p-3.5 shadow-[inset_0_0_0_1.5px_#fbd945]">
              <SubscriptionLogo name="Netflix" className="!h-9 !w-9 !rounded-[11px]" />
              <span><span className={`block text-[13.5px] ${grey}`}>{text('Cancel Netflix by', 'Résilier Netflix avant le')}</span><span className="block text-[16px] font-medium">{lastDay}</span></span>
            </motion.div>
            <ol className="m-0 mt-4 list-none p-0">
              {[text('Log in to the account you pay for', 'Connectez-vous au compte que vous payez'), text('Choose Cancel, then finish', 'Choisissez Annuler, puis finalisez'), text('Check the confirmation email', 'Vérifiez l’e-mail de confirmation')].map((step, index) => (
                <motion.li key={step} {...enter(index + 1)} className="relative flex gap-3.5 pb-5 text-[14.5px] leading-6 before:absolute before:bottom-0 before:left-[11.5px] before:top-7 before:w-px before:bg-[rgba(255,255,255,.16)] last:before:hidden">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[rgba(255,255,255,.1)] text-[12.5px] font-semibold">{index + 1}</span>{step}
                </motion.li>
              ))}
            </ol>
          </div>
        </Panel>
      </div>
    </section>
  )
}

function Watch({ still }: { still: boolean }) {
  const { text } = useText()
  const checks = [text('Request sent', 'Demande envoyée'), text('Next statement read', 'Relevé suivant lu'), text('No more payment', 'Plus de prélèvement')]
  return (
    <section className={`${shell} pt-4`}>
      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7" lead={text('Every payment on one line.', 'Chaque paiement sur une ligne.')} rest={text('The calendar shows when a subscription began and when it takes money again. A notification comes first.', 'Le calendrier montre quand un abonnement a commencé et quand il prélève à nouveau. Une notification arrive avant.')}>
          <motion.div initial={still ? false : 'away'} whileInView="here" viewport={{ once: true, margin: '0px 0px -10% 0px' }} className="relative pb-7">
            <div aria-hidden="true" className="absolute bottom-7 left-[calc(48px+(100%-48px)*.6)] top-0 w-px bg-[rgba(255,255,255,.35)]" />
            <div className="grid gap-3.5 pt-7">
              <span className="absolute left-[calc(48px+(100%-48px)*.6)] top-[-6px] -translate-x-1/2 bg-[#0b0b0b] px-2 text-[13px] font-medium">{text('Today', 'Aujourd’hui')}</span>
              {PAYMENTS.slice(0, 5).map((item, index) => (
                <div key={item.name} className="flex items-center gap-4">
                  <SubscriptionLogo name={item.name} className="!h-8 !w-8 !rounded-[10px]" />
                  <div className="relative h-2.5 flex-1">
                    <motion.span variants={{ away: { scaleX: 0 }, here: { scaleX: 1, transition: { duration: 1.1, delay: .15 + index * .08, ease: EASE } } }} className="absolute inset-y-0 origin-left rounded-l-full bg-[linear-gradient(90deg,rgba(255,255,255,.16),rgba(255,255,255,.55))]" style={{ left: `${(1 - item.past) * 60}%`, width: `${item.past * 60}%` }} />
                    <motion.span variants={{ away: { opacity: 0 }, here: { opacity: 1, transition: { duration: .5, delay: .9 + index * .08 } } }} className="absolute top-1/2 size-3 -translate-y-1/2 rounded-full bg-[#fbd945]" style={{ left: `${60 + item.days * 2.6}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </Panel>
        <Panel className="lg:col-span-5" delay={.08} lead={text('Check that it is really over.', 'Vérifiez que c’est bien fini.')} rest={text('If a cancelled service still charges you, a claim letter is ready to send.', 'Si un service résilié prélève encore, une réclamation est prête à envoyer.')}>
          <ul className="m-0 grid list-none gap-2.5 p-0 pb-7">
            {checks.map((label, index) => (
              <motion.li key={label} initial={still ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: .6, delay: .25 + index * .18, ease: EASE }} className={`${chip} flex items-center gap-3 px-4 py-3.5 text-[15px] font-medium`}>
                <span className={`grid size-6 place-items-center rounded-full ${index === 2 ? 'bg-[#fbd945] text-[#14120a]' : 'bg-[rgba(255,255,255,.14)]'}`}><Check size={14} strokeWidth={2.8} aria-hidden="true" /></span>{label}
              </motion.li>
            ))}
          </ul>
        </Panel>
      </div>
    </section>
  )
}

function Pricing() {
  const { language, text } = useText()
  const offers = [
    ...plans.filter((plan) => plan.id === 'pro' || plan.id === 'premium').map((plan) => ({ id: plan.id as string, name: plan.name, price: plan.price, from: false, features: language === 'fr' ? plansFr[plan.id].features : plan.features })),
    { id: 'custom', name: 'Custom', price: 6.99, from: true, features: [text('Up to 5 subscriptions', 'Jusqu’à 5 abonnements'), text('Monthly and yearly totals', 'Totaux mensuels et annuels'), text('Renewal calendar and alerts', 'Calendrier et alertes de renouvellement'), text('Then only the tools you choose', 'Puis seulement les outils que vous choisissez')] },
  ]
  return (
    <section id="pricing" className={`${shell} pt-28 sm:pt-36`}>
      <Heading label={text('Pricing', 'Tarifs')} first={text('Simple prices, paid monthly.', 'Des prix simples, payés au mois.')} second={text('Stop whenever you like.', 'Vous arrêtez quand vous voulez.')} />
      <div className="mt-12 grid gap-4 lg:grid-cols-3">
        {offers.map((offer, index) => {
          const main = offer.id === 'premium'
          return (
            <Rise key={offer.id} delay={index * .08} className={`${card} relative overflow-hidden p-6 sm:p-7`}>
              {main && <div aria-hidden="true" className="absolute left-[-10%] top-[-88px] w-[120%] opacity-75 blur-[42px]"><Arch /></div>}
              <div className="relative flex h-full flex-col">
                <h3 className="text-[16.5px] font-medium">{offer.name}</h3>
                <p className="mt-3 flex items-baseline gap-1.5 text-[15px] text-[rgba(255,255,255,.72)]">{offer.from && <span>{text('from', 'dès')}</span>}<span className="text-[38px] font-medium leading-none tracking-[-.05em] text-[#ffffff]">{formatMoney(offer.price, 'EUR', language)}</span><span>{text('per month', 'par mois')}</span></p>
                <Link to="/signup" className={`${main ? yellow : quiet} mt-6`}>{text(`Choose ${offer.name}`, `Choisir ${offer.name}`)}</Link>
                <ul className="m-0 mt-6 grid list-none gap-2.5 p-0">
                  {offer.features.map((feature) => <li key={feature} className="flex gap-2.5 text-[15px] leading-[1.45] text-[#c9c9c5]"><Check size={16} strokeWidth={2.2} aria-hidden="true" className="mt-[3px] shrink-0 text-[#ffffff]" />{feature}</li>)}
                </ul>
              </div>
            </Rise>
          )
        })}
      </div>
    </section>
  )
}

function Questions() {
  const { text } = useText()
  const list = [
    [text('Is there a free plan?', 'Y a-t-il une offre gratuite ?'), text('No. A paid plan, from €4.99 per month, is needed to open the app.', 'Non. Une offre payante, dès 4,99 € par mois, est nécessaire pour ouvrir l’app.')],
    [text('Do you have access to my bank?', 'Avez-vous accès à ma banque ?'), text('No. We never ask for your bank login. You type in your subscriptions, or give a file yourself.', 'Non. Nous ne demandons jamais vos identifiants bancaires. Vous saisissez vos abonnements, ou vous donnez un fichier vous-même.')],
    [text('Do you cancel my subscriptions for me?', 'Résiliez-vous mes abonnements à ma place ?'), text('No. We show you the official page, the steps and the last day to act. You keep control of your accounts.', 'Non. Nous vous donnons la page officielle, les étapes et le dernier jour pour agir. Vous gardez la main sur vos comptes.')],
    [text('Can I leave with my data?', 'Puis-je partir avec mes données ?'), text('Yes. Export everything whenever you like, and delete your account yourself in Settings.', 'Oui. Exportez tout quand vous voulez, et supprimez votre compte vous-même dans les paramètres.')],
    [text('Can I use it on my phone?', 'Puis-je l’utiliser sur mon téléphone ?'), text('Yes. The site adapts to your phone, and you can add it to your home screen like an app.', 'Oui. Le site s’adapte à votre téléphone, et vous pouvez l’ajouter à l’écran d’accueil comme une application.')],
  ]
  return (
    <section id="questions" className={`${shell} pt-28 sm:pt-36`}>
      <Heading label={text('Questions', 'Questions')} first={text('Before you start,', 'Avant de commencer,')} second={text('what you should know.', 'ce qu’il faut savoir.')} />
      <div className="mx-auto mt-10 max-w-[760px] border-t border-[rgba(255,255,255,.12)]">{list.map(([question, answer]) => <Question key={question} question={question!} answer={answer!} />)}</div>
    </section>
  )
}

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-[rgba(255,255,255,.12)]">
      <h3><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[66px] w-full items-center justify-between gap-6 py-4 text-left text-[17px] font-medium tracking-[-.015em]">{question}<Plus size={19} aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} /></button></h3>
      <div inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><p className={`max-w-[62ch] pb-6 text-[16px] leading-[1.6] ${grey}`}>{answer}</p></div>
      </div>
    </div>
  )
}

/** The arch comes up again behind the last card. */
function Closing({ still }: { still: boolean }) {
  const { text } = useText()
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end end'] })
  const eased = useSpring(scrollYProgress, { stiffness: 110, damping: 30, mass: .4 })
  const y = useTransform(eased, [.25, 1], [150, 0])
  return (
    <section ref={section} className={`${shell} pb-20 pt-[clamp(210px,24vw,300px)]`}>
      <div className="relative">
        <motion.div aria-hidden="true" style={still ? undefined : { y }} className="absolute left-1/2 top-[clamp(-146px,-12vw,-78px)] w-[min(82%,680px)] -translate-x-1/2"><Arch /></motion.div>
        <div className="relative overflow-hidden rounded-[24px] bg-[#0a0a0a] px-6 py-16 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)] sm:py-20">
          <motion.div aria-hidden="true" style={still ? undefined : { y }} className="absolute left-1/2 top-[-40px] w-[min(94%,820px)] sm:top-[-110px] -translate-x-1/2 opacity-80 blur-[26px] sm:opacity-55 sm:blur-[52px]"><Arch /></motion.div>
          <h2 className="relative text-[clamp(30px,4vw,52px)] font-medium leading-[1.08] tracking-[-.048em]">{text('Take back control', 'Reprenez la main')}<span className="block text-[rgba(255,255,255,.66)]">{text('of your money.', 'sur votre argent.')}</span></h2>
          <Link to="/signup" className={`${yellow} relative mt-8`}>{text('Create my account', 'Créer mon compte')}<ArrowRight size={18} strokeWidth={2.3} aria-hidden="true" /></Link>
          <p className="relative mt-4 text-[15px] text-[rgba(255,255,255,.72)]">{text('From €4.99 per month', 'À partir de 4,99 € par mois')}</p>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const { text } = useText()
  const groups = [
    { title: 'Banana Sub', links: [['/signup', text('Create an account', 'Créer un compte')], ['/login', text('Log in', 'Connexion')], ['/help', text('Help center', 'Centre d’aide')]] },
    { title: text('Your contract', 'Votre contrat'), links: [['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')]] },
    { title: text('Legal', 'Informations légales'), links: [['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/privacy', text('Privacy', 'Confidentialité')], ['/legal-notice', text('Legal notice', 'Mentions légales')]] },
  ]
  return (
    <footer className="border-t border-[rgba(255,255,255,.09)]">
      <div className={`${shell} flex flex-wrap justify-between gap-x-16 gap-y-8 py-10`}>
        <div className="flex flex-col items-start gap-2"><Wordmark /><LanguageSwitch /></div>
        <div className="grid grid-cols-2 gap-x-14 gap-y-7 sm:grid-cols-3">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="text-[14.5px] font-medium">{group.title}</p>
              <ul className="m-0 mt-1.5 list-none p-0">{group.links.map(([to, label]) => <li key={to}><Link to={to!} className={`inline-flex min-h-9 items-center text-[14.5px] transition-colors hover:text-[#ffffff] max-sm:min-h-11 ${grey}`}>{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  )
}
