import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Check, FileText, Hand, Landmark, PackageOpen, Plus } from 'lucide-react'
import { BANANA_GLOW } from '../components/auth/AuthHeroPanel'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'
import { plans, plansFr } from '../data/mock'
import { formatMoney } from '../lib/pro'

/** One look for every visitor, whatever theme they use in the app: these colours are not theme tokens. */
const shell = 'mx-auto w-full max-w-[1120px] px-5 sm:px-8'
const button = 'inline-flex h-11 items-center justify-center rounded-full px-5 text-[15px] font-semibold transition-colors duration-200'
const dark = `${button} bg-[#111110] text-[#fffffe] hover:bg-[#33332f]`
const outline = `${button} bg-[#fffffe] text-[#111110] shadow-[inset_0_0_0_1px_rgba(17,17,16,.16)] hover:bg-[#f3f3f0]`
const yellow = `${button} bg-[#f7d11e] text-[#111110] hover:bg-[#ebc510]`
const heading = 'text-[clamp(26px,2.7vw,34px)] font-semibold leading-[1.15] tracking-[-.035em] text-balance'
const body = 'text-[16px] leading-[1.6] text-[#5f5f5a] text-balance'
const small = 'text-[13px] leading-[1.45] text-[#5f5f5a]'
/** A sheet of the app laid on the page. */
const sheet = 'bg-[#fffffe] shadow-[0_0_0_1px_rgba(17,17,16,.07),0_10px_24px_-14px_rgba(17,17,16,.22)]'
const EASE = [.22, 1, .36, 1] as const

export function LandingPage() {
  const still = useReducedMotion() ?? false
  useSmoothScroll(!still)

  useEffect(() => {
    // The app may be in its dark theme: the window around this page stays white.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    document.body.style.setProperty('background', '#fffffe', 'important')
    root.style.colorScheme = root.dataset.theme = 'light'
    return () => { document.body.style.removeProperty('background'); root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])

  return (
    <div className="overflow-x-clip bg-[#fffffe] text-[#111110] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#111110]">
      <Header />
      <main>
        <Hero still={still} />
        <Services still={still} />
        <Tour still={still} />
        <Features still={still} />
        <Trust />
        <Pricing />
        <Questions />
        <Closing still={still} />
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

/** Settles into place once, when it is reached. */
function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion()
  return (
    <motion.div className={className} initial={still ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: .7, delay, ease: EASE }}>{children}</motion.div>
  )
}

function Screen({ name, width, height, alt, eager, className = '' }: { name: string; width: number; height: number; alt: string; eager?: boolean; className?: string }) {
  const { language } = useLanguage()
  return <img src={`/screens/${name}-${language}.webp`} width={width} height={height} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" draggable={false} className={`block h-auto w-full ${className}`} />
}

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  return (
    <div role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'} className="flex text-[14px] font-medium">
      {(['fr', 'en'] as const).map((id) => (
        <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)}
          className={`h-11 min-w-9 rounded-full px-1.5 transition-colors ${language === id ? 'text-[#111110]' : 'text-[#73736d] hover:text-[#111110]'}`}>{id.toUpperCase()}</button>
      ))}
    </div>
  )
}

function Wordmark() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Banana Sub">
      <img src="/banana_logo.png" alt="" width={39} height={24} draggable={false} className="h-6 w-auto" />
      <span className="text-[15.5px] font-semibold tracking-[-.025em] max-[389px]:hidden">Banana Sub</span>
    </Link>
  )
}

function Header() {
  const { text } = useText()
  const { scrollY } = useScroll()
  const [moved, setMoved] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setMoved(y > 8))
  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${moved ? 'border-[rgba(17,17,16,.09)] bg-[rgba(255,255,254,.86)] backdrop-blur-lg' : 'border-transparent'}`}>
      <div className={`${shell} flex h-16 items-center justify-between gap-2 md:grid md:grid-cols-[1fr_auto_1fr]`}>
        <Wordmark />
        <nav aria-label={text('Page sections', 'Sections de la page')} className="hidden items-center gap-7 text-[14.5px] font-medium md:flex">
          {[['#product', text('Product', 'Produit')], ['#pricing', text('Pricing', 'Tarifs')], ['#questions', text('Questions', 'Questions')]].map(([href, label]) => <a key={href} href={href} className="flex h-11 items-center text-[#5f5f5a] transition-colors hover:text-[#111110]">{label}</a>)}
        </nav>
        <div className="flex items-center gap-1 justify-self-end">
          <span className="mr-2 hidden lg:block"><LanguageSwitch /></span>
          <Link to="/login" className="flex h-11 items-center px-2 text-[14.5px] sm:px-3 font-medium text-[#5f5f5a] transition-colors hover:text-[#111110]">{text('Log in', 'Connexion')}</Link>
          <Link to="/signup" className={`${dark} !px-3.5 !text-[14.5px] md:!h-9`}>{text('Get started', 'Commencer')}</Link>
        </div>
      </div>
    </header>
  )
}

/** The app itself, with two of its answers in front. The three layers move at their own pace with the scroll. */
function Hero({ still }: { still: boolean }) {
  const { language, text } = useText()
  const stage = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'end start'] })
  const eased = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: .4 })
  const scale = useTransform(eased, [.1, .5], [.965, 1])
  const near = useTransform(eased, [.1, .9], [46, -70])
  const far = useTransform(eased, [.1, .9], [18, -110])
  // The day before the example Netflix payment, so the card never shows a date gone by.
  const lastDay = new Date(Date.now() + 3 * 86_400_000).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })
  return (
    <section className="pt-28 sm:pt-32">
      <div className={`${shell} text-center`}>
        <Rise><h1 className="mx-auto max-w-[17ch] text-[clamp(34px,4.1vw,52px)] font-semibold leading-[1.08] tracking-[-.045em] text-balance">{text('All your subscriptions, under control', 'Tous vos abonnements, sous contrôle')}</h1></Rise>
        <Rise delay={.06}><p className="mx-auto mt-5 max-w-[54ch] text-[17px] leading-[1.6] text-[#5f5f5a] text-pretty">{text('Banana Sub shows what you pay, warns you before each payment and helps you cancel what you no longer use.', 'Banana Sub vous montre ce que vous payez, vous prévient avant chaque paiement et vous aide à résilier ce qui ne sert plus.')}</p></Rise>
        <Rise delay={.12} className="mt-7 flex flex-wrap justify-center gap-2.5">
          <Link to="/signup" className={dark}>{text('Create my account', 'Créer mon compte')}</Link>
          <a href="#product" className={outline}>{text('See the app', 'Voir l’app')}</a>
        </Rise>
      </div>

      <div ref={stage} className={`${shell} relative isolate mt-12 sm:mt-14`}>
        <div aria-hidden="true" className="absolute inset-x-[-6%] bottom-[-16%] top-[2%] -z-10 bg-[radial-gradient(closest-side,rgba(247,207,30,.95)_40%,rgba(249,200,50,.5)_66%,rgba(250,217,82,.16)_84%,transparent)]" />
        <Rise delay={.18}>
          <motion.div style={still ? undefined : { scale }} className="mx-auto hidden max-w-[920px] overflow-hidden rounded-[18px] bg-[#efefed] shadow-[0_0_0_1px_rgba(17,17,16,.1),0_40px_70px_-44px_rgba(17,17,16,.5)] sm:block">
            <Screen name="calendar" width={2040} height={1275} eager alt={text('The Banana Sub calendar: eight example subscriptions, with the time gone by and the next payment', 'Le calendrier de Banana Sub : huit abonnements d’exemple, avec le temps écoulé et le prochain paiement')} />
          </motion.div>
          <div className="mx-auto h-[430px] w-[270px] overflow-hidden rounded-t-[34px] border-[6px] border-b-0 border-[#111110] bg-[#efefed] [mask-image:linear-gradient(#000_72%,transparent)] sm:hidden">
            <Screen name="phone" width={640} height={1313} eager alt={text('The Banana Sub calendar on a phone', 'Le calendrier de Banana Sub sur téléphone')} />
          </div>
        </Rise>
        <motion.div style={still ? undefined : { y: far }} className="absolute right-8 top-[34%] hidden lg:block">
          <Rise delay={.34} className={`${sheet} w-[208px] rounded-[16px] p-4`}>
            <p className={small}>{text('Possible savings', 'Économies possibles')}</p>
            <p className="mt-1 text-[24px] font-semibold leading-tight tracking-[-.035em]">{formatMoney(602.64, 'EUR', language)}</p>
            <p className={`${small} mt-1`}>{text('per year, on 8 subscriptions', 'par an, sur 8 abonnements')}</p>
          </Rise>
        </motion.div>
        <motion.div style={still ? undefined : { y: near }} className="absolute bottom-[-6px] left-8 hidden lg:block">
          <Rise delay={.42} className={`${sheet} flex w-[244px] items-center gap-3 rounded-[16px] p-4`}>
            <SubscriptionLogo name="Netflix" className="!h-10 !w-10 !rounded-[11px]" />
            <span><span className={`${small} block`}>{text('Cancel Netflix by', 'Résilier Netflix avant le')}</span><span className="block text-[17px] font-semibold tracking-[-.025em]">{lastDay}</span></span>
          </Rise>
        </motion.div>
      </div>
    </section>
  )
}

const ROWS = [['Netflix', 'Spotify', 'Disney+', 'YouTube Premium', 'iCloud+'], ['Notion', 'Deezer', 'Basic-Fit', 'Claude Pro', 'Dropbox', 'PlayStation Plus']]

/** Two centred rows that slide a little against each other. */
function Services({ still }: { still: boolean }) {
  const { text } = useText()
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] })
  const eased = useSpring(scrollYProgress, { stiffness: 100, damping: 30, mass: .4 })
  const left = useTransform(eased, [0, 1], [44, -44])
  const right = useTransform(eased, [0, 1], [-44, 44])
  return (
    <section ref={section} className="overflow-x-clip pt-20 sm:pt-28">
      <div className={shell}>
        <p className={`${body} mx-auto max-w-[44ch] text-center`}>{text('Streaming, storage, gym or rent: if it comes back, you can follow it.', 'Streaming, stockage, salle de sport ou loyer : si ça revient, vous pouvez le suivre.')}</p>
        <div className="mt-8 grid gap-2.5">
          {ROWS.map((names, index) => (
            <motion.ul key={names[0]} style={still ? undefined : { x: index ? right : left }} className="m-0 flex list-none flex-wrap justify-center gap-2.5 p-0">
              {names.map((name) => (
                <li key={name} className="flex h-12 items-center gap-2.5 rounded-full bg-[#fffffe] pl-2 pr-4 shadow-[inset_0_0_0_1px_rgba(17,17,16,.1)]">
                  <SubscriptionLogo name={name} className="!h-8 !w-8 !rounded-full" />
                  <span className="whitespace-nowrap text-[14.5px] font-medium">{name}</span>
                </li>
              ))}
            </motion.ul>
          ))}
        </div>
      </div>
    </section>
  )
}

/** On a wide screen the section holds still while the scroll goes through the three steps. On a phone they follow one another. */
function Tour({ still }: { still: boolean }) {
  const { text } = useText()
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)
  const steps = [
    { id: 'subscriptions', title: text('Add your subscriptions', 'Ajoutez vos abonnements'), body: text('A name, a price, a date. The total for the month is up to date, with what is paid and what is still to come.', 'Un nom, un prix, une date. Le total du mois est à jour, avec ce qui est réglé et ce qui reste à venir.') },
    { id: 'savings', title: text('Compare the prices', 'Comparez les prix'), body: text('Your prices are set against public offers in France. You see the saving over a year, and what you would lose.', 'Vos prix sont comparés aux offres publiques en France. Vous voyez l’économie sur un an, et ce que vous perdriez.') },
    { id: 'cancel', title: text('Cancel in time', 'Résiliez à temps'), body: text('The last day to act, the steps in order and the official page. 24 common services have their own guide.', 'Le dernier jour pour agir, les étapes dans l’ordre et la page officielle. 24 services courants ont leur propre guide.') },
  ]
  useMotionValueEvent(scrollYProgress, 'change', (value) => setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(value * steps.length)))))
  return (
    <section id="product" ref={section} className="mt-20 sm:mt-24 lg:h-[250vh]">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center lg:pt-10">
        <div className={`${shell} grid items-center gap-x-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}>
          <div>
            <h2 className={heading}>{text('Three steps to take back control', 'Trois étapes pour reprendre la main')}</h2>
            <ol className="m-0 mt-8 grid list-none gap-10 p-0 lg:gap-0">
              {steps.map((step, index) => (
                <li key={step.id} className="relative lg:py-4 lg:pl-5">
                  <StepLine progress={scrollYProgress} index={index} count={steps.length} still={still} />
                  <div className={`transition-opacity duration-500 ${index === active ? '' : 'lg:opacity-60'}`}>
                    <h3 className="text-[18px] font-semibold tracking-[-.02em]">{step.title}</h3>
                    <p className="mt-1.5 text-[15.5px] leading-[1.55] text-[#5f5f5a]">{step.body}</p>
                  </div>
                  <div className="mt-5 overflow-hidden rounded-[14px] bg-[#efefed] shadow-[0_0_0_1px_rgba(17,17,16,.09)] lg:hidden"><Screen name={step.id} width={1360} height={1020} alt="" /></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-[18px] bg-[#efefed] shadow-[0_0_0_1px_rgba(17,17,16,.1),0_36px_60px_-44px_rgba(17,17,16,.5)] lg:block">
            {steps.map((step, index) => (
              <motion.div key={step.id} aria-hidden={index !== active} className="absolute inset-0 bg-[#efefed]" initial={false}
                animate={{ clipPath: index <= active ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)' }} transition={still ? { duration: 0 } : { duration: .8, ease: [.65, 0, .35, 1] }}>
                <Screen name={step.id} width={1360} height={1020} alt={step.title} />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/** The line beside a step fills as the scroll goes through it. */
function StepLine({ progress, index, count, still }: { progress: MotionValue<number>; index: number; count: number; still: boolean }) {
  const scaleY = useTransform(progress, [index / count, (index + 1) / count], [0, 1])
  return (
    <span aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-[2px] bg-[rgba(17,17,16,.1)] lg:block">
      <motion.span style={still ? undefined : { scaleY }} className="absolute inset-0 origin-top bg-[#111110]" />
    </span>
  )
}

/** Example payments, the same as in the pictures of the app. */
const SHARES = [['Claude Pro', 21.6, 22], ['Netflix', 14.99, 15], ['YouTube Premium', 12.99, 13], ['Spotify', 12.14, 12]] as const
const COMING = [['iCloud+', 2.99, 2], ['Netflix', 14.99, 4], ['Claude Pro', 21.6, 6]] as const
const FOUND = [['Netflix', 14.99, 6], ['Spotify', 12.14, 6], ['iCloud+', 2.99, 5]] as const

function Features({ still }: { still: boolean }) {
  const { language, text } = useText()
  const euros = (value: number) => formatMoney(value, 'EUR', language)
  const enter = (index: number, from: { x?: number; y?: number }) => ({ initial: still ? false as const : { opacity: 0, ...from }, whileInView: { opacity: 1, x: 0, y: 0 }, viewport: { once: true, margin: '0px 0px -14% 0px' }, transition: { duration: .65, delay: .1 + index * .09, ease: EASE } })
  const row = 'flex items-center gap-3 rounded-[12px] px-3.5 py-2.5'
  const checks = [text('Request sent', 'Demande envoyée'), text('Statement read', 'Relevé lu'), text('No more payment', 'Plus de prélèvement')]
  return (
    <section className={`${shell} pt-24 sm:pt-28 lg:pt-20`}>
      <Rise className="mx-auto max-w-[620px] text-center">
        <h2 className={heading}>{text('No more surprise payments', 'Plus de prélèvement surprise')}</h2>
        <p className={`${body} mt-3`}>{text('From the first bank statement to the check that a cancelled service has really stopped.', 'Du premier relevé bancaire jusqu’à la vérification qu’un service résilié s’est bien arrêté.')}</p>
      </Rise>
      <div className="mt-10 grid gap-4 md:grid-cols-12">
        <Feature className="md:col-span-7" title={text('One bank statement is enough', 'Un relevé bancaire suffit')} body={text('Drop a CSV, OFX or QFX file: the payments that come back are found for you. The file stays on your device.', 'Déposez un fichier CSV, OFX ou QFX : les paiements qui reviennent sont repérés pour vous. Le fichier reste sur votre appareil.')}>
          <div className="mx-auto w-full max-w-[430px]">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium"><FileText size={16} aria-hidden="true" />{text('statement-december.csv', 'releve-decembre.csv')}</div>
            <div className="grid gap-2">
              {FOUND.map(([name, amount, count], index) => (
                <motion.div key={name} {...enter(index, { x: -22 })} className={`${sheet} ${row}`}>
                  <SubscriptionLogo name={name} className="!h-8 !w-8 !rounded-[9px]" />
                  <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium leading-5">{name}</span><span className={`${small} block`}>{text(`${count} similar payments`, `${count} paiements semblables`)}</span></span>
                  <span className="text-[14px] font-medium">{euros(amount)}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </Feature>
        <Feature className="md:col-span-5" title={text('Told before you pay', 'Prévenu avant de payer')} body={text('Payments to come, trials that end and cheaper offers are waiting in your notifications.', 'Paiements à venir, essais qui se terminent et offres moins chères vous attendent dans vos notifications.')}>
          <div className="mx-auto grid w-full max-w-[320px] gap-2">
            {COMING.map(([name, amount, days], index) => (
              <motion.div key={name} {...enter(index, { y: 26 })} className={`${sheet} ${row}`}>
                <span className="relative"><SubscriptionLogo name={name} className="!h-9 !w-9 !rounded-[10px]" />{index === 0 && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-[#f7d11e] shadow-[0_0_0_2px_#fffffe]" />}</span>
                <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium leading-5">{name}</span><span className={`${small} block`}>{text(`${euros(amount)} in ${days} days`, `${euros(amount)} dans ${days} jours`)}</span></span>
              </motion.div>
            ))}
          </div>
        </Feature>
        <Feature className="md:col-span-5" title={text('See what weighs the most', 'Voyez ce qui pèse le plus')} body={text('Each subscription and its share of the month. Export everything to a spreadsheet when you want.', 'Chaque abonnement et sa part dans le mois. Exportez tout vers un tableur quand vous voulez.')}>
          <motion.div initial={still ? false : 'away'} whileInView="here" viewport={{ once: true, margin: '0px 0px -14% 0px' }} className={`${sheet} mx-auto grid w-full max-w-[340px] gap-3.5 rounded-[14px] p-4`}>
            {SHARES.map(([name, amount, share], index) => (
              <div key={name}>
                <p className="flex justify-between text-[13.5px] font-medium"><span>{name}</span><span>{euros(amount)}<span className="ml-2 inline-block w-9 text-right font-normal text-[#5f5f5a]">{share} %</span></span></p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#ecece8]">
                  <motion.div variants={{ away: { scaleX: 0 }, here: { scaleX: 1, transition: { duration: .9, delay: .1 + index * .08, ease: EASE } } }} style={{ width: `${share / .22}%` }} className={`h-full origin-left rounded-full ${index ? 'bg-[#111110]' : 'bg-[#f7d11e]'}`} />
                </div>
              </div>
            ))}
          </motion.div>
        </Feature>
        <Feature className="md:col-span-7" title={text('Check that it is really over', 'Vérifiez que c’est bien fini')} body={text('After a cancellation, import the next statement. If the service still charges you, a claim letter is ready to send.', 'Après une résiliation, importez le relevé suivant. Si le service prélève encore, une réclamation est prête à envoyer.')}>
          <div className={`${sheet} mx-auto w-full max-w-[470px] rounded-[14px] p-5`}>
            <div className="flex items-center gap-3">
              <SubscriptionLogo name="Dropbox" className="!h-9 !w-9 !rounded-[10px]" />
              <span className="flex-1 text-[14.5px] font-medium">Dropbox</span>
              <span className="rounded-full bg-[#ecece8] px-2.5 py-1 text-[12.5px] font-medium">{text('Cancelled', 'Résilié')}</span>
            </div>
            <motion.div initial={still ? false : 'away'} whileInView="here" viewport={{ once: true, margin: '0px 0px -14% 0px' }} className="relative mt-6">
              <div aria-hidden="true" className="absolute left-[16.6%] right-[16.6%] top-[11px] h-[2px] bg-[#ecece8]"><motion.div variants={{ away: { scaleX: 0 }, here: { scaleX: 1, transition: { duration: 1.3, delay: .15, ease: [.65, 0, .35, 1] } } }} className="h-full origin-left bg-[#111110]" /></div>
              <ol className="relative m-0 grid list-none grid-cols-3 p-0">
                {checks.map((label, index) => (
                  <motion.li key={label} variants={{ away: { opacity: 0 }, here: { opacity: 1, transition: { duration: .5, delay: .15 + index * .5 } } }} className="grid justify-items-center gap-2 text-center text-[13px] font-medium leading-[1.35]">
                    <span className={`grid size-6 place-items-center rounded-full shadow-[0_0_0_4px_#fffffe] ${index === 2 ? 'bg-[#f7d11e]' : 'bg-[#111110] text-[#fffffe]'}`}><Check size={14} strokeWidth={2.6} aria-hidden="true" /></span>{label}
                  </motion.li>
                ))}
              </ol>
            </motion.div>
          </div>
        </Feature>
      </div>
    </section>
  )
}

function Feature({ title, body: copy, children, className = '' }: { title: string; body: string; children: ReactNode; className?: string }) {
  return (
    <article className={`flex flex-col overflow-hidden rounded-[20px] bg-[#f6f6f3] ${className}`}>
      <div className="flex min-h-[250px] flex-1 items-center px-5 pb-2 pt-7 sm:px-7">{children}</div>
      <div className="p-6 sm:px-7">
        <h3 className="text-[17px] font-semibold tracking-[-.02em]">{title}</h3>
        <p className="mt-1.5 max-w-[56ch] text-[15px] leading-[1.55] text-[#5f5f5a] text-pretty">{copy}</p>
      </div>
    </article>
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
    <section className={`${shell} pt-24 sm:pt-28`}>
      <Rise><h2 className={`${heading} text-center`}>{text('Your accounts stay yours', 'Vos comptes restent les vôtres')}</h2></Rise>
      <div className="mt-10 grid gap-x-10 gap-y-9 md:grid-cols-3">
        {points.map(({ icon: Icon, title, body: copy }, index) => (
          <Rise key={title} delay={index * .06} className="border-t border-[rgba(17,17,16,.12)] pt-5">
            <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
            <h3 className="mt-4 text-[17px] font-semibold tracking-[-.02em]">{title}</h3>
            <p className="mt-1.5 text-[15px] leading-[1.55] text-[#5f5f5a] text-pretty">{copy}</p>
          </Rise>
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
    <section id="pricing" className={`${shell} pt-24 sm:pt-28`}>
      <Rise className="mx-auto max-w-[620px] text-center">
        <h2 className={heading}>{text('Simple prices, no commitment', 'Des prix simples, sans engagement')}</h2>
        <p className={`${body} mt-3`}>{text('Paid monthly. Cancel in Settings and keep your access until the end of the month already paid.', 'Paiement chaque mois. Annulez dans les paramètres et gardez l’accès jusqu’à la fin du mois déjà payé.')}</p>
      </Rise>
      <div className="mx-auto mt-10 grid max-w-[1000px] gap-4 lg:grid-cols-3">
        {offers.map((offer, index) => {
          const main = offer.id === 'premium'
          return (
            <Rise key={offer.id} delay={index * .06} className="flex">
              <article className={`flex w-full flex-col rounded-[20px] bg-[#fffffe] p-6 ${main ? 'shadow-[inset_0_0_0_2px_#111110]' : 'shadow-[inset_0_0_0_1px_rgba(17,17,16,.13)]'}`}>
                <h3 className="text-[16px] font-semibold">{offer.name}</h3>
                <p className="mt-3 flex items-baseline gap-1.5 text-[14.5px] text-[#5f5f5a]">{offer.from && <span>{text('from', 'dès')}</span>}<span className="text-[34px] font-semibold leading-none tracking-[-.045em] text-[#111110]">{formatMoney(offer.price, 'EUR', language)}</span><span>{text('per month', 'par mois')}</span></p>
                <Link to="/signup" className={`mt-6 ${main ? yellow : outline}`}>{text(`Choose ${offer.name}`, `Choisir ${offer.name}`)}</Link>
                <ul className="m-0 mt-6 grid list-none gap-2.5 p-0">
                  {offer.features.map((feature) => <li key={feature} className="flex gap-2.5 text-[15px] leading-[1.45]"><Check size={16} strokeWidth={2.2} aria-hidden="true" className="mt-[3px] shrink-0" />{feature}</li>)}
                </ul>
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
    <section id="questions" className={`${shell} pt-24 sm:pt-28`}>
      <div className="grid items-start gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Rise>
          <h2 className={heading}>{text('Before you start', 'Avant de commencer')}</h2>
          <p className={`${body} mt-3`}>{text('Another question? ', 'Une autre question ? ')}<Link to="/help" className="font-medium text-[#111110] underline decoration-[rgba(17,17,16,.3)] underline-offset-4 transition-colors hover:decoration-[#111110]">{text('Open the help center', 'Ouvrez le centre d’aide')}</Link></p>
        </Rise>
        <div className="border-t border-[rgba(17,17,16,.12)]">
          {list.map(([question, answer]) => <Question key={question} question={question!} answer={answer!} />)}
        </div>
      </div>
    </section>
  )
}

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-[rgba(17,17,16,.12)]">
      <h3><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[60px] w-full items-center justify-between gap-6 py-4 text-left text-[16.5px] font-medium tracking-[-.015em]">{question}<Plus size={18} aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} /></button></h3>
      <div inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><p className={`${body} max-w-[62ch] pb-5`}>{answer}</p></div>
      </div>
    </div>
  )
}

function Closing({ still }: { still: boolean }) {
  const { text } = useText()
  const panel = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: panel, offset: ['start end', 'end 80%'] })
  const eased = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: .4 })
  const scale = useTransform(eased, [0, 1], [.94, 1])
  return (
    <section ref={panel} className={`${shell} pb-16 pt-24 sm:pt-28`}>
      <motion.div style={{ background: BANANA_GLOW, ...(still ? {} : { scale }) }} className="rounded-[24px] px-6 py-14 text-center sm:py-16">
        <h2 className="mx-auto max-w-[18ch] text-[clamp(28px,3.2vw,40px)] font-semibold leading-[1.1] tracking-[-.04em] text-balance">{text('Take back control of your money', 'Reprenez la main sur votre argent')}</h2>
        <p className="mx-auto mt-3 max-w-[44ch] text-[16px] leading-[1.6] text-balance text-[#3d3a2c]">{text('From €4.99 per month, and you can stop whenever you like.', 'À partir de 4,99 € par mois, et vous arrêtez quand vous voulez.')}</p>
        <Link to="/signup" className={`${dark} mt-7`}>{text('Create my account', 'Créer mon compte')}</Link>
      </motion.div>
    </section>
  )
}

function Footer() {
  const { text } = useText()
  const groups = [
    { title: text('Banana Sub', 'Banana Sub'), links: [['/signup', text('Create an account', 'Créer un compte')], ['/login', text('Log in', 'Connexion')], ['/help', text('Help center', 'Centre d’aide')]] },
    { title: text('Your contract', 'Votre contrat'), links: [['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')]] },
    { title: text('Legal', 'Informations légales'), links: [['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/privacy', text('Privacy', 'Confidentialité')], ['/legal-notice', text('Legal notice', 'Mentions légales')]] },
  ]
  return (
    <footer className="border-t border-[rgba(17,17,16,.09)]">
      <div className={`${shell} flex flex-wrap justify-between gap-x-16 gap-y-8 py-10`}>
        <div className="flex flex-col items-start gap-2"><Wordmark /><LanguageSwitch /></div>
        <div className="grid grid-cols-2 gap-x-14 gap-y-7 sm:grid-cols-3">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="text-[14px] font-semibold">{group.title}</p>
              <ul className="m-0 mt-1.5 list-none p-0">{group.links.map(([to, label]) => <li key={to}><Link to={to!} className="inline-flex min-h-9 items-center text-[14px] text-[#5f5f5a] transition-colors hover:text-[#111110] max-sm:min-h-11">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  )
}
