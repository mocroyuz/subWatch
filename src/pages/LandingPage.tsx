import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { BananaLight } from '../components/landing/BananaLight'
import { BANANA_GLOW } from '../components/auth/AuthHeroPanel'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'
import { plans, plansFr } from '../data/mock'
import { formatMoney } from '../lib/pro'

/** One look for every visitor, whatever theme they use in the app: these colours are not theme tokens. */
const INK = '#111110'
const PAPER = '#f4f4f1'
const shell = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8'
const button = 'inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[16px] font-semibold transition-colors duration-300'
const solid = `${button} bg-[#f4f4f1] text-[#111110] hover:bg-[#ffffff]`
const outline = `${button} shadow-[inset_0_0_0_1px_rgba(244,244,241,.22)] hover:bg-[rgba(244,244,241,.09)]`
const yellow = `${button} bg-[#f7d11e] text-[#111110] hover:bg-[#ffe04d]`
const display = 'font-medium tracking-[-.05em] text-balance'
const soft = 'text-[#a6a6a0]'
/** A dark sheet of glass: a hairline, and light caught on its upper edge. */
const glass = 'bg-[linear-gradient(180deg,rgba(38,38,35,.86),rgba(14,14,13,.9))] shadow-[inset_0_0_0_1px_rgba(244,244,241,.11),inset_0_1px_0_rgba(244,244,241,.14),0_50px_80px_-40px_rgba(0,0,0,.95)] backdrop-blur-xl'
const EASE = [.22, 1, .36, 1] as const

export function LandingPage() {
  const still = useReducedMotion() ?? false
  useSmoothScroll(!still)

  useEffect(() => {
    // The app may be in its light theme: the window around this page stays black.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    document.body.style.setProperty('background', '#000000', 'important')
    root.style.colorScheme = root.dataset.theme = 'dark'
    return () => { document.body.style.removeProperty('background'); root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])

  return (
    <div className="overflow-x-clip bg-[#000000] text-[#f4f4f1] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#f7d11e]">
      <Header />
      <main>
        <Hero still={still} />
        <Services still={still} />
        <Statement still={still} />
        <Tour still={still} />
        <Promises still={still} />
        <Pricing />
        <Questions />
      </main>
      <Closing still={still} />
    </div>
  )
}

/** Wheel and trackpad scrolling with a soft landing. Touch screens keep their own, which is already smooth. */
function useSmoothScroll(on: boolean) {
  useEffect(() => {
    if (!on) return
    const lenis = new Lenis({ autoRaf: true, lerp: .1, anchors: true })
    return () => lenis.destroy()
  }, [on])
}

/** Rises into place once, when it is reached. */
function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion()
  return (
    <motion.div className={className} initial={still ? false : { opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: .9, delay, ease: EASE }}>{children}</motion.div>
  )
}

function Screen({ name, width, height, alt, eager, className = '' }: { name: string; width: number; height: number; alt: string; eager?: boolean; className?: string }) {
  const { language } = useLanguage()
  return <img src={`/screens/${name}-${language}.webp`} width={width} height={height} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" draggable={false} className={`block h-auto w-full ${className}`} />
}

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  return (
    <div role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'} className="flex text-[14.5px] font-semibold">
      {(['fr', 'en'] as const).map((id) => (
        <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)}
          className={`h-11 min-w-10 rounded-full px-2 transition-opacity ${language === id ? '' : 'opacity-50 hover:opacity-100'}`}>{id.toUpperCase()}</button>
      ))}
    </div>
  )
}

function Header() {
  const { text } = useText()
  const { scrollY } = useScroll()
  const [compact, setCompact] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setCompact(y > 40))
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div className={`mx-auto flex items-center justify-between gap-4 rounded-full py-2 pl-4 pr-2 transition-[max-width,background-color,box-shadow] duration-700 ease-[cubic-bezier(.22,1,.36,1)] sm:pl-5 ${compact ? 'max-w-[900px] bg-[rgba(20,20,18,.78)] shadow-[inset_0_0_0_1px_rgba(244,244,241,.12)] backdrop-blur-xl' : 'max-w-[1240px]'}`}>
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Banana Sub">
          <img src="/banana_logo.png" alt="" width={46} height={28} draggable={false} className="h-7 w-auto" />
          <span className="text-[16.5px] font-semibold tracking-[-.03em] max-[430px]:hidden">Banana Sub</span>
        </Link>
        <nav aria-label={text('Page sections', 'Sections de la page')} className="hidden items-center gap-7 text-[15px] font-medium md:flex">
          {[['#product', text('Product', 'Produit')], ['#pricing', text('Pricing', 'Tarifs')], ['#questions', text('Questions', 'Questions')]].map(([href, label]) => <a key={href} href={href} className="flex h-11 items-center opacity-70 transition-opacity hover:opacity-100">{label}</a>)}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <span className={compact ? 'hidden' : 'hidden sm:block'}><LanguageSwitch /></span>
          <Link to="/login" className="flex h-11 items-center px-3 text-[15px] font-semibold opacity-75 transition-opacity hover:opacity-100">{text('Log in', 'Connexion')}</Link>
          <Link to="/signup" className={`${solid} !h-11 !px-5 !text-[15px]`}>{text('Get started', 'Commencer')}</Link>
        </div>
      </div>
    </header>
  )
}

/** Example figures: the same eight subscriptions as in the pictures further down. */
const PAYMENTS = [{ name: 'iCloud+', amount: 2.99, days: 2 }, { name: 'Netflix', amount: 14.99, days: 4 }, { name: 'Claude Pro', amount: 21.6, days: 6 }]

/** The banana of light holds the cards. It opens wider as the page scrolls, and the cards drift apart. */
function Hero({ still }: { still: boolean }) {
  const { language, text } = useText()
  const section = useRef<HTMLElement>(null)
  const bowl = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] })
  const eased = useSpring(scrollYProgress, { stiffness: 110, damping: 30, mass: .4 })
  const amount = useTransform(eased, [0, .75], [.46, .84])
  const main = useTransform(eased, [0, 1], [0, -90])
  const near = useTransform(eased, [0, 1], [0, -230])
  const far = useTransform(eased, [0, 1], [0, -150])
  const words = useTransform(eased, [0, .55], [1, .25])
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const inDays = (days: number) => text(`in ${days} days`, `dans ${days} jours`)
  const card = 'rounded-[24px] p-5 text-left'
  // The day before the example Netflix payment, so the card never shows a date gone by.
  const lastDay = new Date(Date.now() + 3 * 86_400_000).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })
  return (
    <section ref={section} className="relative isolate pt-32 sm:pt-40">
      <BananaLight around={bowl} amount={amount} />
      <motion.div style={still ? undefined : { opacity: words }} className={`${shell} text-center`}>
        <Rise><h1 className={`${display} mx-auto max-w-[19ch] text-[clamp(42px,6.4vw,88px)] leading-[1]`}>{text('All your subscriptions, under control', 'Tous vos abonnements, sous contrôle')}</h1></Rise>
        <Rise delay={.08}><p className={`${soft} mx-auto mt-6 max-w-[52ch] text-[17px] leading-7 sm:text-[19px] sm:leading-8`}>{text('Banana Sub shows what you pay, warns you before each payment and helps you cancel what you no longer use.', 'Banana Sub vous montre ce que vous payez, vous prévient avant chaque paiement et vous aide à résilier ce qui ne sert plus.')}</p></Rise>
        <Rise delay={.16} className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/signup" className={solid}>{text('Create my account', 'Créer mon compte')}</Link>
          <a href="#product" className={outline}>{text('See the app', 'Voir l’app')}</a>
        </Rise>
      </motion.div>

      <div role="img" aria-label={text('Example: €98.15 this month, next payments, €602.64 of possible savings a year', 'Exemple : 98,15 € ce mois-ci, les prochains paiements, 602,64 € d’économies possibles par an')} className="relative mx-auto mt-10 h-[500px] w-full max-w-[1120px] sm:mt-6 sm:h-[680px]">
        {/* The light curls around this square, whose upper part is behind the title. */}
        <div ref={bowl} className="absolute bottom-[70px] left-1/2 aspect-square w-[min(112vw,470px)] -translate-x-1/2 sm:bottom-[110px] sm:w-[min(92vw,820px)]" />
        <motion.div style={still ? undefined : { y: main }} className="absolute inset-x-0 top-4 mx-auto w-[min(76vw,370px)] sm:top-10">
          <Rise delay={.3} className={`${glass} ${card} sm:p-6`}>
            <p className={`${soft} text-[15px]`}>{text('This month', 'Ce mois-ci')}</p>
            <p className="mt-1.5 text-[42px] font-medium leading-none tracking-[-.05em] sm:text-[50px]">{euros(98.15)}</p>
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-[rgba(244,244,241,.14)]"><div className="h-full w-[60%] rounded-full bg-[#f7d11e]" /></div>
            <p className={`${soft} mt-2.5 flex justify-between text-[13.5px]`}><span>{text(`${euros(58.57)} paid`, `${euros(58.57)} réglés`)}</span><span>{text(`${euros(39.58)} to come`, `${euros(39.58)} à venir`)}</span></p>
            <div className="mt-4 grid gap-1 border-t border-[rgba(244,244,241,.1)] pt-3">
              {PAYMENTS.map((item) => (
                <div key={item.name} className="flex items-center gap-3 py-1.5">
                  <SubscriptionLogo name={item.name} className="!h-9 !w-9 !rounded-[11px]" />
                  <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium leading-5">{item.name}</span><span className={`${soft} block text-[13px] leading-4`}>{inDays(item.days)}</span></span>
                  <span className="text-[15px] font-medium">{euros(item.amount)}</span>
                </div>
              ))}
            </div>
          </Rise>
        </motion.div>
        <motion.div style={still ? undefined : { y: near }} className="absolute left-4 top-[200px] hidden w-[250px] md:block lg:left-0">
          <Rise delay={.42} className={`${glass} ${card}`}>
            <p className={`${soft} text-[14.5px]`}>{text('Cancel Netflix by', 'Résilier Netflix avant le')}</p>
            <p className="mt-1.5 text-[25px] font-medium leading-tight tracking-[-.035em]">{lastDay}</p>
            <p className={`${soft} mt-3 flex items-center gap-2 text-[14px]`}><Check size={16} strokeWidth={2.4} aria-hidden="true" className="text-[#f7d11e]" />{text('3 steps, official page', '3 étapes, page officielle')}</p>
          </Rise>
        </motion.div>
        <motion.div style={still ? undefined : { y: far }} className="absolute right-4 top-[110px] hidden w-[270px] md:block lg:right-0">
          <Rise delay={.5} className={`${glass} ${card}`}>
            <p className={`${soft} text-[14.5px]`}>{text('Possible savings', 'Économies possibles')}</p>
            <p className="mt-1.5 text-[34px] font-medium leading-none tracking-[-.045em] text-[#f7d11e]">{euros(602.64)}</p>
            <p className={`${soft} mt-3 text-[14px]`}>{text('per year, on 8 subscriptions', 'par an, sur 8 abonnements')}</p>
          </Rise>
        </motion.div>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-[linear-gradient(transparent,#000000)]" />
    </section>
  )
}

/** The sentence is read at the pace of the scroll. */
function Statement({ still }: { still: boolean }) {
  const { text } = useText()
  const block = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({ target: block, offset: ['start 82%', 'end 45%'] })
  const words = text('A €12 subscription is easy to forget. Eight of them take more than €1,100 a year from your account.', 'Un abonnement à 12 €, on l’oublie. Huit, c’est plus de 1 100 € par an qui quittent votre compte.').split(' ')
  return (
    <section className={`${shell} py-32 sm:py-52`}>
      <p ref={block} className={`${display} mx-auto max-w-[19ch] text-[clamp(34px,5.6vw,72px)] leading-[1.08]`}>
        {words.map((word, index) => <Word key={`${word}-${index}`} progress={scrollYProgress} from={index / words.length} to={(index + 1.6) / words.length} still={still}>{word}</Word>)}
      </p>
    </section>
  )
}

function Word({ children, progress, from, to, still }: { children: string; progress: MotionValue<number>; from: number; to: number; still: boolean }) {
  const opacity = useTransform(progress, [from, Math.min(1, to)], [.16, 1])
  return <><motion.span style={still ? undefined : { opacity }}>{children}</motion.span>{' '}</>
}

/** On a wide screen the app stays in view and changes with the text. On a phone each text has its own picture. */
function Tour({ still }: { still: boolean }) {
  const { text } = useText()
  const list = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: list, offset: ['start center', 'end center'] })
  const [active, setActive] = useState(0)
  const steps = [
    { id: 'subscriptions', title: text('See everything you pay', 'Voyez tout ce que vous payez'), body: text('Add a service in a few seconds: a name, a price, a date. The total for the month is up to date, with what is paid and what is still to come.', 'Ajoutez un service en quelques secondes : un nom, un prix, une date. Le total du mois est à jour, avec ce qui est réglé et ce qui reste à venir.') },
    { id: 'savings', title: text('Pay less for the same thing', 'Payez moins pour la même chose'), body: text('Your prices are compared with public offers in France. You see the saving over a year, and what changes, before you decide.', 'Vos prix sont comparés aux offres publiques en France. Vous voyez l’économie sur un an, et ce qui change, avant de décider.') },
    { id: 'cancel', title: text('Cancel without getting lost', 'Résiliez sans vous perdre'), body: text('The last day to act, the steps in order and the official page. 24 common services have their own guide.', 'Le dernier jour pour agir, les étapes dans l’ordre et la page officielle. 24 services courants ont leur propre guide.') },
    { id: 'analytics', title: text('Know where your money goes', 'Sachez où part votre argent'), body: text('Each subscription, its share of your spending and the next payments. Export everything to a spreadsheet when you want.', 'Chaque abonnement, sa part dans vos dépenses et les prochains paiements. Exportez tout vers un tableur quand vous voulez.') },
  ]
  useMotionValueEvent(scrollYProgress, 'change', (value) => setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(value * steps.length)))))
  return (
    <section id="product">
      <div className={`${shell} grid gap-x-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <div ref={list} className="py-16 lg:py-0">
          {steps.map((step, index) => (
            <article key={step.id} className="flex flex-col justify-center py-10 lg:min-h-[86vh] lg:py-0">
              <div className={`transition-opacity duration-500 ${index === active || still ? '' : 'lg:opacity-30'}`}>
                <h2 className={`${display} max-w-[12ch] text-[clamp(34px,4.3vw,58px)] leading-[1.02]`}>{step.title}</h2>
                <p className={`${soft} mt-6 max-w-[42ch] text-[18px] leading-8`}>{step.body}</p>
              </div>
              <Rise className="mt-8 overflow-hidden rounded-[18px] shadow-[0_0_0_1px_rgba(244,244,241,.13)] lg:hidden"><Screen name={step.id} width={1360} height={1020} alt="" /></Rise>
            </article>
          ))}
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-0 isolate flex h-screen items-center">
            <div aria-hidden="true" className="absolute inset-[4%_-12%] -z-10 bg-[radial-gradient(closest-side,rgba(247,190,20,.3),transparent)]" />
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[26px] bg-[#000000] shadow-[0_0_0_1px_rgba(244,244,241,.14),0_0_0_9px_rgba(244,244,241,.05)]">
              {steps.map((step, index) => (
                <motion.div key={step.id} aria-hidden={index !== active} className="absolute inset-0" initial={false}
                  animate={{ clipPath: index <= active ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)', scale: index < active ? .96 : 1 }} transition={still ? { duration: 0 } : { duration: .95, ease: [.65, 0, .35, 1] }}>
                  <Screen name={step.id} width={1360} height={1020} alt={step.title} eager={index < 2} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const FIRST = ['Netflix', 'Spotify', 'Disney+', 'YouTube Premium', 'iCloud+', 'Notion', 'Basic-Fit', 'Crunchyroll', 'Dropbox', 'Audible']
const SECOND = ['ChatGPT Plus', 'Deezer', 'Amazon Prime', 'Adobe Creative Cloud', 'Claude Pro', 'Canva Pro', 'PlayStation Plus', 'Google One', 'Fitness Park', 'Xbox Game Pass']

/** Two rows that slide against each other with the scroll. */
function Services({ still }: { still: boolean }) {
  const { text } = useText()
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] })
  const eased = useSpring(scrollYProgress, { stiffness: 90, damping: 28, mass: .5 })
  const left = useTransform(eased, [0, 1], ['0%', '-32%'])
  const right = useTransform(eased, [0, 1], ['-32%', '0%'])
  return (
    <section ref={section} className="overflow-hidden pb-16 pt-24 sm:pb-24 sm:pt-32">
      <div className={`${shell} mb-14 sm:mb-20`}>
        <Rise><h2 className={`${display} max-w-[15ch] text-[clamp(34px,5.4vw,72px)] leading-[1.02]`}>{text('Works with everything you pay regularly', 'Pour tout ce que vous payez régulièrement')}</h2></Rise>
        <Rise delay={.08}><p className={`${soft} mt-6 max-w-[50ch] text-[18px] leading-8`}>{text('Streaming, storage, gym, rent or insurance. If it comes back, you can follow it.', 'Streaming, stockage, salle de sport, loyer ou assurance. Si ça revient, vous pouvez le suivre.')}</p></Rise>
      </div>
      {[[FIRST, left], [SECOND, right]].map(([names, x], index) => (
        <motion.ul key={index} style={still ? undefined : { x: x as MotionValue<string> }} className={`m-0 mb-4 flex w-max list-none gap-4 p-0 pl-5 sm:mb-5 sm:gap-5 ${still ? 'max-w-full flex-wrap' : ''}`}>
          {(names as string[]).map((name) => (
            <li key={name} className="flex items-center gap-4 rounded-full bg-[linear-gradient(180deg,#1b1b19,#0d0d0c)] py-3 pl-3 pr-7 shadow-[inset_0_0_0_1px_rgba(244,244,241,.1),inset_0_1px_0_rgba(244,244,241,.12)] sm:py-3.5 sm:pl-3.5 sm:pr-9">
              <SubscriptionLogo name={name} className="!h-12 !w-12 !rounded-full sm:!h-14 sm:!w-14" />
              <span className="whitespace-nowrap text-[19px] font-medium tracking-[-.03em] sm:text-[23px]">{name}</span>
            </li>
          ))}
        </motion.ul>
      ))}
    </section>
  )
}

/** Three cards that settle on top of one another. */
function Promises({ still }: { still: boolean }) {
  const { text } = useText()
  const deck = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: deck, offset: ['start start', 'end end'] })
  const cards = [
    { title: text('No access to your bank', 'Aucun accès à votre banque'), body: text('You type in your subscriptions, or drop a statement. The file is read on your device, and you choose what is kept.', 'Vous saisissez vos abonnements, ou vous déposez un relevé. Le fichier est lu sur votre appareil, et vous choisissez ce qui est gardé.'), style: { background: BANANA_GLOW, color: INK } },
    { title: text('You decide, always', 'C’est vous qui décidez'), body: text('Banana Sub never cancels, pays or changes anything for you. It gives you the date, the steps and the right page.', 'Banana Sub ne résilie, ne paie et ne change rien à votre place. Il vous donne la date, les étapes et la bonne page.'), style: { background: '#191917', color: PAPER } },
    { title: text('Your data leaves with you', 'Vos données partent avec vous'), body: text('Export everything whenever you like. Delete your account yourself, in Settings, without writing to anyone.', 'Exportez tout quand vous voulez. Supprimez votre compte vous-même, dans les paramètres, sans écrire à personne.'), style: { background: PAPER, color: INK } },
  ]
  return (
    <section ref={deck} className="px-3 sm:px-5">
      {cards.map((card, index) => <PromiseCard key={card.title} index={index} count={cards.length} progress={scrollYProgress} still={still} {...card} />)}
    </section>
  )
}

function PromiseCard({ index, count, progress, still, title, body, style }: { index: number; count: number; progress: MotionValue<number>; still: boolean; title: string; body: string; style: { background: string; color: string } }) {
  const scale = useTransform(progress, [index / count, 1], [1, 1 - (count - 1 - index) * .045])
  return (
    <div className="sticky mb-5" style={{ top: `calc(84px + ${index * 18}px)` }}>
      <motion.article style={still ? style : { ...style, scale }} className="mx-auto flex min-h-[min(54vh,620px)] sm:min-h-[min(68vh,620px)] max-w-[1240px] origin-top flex-col justify-between gap-16 rounded-[28px] p-7 sm:rounded-[36px] sm:p-14">
        <h2 className={`${display} max-w-[12ch] text-[clamp(38px,7vw,92px)] leading-[.98]`}>{title}</h2>
        <p className="max-w-[46ch] text-[18px] leading-8 opacity-85 sm:self-end sm:text-[20px]">{body}</p>
      </motion.article>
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
    <section id="pricing" className={`${shell} pb-24 pt-32 sm:pb-36 sm:pt-48`}>
      <Rise className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <h2 className={`${display} text-[clamp(38px,6.4vw,84px)] leading-[.98]`}>{text('Simple prices, no commitment', 'Des prix simples, sans engagement')}</h2>
        <p className={`${soft} max-w-[44ch] text-[18px] leading-8`}>{text('Paid monthly. Change or cancel in Settings: you keep your access until the end of the month already paid.', 'Paiement chaque mois. Changez ou annulez dans les paramètres : vous gardez l’accès jusqu’à la fin du mois déjà payé.')}</p>
      </Rise>
      <div className="mt-14 grid gap-4 lg:grid-cols-3">
        {offers.map((offer, index) => {
          const main = offer.id === 'premium'
          return (
            <Rise key={offer.id} delay={index * .08} className="flex">
              <article className={`flex w-full flex-col rounded-[28px] p-7 sm:p-9 ${main ? 'bg-[#11110f] [background-image:radial-gradient(130%_58%_at_50%_0%,rgba(247,196,24,.42),transparent)] shadow-[inset_0_0_0_1.5px_rgba(247,209,30,.75)]' : 'bg-[#0e0e0d] shadow-[inset_0_0_0_1px_rgba(244,244,241,.12)]'}`}>
                <h3 className="text-[21px] font-medium tracking-[-.03em]">{offer.name}</h3>
                <p className="mt-7 text-[56px] font-medium leading-none tracking-[-.06em]">{offer.from && <span className="mr-2 text-[17px] font-medium tracking-normal opacity-65">{text('from', 'dès')}</span>}{formatMoney(offer.price, 'EUR', language)}</p>
                <p className="mt-2.5 text-[16px] opacity-65">{text('per month', 'par mois')}</p>
                <ul className="m-0 mb-10 mt-9 grid list-none gap-3.5 p-0">
                  {offer.features.map((feature) => <li key={feature} className="flex gap-3 text-[16px] leading-6"><Check size={18} strokeWidth={2.2} aria-hidden="true" className={`mt-[3px] shrink-0 text-[#f7d11e]`} />{feature}</li>)}
                </ul>
                <Link to="/signup" className={`mt-auto ${main ? yellow : outline}`}>{text(`Choose ${offer.name}`, `Choisir ${offer.name}`)}</Link>
              </article>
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
    [text('Do you cancel my subscriptions for me?', 'Résiliez-vous mes abonnements à ma place ?'), text('No. We show you the official page, the steps and the last day to act. You keep control of your accounts.', 'Non. Nous vous donnons la page officielle, les étapes et le dernier jour pour agir. Vous gardez la main sur vos comptes.')],
    [text('What if I am still charged after cancelling?', 'Et si je suis encore prélevé après avoir résilié ?'), text('Import your next bank statement: the app checks that the payment has stopped. If not, it prepares a claim letter with the dates and amounts.', 'Importez votre relevé suivant : l’app vérifie que le prélèvement a cessé. Sinon, elle prépare une réclamation avec les dates et les montants.')],
    [text('Can I use it on my phone?', 'Puis-je l’utiliser sur mon téléphone ?'), text('Yes. The site adapts to your phone, and you can add it to your home screen like an app.', 'Oui. Le site s’adapte à votre téléphone, et vous pouvez l’ajouter à l’écran d’accueil comme une application.')],
  ]
  return (
    <section id="questions" className={`${shell} pb-28 sm:pb-44`}>
      <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Rise>
          <h2 className={`${display} text-[clamp(34px,4.6vw,60px)] leading-[1.02]`}>{text('Before you start', 'Avant de commencer')}</h2>
          <Link to="/help" className={`${soft} mt-5 inline-flex min-h-11 items-center gap-2 text-[17px] font-semibold transition-colors hover:text-[#f4f4f1]`}>{text('Help center', 'Centre d’aide')}<ArrowRight size={18} aria-hidden="true" /></Link>
        </Rise>
        <div className="border-t border-[rgba(244,244,241,.18)]">
          {list.map(([question, answer]) => <Question key={question} question={question!} answer={answer!} />)}
        </div>
      </div>
    </section>
  )
}

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-[rgba(244,244,241,.18)]">
      <h3><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[80px] w-full items-center justify-between gap-6 py-5 text-left text-[20px] font-medium tracking-[-.03em] sm:text-[22px]">{question}<Plus size={22} aria-hidden="true" className={`shrink-0 transition-transform duration-500 ${open ? 'rotate-45' : ''}`} /></button></h3>
      <div inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><p className={`${soft} max-w-[58ch] pb-7 text-[18px] leading-8`}>{answer}</p></div>
      </div>
    </div>
  )
}

/** The last panel opens to the edges of the window. */
function Closing({ still }: { still: boolean }) {
  const { text } = useText()
  const panel = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: panel, offset: ['start end', 'start 25%'] })
  const eased = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: .4 })
  const clipPath = useTransform(eased, [0, 1], ['inset(0% 7% 0% 7% round 48px 48px 0px 0px)', 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)'])
  const links = [
    ['/help', text('Help', 'Aide')], ['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/privacy', text('Privacy', 'Confidentialité')],
    ['/legal-notice', text('Legal notice', 'Mentions légales')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')],
  ]
  return (
    <motion.footer ref={panel} style={{ background: BANANA_GLOW, color: INK, ...(still ? {} : { clipPath }) }} className="[&_:focus-visible]:outline-[#111110]">
      <div className={`${shell} flex min-h-[92vh] flex-col justify-between gap-24 pb-8 pt-28 sm:pt-40`}>
        <div className="text-center">
          <Rise><h2 className={`${display} mx-auto max-w-[13ch] text-[clamp(44px,8.6vw,116px)] leading-[.95]`}>{text('Take back control of your money', 'Reprenez la main sur votre argent')}</h2></Rise>
          <Rise delay={.1} className="mt-11 flex flex-wrap justify-center gap-3">
            <Link to="/signup" className={`${button} bg-[#111110] text-[#f4f4f1] hover:bg-[#33332f]`}>{text('Create my account', 'Créer mon compte')}</Link>
            <Link to="/login" className={`${button} shadow-[inset_0_0_0_1px_rgba(17,17,16,.35)] hover:bg-[rgba(17,17,16,.08)]`}>{text('Log in', 'Se connecter')}</Link>
          </Rise>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-[rgba(17,17,16,.22)] pt-6">
          <nav aria-label={text('Legal and help', 'Aide et informations légales')} className="flex flex-wrap gap-x-6">
            {links.map(([to, label]) => <Link key={to} to={to!} className="inline-flex min-h-11 items-center text-[15px] opacity-80 transition-opacity hover:opacity-100">{label}</Link>)}
          </nav>
          <LanguageSwitch />
        </div>
      </div>
    </motion.footer>
  )
}
