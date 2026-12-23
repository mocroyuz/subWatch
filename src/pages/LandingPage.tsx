import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Check, FileText, Hand, Landmark, PackageOpen, Plus } from 'lucide-react'
import { Banana } from '../components/landing/Banana'
import { useLens, usePointerLight } from '../components/landing/glass'
import '../components/landing/glass.css'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'
import { plans, plansFr } from '../data/mock'
import { formatMoney } from '../lib/pro'

const shell = 'mx-auto w-full max-w-[1140px] px-5 sm:px-8'
const heading = 'text-[clamp(27px,2.9vw,38px)] font-medium leading-[1.12] tracking-[-.04em] text-balance'
const body = 'text-[16px] leading-[1.6] text-[var(--soft)] text-pretty'
const small = 'text-[13px] leading-[1.45] text-[var(--dim)]'
const EASE = [.22, 1, .36, 1] as const
const onceSeen = { once: true, margin: '0px 0px -10% 0px' }

/** Example payments, the same everywhere on the page. */
const PAYMENTS = [
  { name: 'iCloud+', amount: 2.99, days: 2, past: 1 }, { name: 'Netflix', amount: 14.99, days: 4, past: 1 },
  { name: 'Claude Pro', amount: 21.6, days: 6, past: .74 }, { name: 'Spotify', amount: 12.14, days: 9, past: 1 }, { name: 'Dropbox', amount: 11.99, days: 12, past: .9 },
]
const DAY = 86_400_000

export function LandingPage() {
  const still = useReducedMotion() ?? false
  const page = useRef<HTMLDivElement>(null)
  const heroSpot = useRef<HTMLDivElement>(null), tourSpot = useRef<HTMLDivElement>(null), endSpot = useRef<HTMLDivElement>(null)
  const tour = useRef<HTMLElement>(null)
  useSmoothScroll(!still)
  usePointerLight(page)

  useEffect(() => {
    // The app may be in its light theme: the window around this page stays black.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    document.body.style.setProperty('background', '#020202', 'important')
    root.style.colorScheme = root.dataset.theme = 'dark'
    return () => { document.body.style.removeProperty('background'); root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])

  return (
    <div ref={page} className="lg relative overflow-x-clip antialiased">
      <div aria-hidden="true" className="lg-room" />
      <Banana hero={heroSpot} tour={tourSpot} end={endSpot} section={tour} still={still} />
      <Header />
      <main>
        <Hero spot={heroSpot} still={still} />
        <Services />
        <Tour section={tour} spot={tourSpot} still={still} />
        <Estimate />
        <Features still={still} />
        <Trust />
        <Pricing />
        <Questions />
        <Closing spot={endSpot} />
      </main>
      <Footer />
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

/** Settles into place once, when it is reached. The fade is on the element itself: a fading parent would switch the glass off. */
function Rise({ children, delay = 0, from = 22, className, style }: { children: ReactNode; delay?: number; from?: number; className?: string; style?: CSSProperties }) {
  const still = useReducedMotion()
  return <motion.div className={className} style={style} initial={still ? false : { opacity: 0, y: from }} whileInView={{ opacity: 1, y: 0 }} viewport={onceSeen} transition={{ duration: .8, delay, ease: EASE }}>{children}</motion.div>
}

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  return (
    <div role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'} className="flex text-[14px] font-medium">
      {(['fr', 'en'] as const).map((id) => (
        <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)}
          className={`h-11 min-w-9 rounded-full px-1.5 transition-colors ${language === id ? '' : 'text-[var(--dim)] hover:text-[#ffffff]'}`}>{id.toUpperCase()}</button>
      ))}
    </div>
  )
}

function Wordmark({ short }: { short?: boolean }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Banana Sub">
      <img src="/banana_logo.png" alt="" width={39} height={24} draggable={false} className="h-6 w-auto" />
      <span className={`text-[15.5px] font-semibold tracking-[-.025em] ${short ? 'max-[419px]:hidden' : ''}`}>Banana Sub</span>
    </Link>
  )
}

/** A bar of glass: what passes underneath bends at its edge. */
function Header() {
  const { text } = useText()
  const bar = useRef<HTMLDivElement>(null)
  useLens(bar, { edge: 15, bend: 22, blur: 7, dim: .5 })
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div ref={bar} className="g g-live mx-auto flex max-w-[940px] items-center justify-between gap-2 !rounded-full py-1.5 pl-4 pr-1.5 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Wordmark short />
        <nav aria-label={text('Page sections', 'Sections de la page')} className="hidden items-center gap-7 text-[14.5px] font-medium md:flex">
          {[['#product', text('Product', 'Produit')], ['#pricing', text('Pricing', 'Tarifs')], ['#questions', text('Questions', 'Questions')]].map(([href, label]) => <a key={href} href={href} className="flex h-11 items-center text-[var(--soft)] transition-colors hover:text-[#ffffff]">{label}</a>)}
        </nav>
        <div className="flex items-center gap-1 justify-self-end">
          <span className="mr-1 hidden lg:block"><LanguageSwitch /></span>
          <Link to="/login" className="flex h-11 items-center px-2 text-[14.5px] font-medium text-[var(--soft)] transition-colors hover:text-[#ffffff] sm:px-3">{text('Log in', 'Connexion')}</Link>
          <Link to="/signup" className="b b-milk b-small">{text('Get started', 'Commencer')}</Link>
        </div>
      </div>
    </header>
  )
}

/** Moves a sheet with the mouse and the scroll: the closer it is, the more it moves. */
function Depth({ children, pointer, scroll, near, tilt = 3, className }: { children: ReactNode; pointer: { x: MotionValue<number>; y: MotionValue<number> }; scroll: MotionValue<number>; near: number; tilt?: number; className: string }) {
  const x = useTransform(pointer.x, (value) => value * near)
  const y = useTransform([pointer.y, scroll], ([v, s]: number[]) => v! * near * .7 - s! * near * 7)
  const rotateY = useTransform(pointer.x, (value) => value * tilt)
  const rotateX = useTransform(pointer.y, (value) => value * -tilt)
  return <motion.div style={{ x, y, rotateX, rotateY, transformPerspective: 1100 }} className={className}>{children}</motion.div>
}

/** One sheet behind the banana, two in front. */
function Hero({ spot, still }: { spot: RefObject<HTMLDivElement | null>; still: boolean }) {
  const { language, text } = useText()
  const section = useRef<HTMLElement>(null), total = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] })
  const px = useMotionValue(0), py = useMotionValue(0)
  const pointer = { x: useSpring(px, { stiffness: 70, damping: 18 }), y: useSpring(py, { stiffness: 70, damping: 18 }) }
  useLens(total, { edge: 26, bend: 46, blur: 5, dim: .72 })
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  // The day before the example Netflix payment, so the card never shows a date gone by.
  const lastDay = new Date(Date.now() + 3 * DAY).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })
  const sheet = (delay: number) => ({ initial: still ? false as const : { opacity: 0, y: 46, scale: .97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 1.1, delay, ease: EASE } })
  return (
    <section ref={section} onPointerMove={(event) => { if (!still && event.pointerType === 'mouse') { px.set(event.clientX / innerWidth * 2 - 1); py.set(event.clientY / innerHeight * 2 - 1) } }}
      className={`${shell} relative pt-32 lg:h-[max(640px,min(100svh,860px))] lg:pt-0`}>
      <div className="relative z-20 flex max-w-[460px] flex-col justify-center lg:h-full lg:pt-10">
        <Rise><h1 className="max-w-[9.4em] text-[clamp(38px,4.4vw,58px)] font-medium leading-[1.04] tracking-[-.05em] text-balance">{text('All your subscriptions, under control', 'Tous vos abonnements, sous contrôle')}</h1></Rise>
        <Rise delay={.08}><p className="mt-5 max-w-[37ch] text-[17px] lg:max-xl:max-w-[29ch] leading-[1.6] text-[var(--soft)] text-pretty">{text('Banana Sub shows what you pay, warns you before each payment and helps you cancel what you no longer use.', 'Banana Sub vous montre ce que vous payez, vous prévient avant chaque paiement et vous aide à résilier ce qui ne sert plus.')}</p></Rise>
        <div className="mt-8 flex flex-wrap gap-3">
          <Rise delay={.16}><Link to="/signup" className="b b-milk">{text('Create my account', 'Créer mon compte')}</Link></Rise>
          <Rise delay={.2}><a href="#product" className="b">{text('See the app', 'Voir l’app')}</a></Rise>
        </div>
      </div>

      <div className="relative mt-10 h-[430px] lg:absolute lg:inset-x-0 lg:top-[max(92px,calc(50%-265px))] lg:mt-0 lg:h-[560px]">
        <div ref={spot} aria-hidden="true" className="absolute left-[-3%] top-[6%] aspect-[10/7] w-[106%] sm:left-[10%] sm:w-[80%] lg:left-[34%] lg:top-3 lg:w-[64%]" />

        <Depth pointer={pointer} scroll={scrollYProgress} near={6} tilt={2} className="absolute left-[8%] top-0 z-0 w-[84%] lg:left-[54%] lg:w-[430px]">
          <motion.div {...sheet(.1)} className="g px-5 pb-5 pt-4" role="img" aria-label={text('Example calendar: five subscriptions, the time gone by and the next payment', 'Calendrier d’exemple : cinq abonnements, le temps écoulé et le prochain paiement')}>
            <p className={small}>{text('Calendar', 'Calendrier')}</p>
            <div className="mt-3 grid gap-3">
              {PAYMENTS.map((item) => (
                <div key={item.name} className="flex items-center gap-3">
                  <SubscriptionLogo name={item.name} className="!h-7 !w-7 !rounded-[8px]" />
                  <div className="w relative h-3 flex-1 rounded-full">
                    <span className="absolute inset-y-[2px] rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.26))]" style={{ left: `${(1 - item.past) * 56 + .5}%`, width: `${item.past * 56}%` }} />
                    <span className="absolute top-1/2 size-[9px] -translate-y-1/2 rounded-full bg-[var(--soft)] shadow-[0_1px_3px_rgba(0,0,0,.6)]" style={{ left: `${57 + item.days * 2.6}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </Depth>

        <Depth pointer={pointer} scroll={scrollYProgress} near={20} className="absolute bottom-0 right-[2%] z-20 w-[238px] sm:right-[10%] lg:bottom-[82px] lg:right-[2rem] lg:w-[272px]">
          <motion.div ref={total} {...sheet(.28)} className="g g-live p-5">
            <p className={`${small} !text-[var(--soft)]`}>{text('This month', 'Ce mois-ci')}</p>
            <p className="mt-0.5 text-[34px] font-medium leading-tight tracking-[-.045em]">{euros(98.15)}</p>
            <div className="w mt-3 h-3 rounded-full p-[2px]"><div className="h-full w-[60%] rounded-full bg-[linear-gradient(180deg,#ffe570,#eebf12)] shadow-[inset_0_1px_0_rgba(255,255,255,.6)]" /></div>
            <p className={`${small} mt-2.5 flex justify-between !text-[var(--soft)]`}><span>{text(`${euros(58.57)} paid`, `${euros(58.57)} réglés`)}</span><span>{text(`${euros(39.58)} to come`, `${euros(39.58)} à venir`)}</span></p>
          </motion.div>
        </Depth>

        <Depth pointer={pointer} scroll={scrollYProgress} near={30} className="absolute bottom-[-34px] left-[2%] z-20 hidden w-[236px] sm:block lg:bottom-[84px] lg:left-[43%]">
          <motion.div {...sheet(.4)} className="g g-live flex items-center gap-3 !rounded-[20px] p-3.5">
            <SubscriptionLogo name="Netflix" className="!h-10 !w-10 !rounded-[12px]" />
            <span><span className={`${small} block !text-[var(--soft)]`}>{text('Cancel Netflix by', 'Résilier Netflix avant le')}</span><span className="block text-[16.5px] font-medium tracking-[-.02em]">{lastDay}</span></span>
          </motion.div>
        </Depth>
      </div>
    </section>
  )
}

const SERVICES = ['Netflix', 'Spotify', 'Disney+', 'YouTube Premium', 'iCloud+', 'Notion', 'Deezer', 'Basic-Fit', 'Claude Pro', 'Dropbox', 'PlayStation Plus']

/** Words on the left, beads of glass on the right, over the banana as it passes. */
function Services() {
  const { text } = useText()
  return (
    <section className={`${shell} relative z-20 grid items-center gap-x-16 gap-y-8 pb-10 pt-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:py-16`}>
      <Rise>
        <h2 className={heading}>{text('If it comes back, you can follow it', 'Si ça revient, vous pouvez le suivre')}</h2>
        <p className={`${body} mt-3 max-w-[36ch]`}>{text('Streaming, storage, gym or rent.', 'Streaming, stockage, salle de sport ou loyer.')}</p>
      </Rise>
      <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0 lg:justify-end">
        {SERVICES.map((name) => (
          <li key={name} className="g g-live g-live-wide flex h-[52px] items-center gap-2.5 !rounded-full pl-2 pr-5">
            <SubscriptionLogo name={name} className="!h-9 !w-9 !rounded-full" />
            <span className="whitespace-nowrap text-[14.5px] font-medium">{name}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** On a wide screen the section holds still while the scroll goes through a deck of three sheets. On a phone they follow one another. */
function Tour({ section, spot, still }: { section: RefObject<HTMLElement | null>; spot: RefObject<HTMLDivElement | null>; still: boolean }) {
  const { text } = useText()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)
  const steps = [
    { title: text('Add your subscriptions', 'Ajoutez vos abonnements'), body: text('A name, a price, a date. The total for the month follows at once.', 'Un nom, un prix, une date. Le total du mois suit aussitôt.'), sheet: <AddSheet /> },
    { title: text('Compare the prices', 'Comparez les prix'), body: text('Your prices are set against public offers in France, over a full year.', 'Vos prix sont comparés aux offres publiques en France, sur une année entière.'), sheet: <SavingsSheet /> },
    { title: text('Cancel in time', 'Résiliez à temps'), body: text('The last day to act, the steps in order and the official page. 24 common services have their own guide.', 'Le dernier jour pour agir, les étapes dans l’ordre et la page officielle. 24 services courants ont leur propre guide.'), sheet: <CancelSheet /> },
  ]
  useMotionValueEvent(scrollYProgress, 'change', (value) => setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(value * steps.length)))))
  return (
    <section id="product" ref={section} className="relative pt-16 lg:h-[270vh] lg:pt-0">
      <div className="relative z-20 lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center lg:pt-10">
        <div className={`${shell} relative grid items-center gap-x-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}>
          <div className="relative z-20">
            <h2 className={heading}>{text('Three steps to take back control', 'Trois étapes pour reprendre la main')}</h2>
            <ol className="m-0 mt-8 grid list-none gap-10 p-0 lg:gap-1.5">
              {steps.map((step, index) => (
                <li key={index} className="lg-step rounded-[20px] transition-[background-color,box-shadow] duration-500 lg:-mx-5 lg:px-5 lg:py-4" data-active={index === active}>
                  <div className={`relative transition-opacity duration-500 ${index === active ? '' : 'lg:opacity-60'}`}>
                    <h3 className="text-[18px] font-medium tracking-[-.02em]">{step.title}</h3>
                    <p className="mt-1 text-[15.5px] leading-[1.55] text-[var(--soft)]">{step.body}</p>
                  </div>
                  <div className="g g-slab mt-5 lg:hidden"><div className="g-in p-5">{step.sheet}</div></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="hidden h-[448px] [perspective:1400px] lg:block">
            <div ref={spot} aria-hidden="true" className="absolute right-[-9%] top-[-25%] aspect-[10/7] w-[88%]" />
            <div className="relative z-20 h-full">
              {steps.map((step, index) => {
                const behind = index - active
                return (
                  <motion.div key={index} aria-hidden={behind !== 0} inert={behind !== 0} initial={false} style={{ zIndex: steps.length - index, transformOrigin: '50% 100%' }}
                    animate={behind < 0 ? { y: 90, scale: 1.04, rotateX: -14, opacity: 0 } : { y: behind * -56, scale: 1 - behind * .075, rotateX: 0, opacity: 1 - behind * .22 }}
                    transition={still ? { duration: 0 } : { duration: .85, ease: EASE }} className="g g-live g-slab absolute inset-0">
                    <div className="g-in h-full p-7"><div className={`h-full transition-opacity duration-500 ${behind === 0 ? '' : 'opacity-0'}`}>{step.sheet}</div></div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function AddSheet() {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const next = new Date(Date.now() + 4 * DAY).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })
  return (
    <div className="flex h-full flex-col">
      <p className="text-[18px] font-medium tracking-[-.02em]">{text('New subscription', 'Nouvel abonnement')}</p>
      <dl className="m-0 mt-5 grid gap-3 sm:grid-cols-2">
        {[[text('Name', 'Nom'), 'Netflix'], [text('Amount', 'Montant'), euros(14.99)], [text('Frequency', 'Fréquence'), text('Monthly', 'Par mois')], [text('Next payment', 'Prochain paiement'), next]].map(([label, value], index) => (
          <div key={label}>
            <dt className={small}>{label}</dt>
            <dd className="w m-0 mt-1.5 flex h-12 items-center gap-2.5 rounded-[14px] px-3.5 text-[15.5px] font-medium">{index === 0 && <SubscriptionLogo name="Netflix" className="!h-7 !w-7 !rounded-[8px]" />}{value}</dd>
          </div>
        ))}
      </dl>
      <div className="p mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[18px] px-5 py-4 lg:mt-auto">
        <div><p className={small}>{text('This month', 'Ce mois-ci')}</p><p className="text-[28px] font-medium leading-tight tracking-[-.04em]">{euros(98.15)}</p></div>
        <p className="text-right text-[14px] leading-[1.5] text-[var(--soft)]">{text(`${euros(58.57)} paid`, `${euros(58.57)} réglés`)}<br />{text(`${euros(39.58)} to come`, `${euros(39.58)} à venir`)}</p>
      </div>
    </div>
  )
}

function SavingsSheet() {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const rows = [['Claude Pro', 'Google AI Plus', 199.32], ['Notion', text('Notion free', 'Notion gratuit'), 138], ['Netflix', text('Disney+ with ads', 'Disney+ avec pub'), 96]] as const
  return (
    <div className="flex h-full flex-col">
      <p className={small}>{text('Possible savings per year', 'Économies possibles par an')}</p>
      <p className="mt-0.5 text-[40px] font-medium leading-tight tracking-[-.05em]">{euros(602.64)}</p>
      <ul className="m-0 mt-5 grid list-none gap-2.5 p-0 lg:mt-auto">
        {rows.map(([name, other, saved]) => (
          <li key={name} className="p flex items-center gap-3.5 rounded-[18px] px-4 py-3.5">
            <SubscriptionLogo name={name} className="!h-10 !w-10 !rounded-[12px]" />
            <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-medium leading-5">{name}</span><span className={`${small} block`}>{text(`Switch to ${other}`, `Passer à ${other}`)}</span></span>
            <span className="text-right text-[15.5px] font-medium">− {euros(saved)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CancelSheet() {
  const { language, text } = useText()
  const last = new Date(Date.now() + 3 * DAY).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })
  const list = [text('Log in to the Netflix account you pay for.', 'Connectez-vous au compte Netflix que vous payez.'), text('On the cancellation page, choose Cancel, then finish.', 'Sur la page de résiliation, choisissez Annuler, puis finalisez.'), text('Check that the confirmation email has arrived.', 'Vérifiez que l’e-mail de confirmation est arrivé.')]
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3.5">
        <SubscriptionLogo name="Netflix" className="!h-12 !w-12 !rounded-[14px]" />
        <div><p className="text-[20px] font-medium tracking-[-.03em]">{text('Cancel Netflix', 'Résilier Netflix')}</p><p className="text-[14.5px] text-[var(--soft)]">{text(`Before ${last}, to avoid ${formatMoney(14.99, 'EUR', language)}`, `Avant le ${last}, pour éviter ${formatMoney(14.99, 'EUR', language)}`)}</p></div>
      </div>
      <ol className="m-0 mt-6 grid list-none gap-2.5 p-0 lg:mt-auto">
        {list.map((item, index) => (
          <li key={index} className={`flex items-center gap-4 rounded-[18px] px-4 py-4 text-[15px] leading-[1.45] ${index ? 'w text-[var(--soft)]' : 'p'}`}>
            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13.5px] font-semibold ${index ? 'p text-[#ffffff]' : 'bg-[linear-gradient(180deg,#ffe35f,#efc216)] text-[#17150a] shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_2px_5px_rgba(0,0,0,.5)]'}`}>{index + 1}</span>{item}
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Two beads to push, one answer. */
function Estimate() {
  const { language, text } = useText()
  const [count, setCount] = useState(8)
  const [price, setPrice] = useState(12)
  const euros = (value: number) => new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value)
  const slider = (id: string, label: string, value: number, shown: string, min: number, max: number, change: (value: number) => void) => (
    <div>
      <div className="flex items-baseline justify-between gap-4"><label htmlFor={id} className="text-[15.5px] text-[var(--soft)]">{label}</label><output htmlFor={id} className="text-[20px] font-medium tabular-nums tracking-[-.03em]">{shown}</output></div>
      <input id={id} type="range" min={min} max={max} value={value} aria-valuetext={shown} onChange={(event) => change(Number(event.target.value))} className="r mt-1" style={{ '--v': `calc(17px + (100% - 34px) * ${(value - min) / (max - min)})` } as CSSProperties} />
    </div>
  )
  return (
    <section className={`${shell} relative z-20 pt-24 lg:pt-10`}>
      <Rise className="g g-slab"><div className="g-in grid gap-x-14 gap-y-9 p-6 sm:p-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div>
          <h2 className={heading}>{text('What does it add up to?', 'Combien cela fait-il par an ?')}</h2>
          <div className="mt-8 grid gap-5">
            {slider('count', text('Subscriptions', 'Abonnements'), count, String(count), 1, 20, setCount)}
            {slider('price', text('Average price per month', 'Prix moyen par mois'), price, euros(price), 2, 40, setPrice)}
          </div>
        </div>
        <div className="w flex flex-col justify-center rounded-[20px] p-7 text-center">
          <p className="text-[15.5px] text-[var(--soft)]">{text('Every year', 'Chaque année')}</p>
          <p className="mt-1 text-[clamp(44px,5.2vw,68px)] font-medium leading-none tracking-[-.055em]">{euros(count * price * 12)}</p>
          <p className="mt-4 text-[15.5px] text-[var(--soft)]">{text(`${euros(count * price * 60)} over five years`, `${euros(count * price * 60)} sur cinq ans`)}</p>
        </div>
      </div></Rise>
    </section>
  )
}

const FOUND = [['Netflix', 14.99, 6], ['Spotify', 12.14, 6], ['iCloud+', 2.99, 5]] as const

function Features({ still }: { still: boolean }) {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const enter = (index: number, from: { x?: number; y?: number }) => ({ initial: still ? false as const : { opacity: 0, ...from }, whileInView: { opacity: 1, x: 0, y: 0 }, viewport: onceSeen, transition: { duration: .7, delay: .15 + index * .1, ease: EASE } })
  const row = 'p flex items-center gap-3 rounded-[16px] px-3.5 py-3'
  const checks = [text('Request sent', 'Demande envoyée'), text('Statement read', 'Relevé lu'), text('No more payment', 'Plus de prélèvement')]
  const title = 'text-[18px] font-medium tracking-[-.02em]', copy = 'mt-1.5 text-[15px] leading-[1.55] text-[var(--soft)] text-pretty'
  return (
    <section className={`${shell} relative z-20 pt-24 sm:pt-28`}>
      <Rise className="max-w-[560px]">
        <h2 className={heading}>{text('No more surprise payments', 'Plus de prélèvement surprise')}</h2>
        <p className={`${body} mt-3`}>{text('From the first bank statement to the check that a cancelled service has really stopped.', 'Du premier relevé bancaire jusqu’à la vérification qu’un service résilié s’est bien arrêté.')}</p>
      </Rise>
      <div className="mt-10 grid gap-4 md:grid-cols-12">
        <Rise className="g flex flex-col gap-7 p-6 sm:p-7 md:col-span-7">
          <div className="w flex-1 rounded-[20px] p-4 sm:p-5">
            <p className="mb-3 flex items-center gap-2 text-[13.5px] text-[var(--soft)]"><FileText size={16} aria-hidden="true" />{text('statement-december.csv', 'releve-decembre.csv')}</p>
            <div className="grid gap-2">
              {FOUND.map(([name, amount, count], index) => (
                <motion.div key={name} {...enter(index, { x: -24 })} className={row}>
                  <SubscriptionLogo name={name} className="!h-9 !w-9 !rounded-[11px]" />
                  <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-medium leading-5">{name}</span><span className={`${small} block`}>{text(`${count} similar payments`, `${count} paiements semblables`)}</span></span>
                  <span className="text-[14.5px] font-medium">{euros(amount)}</span>
                </motion.div>
              ))}
            </div>
          </div>
          <div><h3 className={title}>{text('One bank statement is enough', 'Un relevé bancaire suffit')}</h3><p className={copy}>{text('Drop a CSV, OFX or QFX file: the payments that come back are found for you. The file stays on your device.', 'Déposez un fichier CSV, OFX ou QFX : les paiements qui reviennent sont repérés pour vous. Le fichier reste sur votre appareil.')}</p></div>
        </Rise>
        <Rise delay={.08} className="g flex flex-col gap-7 p-6 sm:p-7 md:col-span-5">
          <div className="grid flex-1 content-center gap-2">
            {PAYMENTS.slice(0, 3).map((item, index) => (
              <motion.div key={item.name} {...enter(index, { y: 24 })} className={`${row} ${index ? '' : '!py-4'}`} style={{ marginInline: index * 10 }}>
                <SubscriptionLogo name={item.name} className="!h-9 !w-9 !rounded-[11px]" />
                <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-medium leading-5">{item.name}</span><span className={`${small} block`}>{text(`${euros(item.amount)} in ${item.days} days`, `${euros(item.amount)} dans ${item.days} jours`)}</span></span>
                {index === 0 && <span className="size-2.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3b0,#f7d11e_55%,#d9ac08)]" />}
              </motion.div>
            ))}
          </div>
          <div><h3 className={title}>{text('Told before you pay', 'Prévenu avant de payer')}</h3><p className={copy}>{text('Payments to come, trials that end and cheaper offers are waiting in your notifications.', 'Paiements à venir, essais qui se terminent et offres moins chères vous attendent dans vos notifications.')}</p></div>
        </Rise>
        <Rise className="g grid items-center gap-x-12 gap-y-7 p-6 sm:p-7 md:col-span-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="max-md:order-2"><h3 className={title}>{text('Check that it is really over', 'Vérifiez que c’est bien fini')}</h3><p className={copy}>{text('After a cancellation, import the next statement. If the service still charges you, a claim letter is ready to send.', 'Après une résiliation, importez le relevé suivant. Si le service prélève encore, une réclamation est prête à envoyer.')}</p></div>
          <motion.div initial={still ? false : 'away'} whileInView="here" viewport={onceSeen} className="w relative rounded-[20px] px-4 py-7">
            <div aria-hidden="true" className="absolute left-[19%] right-[19%] top-[43px] h-[3px] rounded-full bg-[rgba(255,255,255,.08)]"><motion.div variants={{ away: { scaleX: 0 }, here: { scaleX: 1, transition: { duration: 1.4, delay: .3, ease: [.65, 0, .35, 1] } } }} className="h-full origin-left rounded-full bg-[linear-gradient(180deg,#f4f2ec,#a9a496)]" /></div>
            <ol className="relative m-0 grid list-none grid-cols-3 p-0">
              {checks.map((label, index) => (
                <motion.li key={label} variants={{ away: { opacity: 0, scale: .8 }, here: { opacity: 1, scale: 1, transition: { duration: .5, delay: .3 + index * .55, ease: EASE } } }} className="grid justify-items-center gap-3 text-center text-[13.5px] font-medium leading-[1.35]">
                  <span className={`grid size-8 place-items-center rounded-full text-[#17150a] shadow-[inset_0_1px_0_rgba(255,255,255,.8),inset_0_-5px_7px_-4px_rgba(60,50,20,.5),0_4px_9px_rgba(0,0,0,.6)] ${index === 2 ? 'bg-[linear-gradient(180deg,#ffe45f,#efc114)]' : 'bg-[linear-gradient(180deg,#ffffff,#cfcabd)]'}`}><Check size={16} strokeWidth={2.6} aria-hidden="true" /></span>{label}
                </motion.li>
              ))}
            </ol>
          </motion.div>
        </Rise>
      </div>
    </section>
  )
}

function Trust() {
  const { text } = useText()
  const points = [
    { icon: Landmark, title: text('No access to your bank', 'Aucun accès à votre banque'), body: text('We never ask for your bank login. You type in your subscriptions, or give a file yourself.', 'Nous ne demandons jamais vos identifiants bancaires. Vous saisissez vos abonnements, ou vous donnez un fichier vous-même.') },
    { icon: Hand, title: text('You decide, always', 'C’est vous qui décidez'), body: text('Banana Sub never cancels or pays anything for you. It gives you the date, the steps and the right page.', 'Banana Sub ne résilie et ne paie rien à votre place. Il vous donne la date, les étapes et la bonne page.') },
    { icon: PackageOpen, title: text('Your data leaves with you', 'Vos données partent avec vous'), body: text('Export everything whenever you like, and delete your account yourself in Settings.', 'Exportez tout quand vous voulez, et supprimez votre compte vous-même dans les paramètres.') },
  ]
  return (
    <section className={`${shell} relative z-20 pt-24 sm:pt-28`}>
      <Rise><h2 className={heading}>{text('Your accounts stay yours', 'Vos comptes restent les vôtres')}</h2></Rise>
      <div className="w mt-9 grid gap-x-10 gap-y-9 rounded-[28px] p-7 sm:p-10 md:grid-cols-3">
        {points.map(({ icon: Icon, title, body: copy }) => (
          <div key={title}>
            <span className="g grid size-12 place-items-center !rounded-[16px]"><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>
            <h3 className="mt-5 text-[17px] font-medium tracking-[-.02em]">{title}</h3>
            <p className="mt-1.5 text-[15px] leading-[1.55] text-[var(--soft)] text-pretty">{copy}</p>
          </div>
        ))}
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
    <section id="pricing" className={`${shell} relative z-20 pt-24 sm:pt-28`}>
      <Rise className="max-w-[560px]">
        <h2 className={heading}>{text('Simple prices, no commitment', 'Des prix simples, sans engagement')}</h2>
        <p className={`${body} mt-3`}>{text('Paid monthly. Cancel in Settings and keep your access until the end of the month already paid.', 'Paiement chaque mois. Annulez dans les paramètres et gardez l’accès jusqu’à la fin du mois déjà payé.')}</p>
      </Rise>
      <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-3">
        {offers.map((offer, index) => {
          const main = offer.id === 'premium'
          const content = (
            <>
              <h3 className="flex items-center justify-between text-[17px] font-medium">{offer.name}{main && <span aria-hidden="true" className="size-2.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3b0,#f7d11e_55%,#d9ac08)]" />}</h3>
              <p className="mt-3 flex items-baseline gap-1.5 text-[14.5px] text-[var(--soft)]">{offer.from && <span>{text('from', 'dès')}</span>}<span className="text-[36px] font-medium leading-none tracking-[-.05em] text-[#ffffff]">{formatMoney(offer.price, 'EUR', language)}</span><span>{text('per month', 'par mois')}</span></p>
              <Link to="/signup" className={`b mt-6 w-full ${main ? 'b-milk' : ''}`}>{text(`Choose ${offer.name}`, `Choisir ${offer.name}`)}</Link>
              <ul className="m-0 mt-6 grid list-none gap-2.5 p-0">
                {offer.features.map((feature) => <li key={feature} className="flex gap-2.5 text-[15px] leading-[1.45] text-[var(--soft)]"><Check size={16} strokeWidth={2.2} aria-hidden="true" className="mt-[3px] shrink-0 text-[#ffffff]" />{feature}</li>)}
              </ul>
            </>
          )
          return main
            ? <Rise key={offer.id} delay={index * .07} className="g g-slab lg:-my-2"><div className="g-in h-full p-6">{content}</div></Rise>
            : <Rise key={offer.id} delay={index * .07} className="g p-7">{content}</Rise>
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
    <section id="questions" className={`${shell} relative z-20 pt-24 sm:pt-28`}>
      <div className="grid items-start gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Rise>
          <h2 className={heading}>{text('Before you start', 'Avant de commencer')}</h2>
          <p className={`${body} mt-3`}>{text('Another question? ', 'Une autre question ? ')}<Link to="/help" className="text-[#ffffff] underline decoration-[rgba(255,255,255,.35)] underline-offset-4 transition-colors hover:decoration-[#ffffff]">{text('Open the help center', 'Ouvrez le centre d’aide')}</Link></p>
        </Rise>
        <div className="grid gap-2.5">{list.map(([question, answer]) => <Question key={question} question={question!} answer={answer!} />)}</div>
      </div>
    </section>
  )
}

/** Raised while closed, pressed in once open. */
function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`rounded-[20px] transition-[box-shadow,background-color] duration-300 ${open ? 'w' : 'p'}`}>
      <h3><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[62px] w-full items-center justify-between gap-6 rounded-[20px] px-5 py-4 text-left text-[16.5px] font-medium tracking-[-.015em]">{question}<Plus size={18} aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} /></button></h3>
      <div inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><p className={`${body} max-w-[62ch] px-5 pb-5`}>{answer}</p></div>
      </div>
    </div>
  )
}

/** The banana comes back, this time seen through the thickest sheet of the page. */
function Closing({ spot }: { spot: RefObject<HTMLDivElement | null> }) {
  const { text } = useText()
  const sheet = useRef<HTMLDivElement>(null)
  useLens(sheet, { edge: 34, bend: 52, blur: 9, dim: .46 })
  return (
    <section className={`${shell} relative pb-24 pt-40 sm:pb-32 sm:pt-52`}>
      <div ref={spot} aria-hidden="true" className="absolute left-1/2 top-[7%] aspect-[10/7] w-[min(116vw,900px)] -translate-x-1/2" />
      <div ref={sheet} className="g g-live relative z-20 mx-auto max-w-[620px] !rounded-[34px] px-6 py-14 text-center sm:py-16">
        <h2 className="mx-auto max-w-[16ch] text-[clamp(29px,3.4vw,42px)] font-medium leading-[1.08] tracking-[-.045em] text-balance">{text('Take back control of your money', 'Reprenez la main sur votre argent')}</h2>
        <p className="mx-auto mt-3 max-w-[40ch] text-[16px] leading-[1.6] text-[#ece9e0] text-balance">{text('From €4.99 per month, and you can stop whenever you like.', 'À partir de 4,99 € par mois, et vous arrêtez quand vous voulez.')}</p>
        <Link to="/signup" className="b b-milk mt-7">{text('Create my account', 'Créer mon compte')}</Link>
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
    <footer className="relative z-20 border-t border-[rgba(255,255,255,.08)]">
      <div className={`${shell} flex flex-wrap justify-between gap-x-16 gap-y-8 py-10`}>
        <div className="flex flex-col items-start gap-2"><Wordmark /><LanguageSwitch /></div>
        <div className="grid grid-cols-2 gap-x-14 gap-y-7 sm:grid-cols-3">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="text-[14px] font-medium">{group.title}</p>
              <ul className="m-0 mt-1.5 list-none p-0">{group.links.map(([to, label]) => <li key={to}><Link to={to!} className="inline-flex min-h-9 items-center text-[14px] text-[var(--soft)] transition-colors hover:text-[#ffffff] max-sm:min-h-11">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  )
}
