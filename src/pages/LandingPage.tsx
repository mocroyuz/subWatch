import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource-variable/dm-sans'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { ArrowRight, BellRing, ChevronDown, FileText, Menu, Scissors, TrendingDown, X, type LucideIcon } from 'lucide-react'
import { SubscriptionLogo } from '../components/dashboard/subscriptionLogos'
import { Count, EASE, Focus, Inked, Lines, Sheet, SoftEdge, useCurtain, useTones } from '../components/landing/motion'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'

const shell = 'mx-auto w-full max-w-[1280px] px-5 sm:px-10'
const title = 'text-[clamp(31px,3.9vw,52px)] font-normal leading-[1.1] tracking-[-.04em] text-balance'
const grey = 'text-[#66645e]'
export function LandingPage() {
  const still = useReducedMotion() ?? false
  const curtain = useCurtain()
  const tones = useTones()
  useEffect(() => {
    if (still) return
    // Wheel and trackpad only. Touch screens keep their own scrolling, which is already smooth.
    const lenis = new Lenis({ autoRaf: true, lerp: .085, anchors: { offset: -20 } })
    return () => lenis.destroy()
  }, [still])
  useEffect(() => {
    // This page has its own black and white sections: the saved theme of the app must not repaint them.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    root.style.colorScheme = root.dataset.theme = 'light'
    return () => { root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
  return (
    <div style={{ fontFamily: '"DM Sans Variable", "Inter Variable", sans-serif' }} className="overflow-x-clip bg-[#ffffff] text-[#141412] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-current">
      <Header tones={tones} show={curtain} />
      <Hero show={curtain} />
      {/* Laps over the hero by two pixels: on some screens a hairline of its light showed between them. */}
      <main className="relative -mt-0.5 bg-[#ffffff]">
        <Help />
        <Tools />
        <Services />
        <Questions />
      </main>
      <Footer />
      <Veil foot={tones.foot} />
    </div>
  )
}

const YEAR = new Date().getFullYear()
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .5 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>")}")`

/** Banana light coming up from under the section. It stays dark behind the text, which is white. */
function Glow({ low = false, show = true }: { low?: boolean; show?: boolean }) {
  const still = useReducedMotion()
  return (
    <div aria-hidden="true" className={`absolute inset-0 -z-10 overflow-hidden ${low ? '[--light:190%_33%_at_50%_116%] sm:[--light:105%_62%_at_50%_116%]' : '[--light:210%_52%_at_50%_92%] md:[--light:130%_60%_at_50%_90%] lg:[--light:88%_62%_at_50%_88%]'}`}>
      <motion.div className="absolute inset-x-0 -bottom-1 top-0" initial={still ? false : { y: '34%', opacity: 0 }} {...(low ? { whileInView: { y: '0%', opacity: 1 }, viewport: { once: true, amount: .25 } } : { animate: show ? { y: '0%', opacity: 1 } : undefined })} transition={{ duration: 2.2, ease: EASE }}>
        <div className="landing-glow absolute inset-0" style={{ background: 'radial-gradient(var(--light), #fffbe3 0%, #fff0a2 17%, #f9d62c 33%, #e3a40a 47%, #935b06 61%, #45290a 76%, rgba(14,13,11,0) 100%)' }} />
      </motion.div>
      <div className="absolute inset-0 opacity-[.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </div>
  )
}

/** White mist along the foot of the screen: the page comes out of it as you scroll. Over black only the blur stays, and the footer has none. */
function Veil({ foot }: { foot: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[92px] transition-opacity duration-700 sm:h-[128px] ${foot === 'none' ? 'opacity-0' : ''}`}>
      <SoftEdge className="absolute inset-0" />
      <div className={`absolute inset-0 bg-[linear-gradient(transparent,rgba(255,255,255,.5)_52%,rgba(255,255,255,.96))] transition-opacity duration-500 ${foot === 'light' ? '' : 'opacity-0'}`} />
    </div>
  )
}

/** The arrow leaves by one side and comes back by the other. */
function Cta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <Link to="/signup" className={`group inline-flex h-[54px] items-center gap-4 rounded-full bg-[#ffffff] pl-6 pr-[7px] text-[16.5px] font-medium text-[#141412] transition-transform duration-300 active:scale-[.975] ${className}`}>
      {children}
      <span aria-hidden="true" className="relative size-10 overflow-hidden rounded-full bg-[#fbd945]">
        {['group-hover:translate-x-full', '-translate-x-full group-hover:translate-x-0'].map((move) => <span key={move} className={`absolute inset-0 grid place-items-center transition-transform duration-500 ease-[cubic-bezier(.19,1,.22,1)] ${move}`}><ArrowRight size={18} strokeWidth={2} /></span>)}
      </span>
    </Link>
  )
}

/** Bare over the hero, then a pane of frosted glass that takes the colour of the section under it. */
function Header({ tones, show }: { tones: { scrolled: boolean; top: string }; show: boolean }) {
  const { text } = useText()
  const still = useReducedMotion()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', outside)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', outside) }
  }, [open])
  const sections = [['#features', text('Features', 'Fonctionnalités')], ['#services', text('Services', 'Services')], ['#questions', text('Questions', 'Questions')]]
  const link = 'flex h-11 items-center px-3.5 text-[15.5px] opacity-85 transition-opacity duration-300 hover:opacity-100'
  const dark = tones.top === 'dark'
  const pane = !tones.scrolled ? 'bg-transparent' : dark ? 'bg-[rgba(30,28,25,.62)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)] backdrop-blur-[18px]' : 'bg-[rgba(255,255,255,.7)] shadow-[inset_0_0_0_1px_rgba(20,20,18,.08),0_12px_36px_-18px_rgba(20,20,18,.35)] backdrop-blur-[18px]'
  const row = 'flex min-h-12 items-center rounded-[10px] px-3.5 text-[16.5px] transition-colors hover:bg-[#f3f2ee]'
  return (
    <motion.header initial={still ? false : { y: -28, opacity: 0 }} animate={show ? { y: 0, opacity: 1 } : undefined} transition={{ duration: 1.1, delay: .35, ease: EASE }} className="fixed inset-x-0 top-0 z-40 px-2 pt-2 sm:px-5 sm:pt-3">
      <div className={`mx-auto flex h-[60px] w-full items-center justify-between rounded-full transition-[max-width,background-color,box-shadow,color,padding] duration-700 ease-[cubic-bezier(.19,1,.22,1)] ${tones.scrolled ? 'max-w-[980px] pl-5 pr-[7px]' : 'max-w-[1240px] pl-3 pr-3 sm:pl-5 sm:pr-5'} ${tones.scrolled && !dark ? 'text-[#141412]' : 'text-[#ffffff]'} ${pane}`}>
      <Link to="/" aria-label="Banana Sub" className="flex items-center gap-2.5">
        <img src="/banana_logo.png" alt="" width={42} height={26} draggable={false} className="h-[26px] w-auto" />
        <span className="text-[17px] font-medium tracking-[-.02em]">Banana Sub</span>
      </Link>
      <nav aria-label={text('Main', 'Principale')} className="hidden items-center md:flex">
        {sections.map(([href, label]) => <a key={href} href={href} className={link}>{label}</a>)}
        <Link to="/help" className={link}>{text('Help', 'Aide')}</Link>
        <Link to="/login" className={link}>{text('Log in', 'Connexion')}</Link>
        <div inert={!tones.scrolled} className={`grid transition-[grid-template-columns,opacity] duration-700 ease-[cubic-bezier(.19,1,.22,1)] ${tones.scrolled ? 'grid-cols-[1fr]' : 'grid-cols-[0fr] opacity-0'}`}>
          <div className="overflow-hidden"><Link to="/signup" className="ml-2 flex h-[46px] items-center whitespace-nowrap rounded-full bg-[#fbd945] px-5 text-[15.5px] font-medium text-[#141412] transition-colors duration-300 hover:bg-[#ffe67a]">{text('Create my account', 'Créer mon compte')}</Link></div>
        </div>
      </nav>
      <div ref={box} className="relative md:hidden">
        <button type="button" aria-expanded={open} aria-controls="landing-menu" aria-label={text('Menu', 'Menu')} onClick={() => setOpen(!open)} className="grid size-11 place-items-center">{open ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}</button>
        <div id="landing-menu" inert={!open} className={`absolute right-0 top-[56px] w-[252px] rounded-[18px] bg-[#ffffff] p-2 text-[#141412] shadow-[0_24px_60px_-16px_rgba(0,0,0,.6)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.19,1,.22,1)] ${open ? '' : '-translate-y-2 scale-[.97] opacity-0'}`}>
          {sections.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)} className={row}>{label}</a>)}
          <Link to="/help" className={row}>{text('Help', 'Aide')}</Link>
          <Link to="/login" className={row}>{text('Log in', 'Connexion')}</Link>
        </div>
      </div>
      </div>
    </motion.header>
  )
}

function Hero({ show }: { show: boolean }) {
  const { language, text } = useText()
  const still = useReducedMotion() ?? false
  const stage = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll()
  const arrival = useScroll({ target: stage, offset: ['start end', 'start 18%'] })
  const eased = useSpring(arrival.scrollYProgress, { stiffness: 90, damping: 26, mass: .5 })
  const lift = useTransform(scrollY, [0, 700], [0, 110])
  const fade = useTransform(scrollY, [60, 480], [1, 0])
  const tilt = useTransform(eased, [.1, 1], [18, 0])
  const scale = useTransform(eased, [.1, 1], [.93, 1])
  const enter = (delay: number) => ({ initial: still ? false as const : { opacity: 0, y: 26, filter: 'blur(10px)' }, animate: show ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined, transition: { duration: 1.2, delay, ease: EASE } })
  return (
    <section data-tone="dark" data-foot="light" className="relative isolate overflow-hidden bg-[#0e0d0b] text-[#ffffff]">
      <Glow show={show} />
      <motion.div style={still ? undefined : { y: lift, opacity: fade }} className={`${shell} grid content-end gap-x-10 gap-y-8 pt-[clamp(118px,17svh,176px)] lg:grid-cols-[1.3fr_1fr] lg:items-end`}>
        <div>
          <motion.p {...enter(.15)} className="inline-flex h-9 items-center gap-2 rounded-full bg-[rgba(255,255,255,.12)] px-3.5 text-[14.5px] before:size-1.5 before:rounded-full before:bg-[#fbd945]">{text('Track, compare, cancel', 'Suivre, comparer, résilier')}</motion.p>
          <h1 className="mt-5 text-[clamp(43px,6.1vw,82px)] font-light leading-[1.02] tracking-[-.05em]"><Lines show={show} delay={.2} lines={[text('Keep all your', 'Suivez et gérez'), text('subscriptions', 'vos abonnements'), text('under control', 'sans effort')]} /></h1>
        </div>
        <div className="lg:pb-2">
          <motion.p {...enter(.6)} className="max-w-[42ch] text-[17px] leading-[1.5] text-pretty">{text('See what you pay, get warned before each payment and cancel in time what you no longer use.', 'Voyez ce que vous payez, soyez prévenu avant chaque paiement et résiliez à temps ce qui ne vous sert plus.')}</motion.p>
          <motion.div {...enter(.72)} className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-4">
            <Cta>{text('Create my account', 'Créer mon compte')}</Cta>
            <p className="flex items-center gap-2.5 text-[15px] font-medium">
              <span className="flex -space-x-2">{['Netflix', 'Spotify', 'iCloud+'].map((name) => <SubscriptionLogo key={name} name={name} className="!size-9 !rounded-full ring-2 ring-[#2c1c08]" />)}</span>
              {text('From €4.99 a month', 'Dès 4,99 € par mois')}
            </p>
          </motion.div>
        </div>
      </motion.div>

      {/* The calendar of the app, with sample subscriptions. It sinks into the white of the next section. */}
      <div ref={stage} className={`${shell} mt-14 [perspective:1500px] sm:mt-20`}>
        <motion.div {...enter(.85)}>
          <motion.div data-tone="light" style={still ? undefined : { rotateX: tilt, scale, transformOrigin: '50% 0%' }} className="mx-auto max-w-[460px] rounded-[26px] bg-[rgba(255,255,255,.28)] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,.45),0_60px_120px_-40px_rgba(60,34,0,.75)] md:max-w-none md:rounded-[30px] md:p-2.5">
            <picture>
              <source media="(min-width: 768px)" srcSet={`/landing/calendar-${language}.webp`} width={2176} height={1376} />
              <img src={`/landing/calendar-phone-${language}.webp`} width={858} height={1364} alt={text('The calendar of the app: six sample subscriptions, each with its past payments, today, and its next payment', 'Le calendrier de l’app : six abonnements d’exemple, chacun avec ses paiements passés, la date du jour et le prochain paiement')} draggable={false} className="block h-auto w-full rounded-[19px] md:rounded-[21px]" />
            </picture>
          </motion.div>
        </motion.div>
      </div>
      <SoftEdge strength={1.4} className="absolute inset-x-0 bottom-0 h-[230px] sm:h-[340px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-[260px] bg-[linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.55)_46%,#ffffff_90%)] sm:h-[380px]" />
    </section>
  )
}

function Help() {
  const { text } = useText()
  // Counted in data/cancellationGuides.ts and lib/alternatives.ts: update them together.
  const figures = [
    [24, 0, text('step-by-step guides to cancel common services', 'guides pas à pas pour résilier les services courants')],
    [25, 0, text('services compared with cheaper public offers', 'services comparés à des offres publiques moins chères')],
    [0, 12, text('access to your bank: you give a file, or type it in', 'accès à votre banque : vous donnez un fichier, ou vous saisissez')],
  ] as const
  return (
    <section className={`${shell} pt-14 sm:pt-20`}>
      <div className="grid gap-x-10 gap-y-7 lg:grid-cols-2">
        <Focus><h2 className={`${title} max-w-[15ch]`}>{text('How we help you pay less', 'Comment on vous aide à payer moins')}</h2></Focus>
        <div className="max-w-[56ch] text-[clamp(18.5px,1.55vw,21px)] leading-[1.52] tracking-[-.012em]">
          <Inked text={text('Subscriptions add up quietly: a series, some storage, a tool you tried once. Banana Sub puts them all on one page, with their price, the day they began and the day they take money again.', 'Les abonnements s’accumulent sans bruit : une série, du stockage, un outil essayé une fois. Banana Sub les réunit sur une seule page, avec leur prix, le jour où ils ont commencé et celui du prochain prélèvement.')} />
          <Inked className="mt-5" text={text('You then see what costs less elsewhere, and what you can stop. For each service, you get the last day to act, the steps in order and the official page.', 'Vous voyez ensuite ce qui coûte moins cher ailleurs, et ce que vous pouvez arrêter. Pour chaque service, vous avez le dernier jour pour agir, les étapes dans l’ordre et la page officielle.')} />
          <a href="#features" className="group mt-7 inline-flex h-11 items-center gap-2 border-b border-[#141412] text-[16px] font-medium">{text('See the features', 'Voir les fonctionnalités')}<ArrowRight size={18} strokeWidth={1.9} aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(.19,1,.22,1)] group-hover:translate-x-1.5" /></a>
        </div>
      </div>
      <dl className="m-0 mt-16 grid gap-y-9 sm:mt-20 md:grid-cols-3">
        {figures.map(([value, from, name], index) => (
          <div key={value} className={`flex flex-col-reverse justify-end ${index ? 'md:border-l md:border-[#dcdad3] md:pl-[clamp(24px,5vw,72px)]' : ''}`}>
            <dt className={`mt-2.5 max-w-[27ch] text-[16.5px] leading-[1.45] text-pretty ${grey}`}>{name}</dt>
            <dd className="m-0 text-[clamp(46px,5vw,66px)] font-light leading-none tracking-[-.05em]"><Count from={from} to={value} /></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Tools() {
  const { text } = useText()
  const cards: { icon: LucideIcon; tint: string; name: string; note: string }[] = [
    { icon: FileText, tint: 'bg-[#fbdc4a]', name: text('Bank statement import', 'Import du relevé bancaire'), note: text('Drop the file: the payments that come back are found for you. It stays on your device.', 'Déposez le fichier : les paiements qui reviennent sont repérés. Il reste sur votre appareil.') },
    { icon: BellRing, tint: 'bg-[#cdeecb]', name: text('Alerts before each payment', 'Alertes avant chaque paiement'), note: text('A notification arrives while there is still time to act, not after the money has gone.', 'Une notification arrive tant qu’il est encore temps d’agir, pas une fois l’argent parti.') },
    { icon: TrendingDown, tint: 'bg-[#cbe5fb]', name: text('Cheaper offers elsewhere', 'Offres moins chères ailleurs'), note: text('Your prices are set against public offers in France, with the saving over a year.', 'Vos prix sont comparés aux offres publiques en France, avec l’économie sur un an.') },
    { icon: Scissors, tint: 'bg-[#ffd0c4]', name: text('Guided, checked cancellation', 'Résiliation guidée et vérifiée'), note: text('The steps, the official page and, if the service still charges you, a claim letter.', 'Les étapes, la page officielle et, si le service prélève encore, une réclamation prête.') },
  ]
  return (
    <section id="features" className={`${shell} scroll-mt-[-60px] pb-24 pt-28 sm:pb-32 sm:pt-36`}>
      <Focus className="mx-auto max-w-[640px] text-center">
        <h2 className={title}>{text('Four tools against forgotten payments', 'Quatre outils contre les paiements oubliés')}</h2>
        <p className={`mx-auto mt-4 max-w-[44ch] text-[17.5px] leading-[1.5] text-pretty ${grey}`}>{text('From the first bank statement to the last payment, all in one place.', 'Du premier relevé au dernier prélèvement, tout au même endroit.')}</p>
      </Focus>
      <ul className="m-0 mt-12 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ icon: Icon, tint, name, note }, index) => (
          <Focus as="li" key={name} delay={index * .09} className="group flex flex-col rounded-[22px] bg-[#f5f4f0] p-6 lg:min-h-[340px]">
            <span aria-hidden="true" className={`grid size-12 place-items-center rounded-full transition-transform duration-700 ease-[cubic-bezier(.19,1,.22,1)] group-hover:-rotate-12 group-hover:scale-110 ${tint}`}><Icon size={21} strokeWidth={1.8} /></span>
            <h3 className="mt-5 max-w-[13ch] text-[24px] font-normal leading-[1.17] tracking-[-.03em]">{name}</h3>
            <p className={`mt-auto pt-8 text-[15.5px] leading-[1.52] text-pretty ${grey}`}>{note}</p>
          </Focus>
        ))}
      </ul>
    </section>
  )
}

/** The logos are filed under plan names. */
const shown = (name: string) => name.replace(/ (Pro|Advanced|Plus)$/, '')

/** Pointing at a family brings up two services of that family. */
function Services() {
  const { text } = useText()
  const still = useReducedMotion()
  const [active, setActive] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const drift = useTransform(scrollYProgress, [0, 1], [46, -46])
  const turn = useTransform(scrollYProgress, [0, 1], [4, -4])
  const families: [string, [string, string]][] = [
    [text('Series and films', 'Séries et films'), ['Netflix', 'Crunchyroll']],
    [text('Music', 'Musique'), ['Spotify', 'Deezer']],
    [text('Artificial intelligence', 'Intelligence artificielle'), ['Claude Pro', 'Gemini Advanced']],
    [text('Storage and work', 'Stockage et travail'), ['iCloud+', 'Dropbox']],
    [text('Games and audiobooks', 'Jeux et livres audio'), ['PlayStation Plus', 'Audible']],
  ]
  // While the section is held on screen, scrolling goes through the families. On short screens it is not held.
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const held = (track.current?.offsetHeight ?? 0) > innerHeight * 1.5
    if (held && value > 0 && value < 1) setActive(Math.min(families.length - 1, Math.floor(value * families.length)))
  })
  const photo = (side: 0 | 1) => {
    const name = families[active]![1][side]
    return (
      <div aria-hidden="true" className={`absolute top-1/2 hidden h-[230px] w-[270px] -translate-y-1/2 lg:block ${side ? 'right-0 rotate-[-7deg]' : 'left-0 mt-10 rotate-[7deg]'}`}>
        <motion.div className="absolute inset-0" style={still ? undefined : { y: drift, rotate: turn }}>
        <AnimatePresence initial={false}>
          <motion.div key={name} initial={still ? false : { opacity: 0, y: 60, scale: .9, rotate: side ? 6 : -6, filter: 'blur(12px)' }} animate={{ opacity: 1, y: 0, scale: 1, rotate: 0, filter: 'blur(0px)' }} exit={still ? { opacity: 0 } : { opacity: 0, y: -60, scale: .94, filter: 'blur(12px)' }} transition={{ duration: .8, ease: EASE }} className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[18px] bg-[linear-gradient(160deg,#2b2823,#1b1916)]">
            <SubscriptionLogo name={name} className="!size-[84px] !rounded-[22px]" />
            <span className="text-[17px] text-[#cfccc3]">{shown(name)}</span>
          </motion.div>
        </AnimatePresence>
        </motion.div>
      </div>
    )
  }
  return (
    <Sheet id="services" data-tone="dark" data-foot="dark" className="scroll-mt-[-100px] bg-[#121110] text-[#ffffff]">
      <div ref={track} className="[@media(min-height:660px)_and_(prefers-reduced-motion:no-preference)]:h-[270svh]">
      <section className={`${shell} flex flex-col justify-center py-24 [@media(min-height:660px)_and_(prefers-reduced-motion:no-preference)]:sticky [@media(min-height:660px)_and_(prefers-reduced-motion:no-preference)]:top-0 [@media(min-height:660px)_and_(prefers-reduced-motion:no-preference)]:h-svh [@media(min-height:660px)_and_(prefers-reduced-motion:no-preference)]:py-0`}>
        <div className="mx-auto max-w-[600px] text-center">
          <h2 className={title}>{text('The services you already pay for', 'Les services que vous payez déjà')}</h2>
          <p className="mx-auto mt-4 max-w-[42ch] text-[17px] leading-[1.5] text-pretty text-[#aeaba2]">{text('Add any subscription. The common ones come with their price comparison and their guide.', 'Ajoutez n’importe quel abonnement. Les plus courants ont leur comparaison de prix et leur guide.')}</p>
        </div>
        <div className="relative mt-[clamp(20px,4.5svh,48px)]">
          {photo(0)}{photo(1)}
          <ul className="relative m-0 list-none p-0 text-center">
            {families.map(([name, services], index) => (
              <li key={name}>
                <button type="button" aria-pressed={active === index} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setActive(index) }} onFocus={() => setActive(index)} onClick={() => setActive(index)}
                  className={`min-h-12 px-3 py-1.5 text-[clamp(27px,min(4.3vw,6svh),56px)] font-light leading-[1.18] tracking-[-.042em] transition-colors duration-500 ${active === index ? 'text-[#fbd945]' : 'text-[#827f77] hover:text-[#c9c6bd]'}`}>{name}</button>
                {active === index && <p className="flex items-center justify-center gap-5 pb-3 pt-1 text-[15px] text-[#cfccc3] lg:sr-only">{services.map((service) => <span key={service} className="flex items-center gap-2"><SubscriptionLogo name={service} className="!size-7 !rounded-[8px]" />{shown(service)}</span>)}</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>
      </div>
    </Sheet>
  )
}

function Questions() {
  const { text } = useText()
  const [open, setOpen] = useState(0)
  const list = [
    [text('How much does it cost?', 'Combien ça coûte ?'), text('Pro costs €4.99 a month for up to 3 subscriptions, and Premium €8.99 without a limit. Custom starts at €6.99: you only pay for the tools you choose. There is no free plan.', 'Pro coûte 4,99 € par mois pour 3 abonnements au plus, et Premium 8,99 € sans limite. Custom commence à 6,99 € : vous ne payez que les outils choisis. Il n’y a pas d’offre gratuite.')],
    [text('Do you have access to my bank?', 'Avez-vous accès à ma banque ?'), text('No. We never ask for your bank login. You type in your subscriptions, or give a file yourself.', 'Non. Nous ne demandons jamais vos identifiants bancaires. Vous saisissez vos abonnements, ou vous donnez un fichier vous-même.')],
    [text('Do you cancel my subscriptions for me?', 'Résiliez-vous mes abonnements à ma place ?'), text('No. We show you the official page, the steps and the last day to act. You keep control of your accounts.', 'Non. Nous vous donnons la page officielle, les étapes et le dernier jour pour agir. Vous gardez la main sur vos comptes.')],
    [text('Can I leave with my data?', 'Puis-je partir avec mes données ?'), text('Yes. Export everything whenever you like, and delete your account yourself in Settings.', 'Oui. Exportez tout quand vous voulez, et supprimez votre compte vous-même dans les paramètres.')],
    [text('Can I use it on my phone?', 'Puis-je l’utiliser sur mon téléphone ?'), text('Yes. The site adapts to your phone, and you can add it to your home screen like an app.', 'Oui. Le site s’adapte à votre téléphone, et vous pouvez l’ajouter à l’écran d’accueil comme une application.')],
  ]
  return (
    <section id="questions" className={`${shell} grid scroll-mt-[-60px] gap-x-10 gap-y-10 py-24 sm:py-32 lg:grid-cols-[1fr_1.15fr]`}>
      <Focus>
        <h2 className={`${title} max-w-[12ch]`}>{text('Frequently asked questions', 'Questions fréquentes')}</h2>
        <p className={`mt-4 max-w-[34ch] text-[17px] leading-[1.5] ${grey}`}>{text('Something else?', 'Une autre question ?')} <Link to="/help" className="text-[#141412] underline underline-offset-4">{text('Visit the help center', 'Consultez le centre d’aide')}</Link>.</p>
      </Focus>
      <Focus delay={.1}>
        {list.map(([question, answer], index) => {
          const on = open === index
          return (
            <div key={question} className={`transition-colors duration-300 ${on ? 'rounded-[18px] bg-[#f5f4f0]' : 'border-b border-[#e3e1da]'}`}>
              <h3><button type="button" aria-expanded={on} aria-controls={`answer-${index}`} onClick={() => setOpen(on ? -1 : index)} className="flex min-h-[70px] w-full items-center justify-between gap-6 px-5 py-4 text-left text-[18px] font-medium tracking-[-.015em]">{question}<ChevronDown size={20} strokeWidth={1.8} aria-hidden="true" className={`shrink-0 transition-transform duration-600 ease-[cubic-bezier(.19,1,.22,1)] ${on ? 'rotate-180' : ''}`} /></button></h3>
              <div id={`answer-${index}`} inert={!on} className={`grid transition-[grid-template-rows,opacity] duration-600 ease-[cubic-bezier(.19,1,.22,1)] ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`}>
                <div className="overflow-hidden"><p className={`max-w-[60ch] px-5 pb-6 text-[16.5px] leading-[1.58] text-pretty ${grey}`}>{answer}</p></div>
              </div>
            </div>
          )
        })}
      </Focus>
    </section>
  )
}

function Footer() {
  const { text } = useText()
  const still = useReducedMotion()
  const { language, setLanguage } = useLanguage()
  const groups: [string, [string, string][]][] = [
    [text('Product', 'Produit'), [['#features', text('Features', 'Fonctionnalités')], ['#services', 'Services'], ['/features', text('Coming next', 'Prochainement')], ['/about', text('About', 'À propos')]]],
    [text('Your contract', 'Votre contrat'), [['/sales-terms', text('Terms of Sale', 'Conditions de vente')], ['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')]]],
    [text('Support', 'Assistance'), [['/help', text('Help center', 'Centre d’aide')], ['#questions', 'Questions'], ['/login', text('Log in', 'Connexion')]]],
  ]
  const link = 'inline-flex min-h-9 items-center text-[15.5px] leading-snug text-[#c4c1b8] transition-colors hover:text-[#ffffff] max-sm:min-h-11'
  const entry = ([to, label]: [string, string]): ReactNode => to.startsWith('#') ? <a href={to} className={link}>{label}</a> : <Link to={to} className={link}>{label}</Link>
  return (
    <Sheet data-tone="dark" data-foot="none" className="bg-[#0e0d0b] text-[#ffffff]">
    <footer className="relative isolate overflow-hidden">
      <Glow low />
      <div className={`${shell} pt-20 sm:pt-24`}>
        <div className="flex flex-wrap justify-between gap-x-16 gap-y-12">
          <div>
            <h2 className={`${title} max-w-[13ch]`}>{text('Take back control of your money', 'Reprenez la main sur votre argent')}</h2>
            <Cta className="mt-7">{text('Create my account', 'Créer mon compte')}</Cta>
          </div>
          <div className="grid grid-cols-2 gap-x-14 gap-y-9 sm:grid-cols-3">
            {groups.map(([name, links]) => (
              <nav key={name} aria-label={name}>
                <p className="text-[16px] font-medium">{name}</p>
                <ul className="m-0 mt-2 list-none p-0">{links.map((item) => <li key={item[0]}>{entry(item)}</li>)}</ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-7 gap-y-1 border-t border-[rgba(255,255,255,.16)] pt-4">
          <p className="py-2 text-[15px] text-[#c4c1b8]">© {YEAR} Banana Sub</p>
          <div className="flex flex-wrap items-center gap-x-6">
            {([['/legal-notice', text('Legal notice', 'Mentions légales')], ['/terms', text('Terms of Service', 'Conditions d’utilisation')], ['/privacy', text('Privacy', 'Confidentialité')]] as [string, string][]).map((item) => <span key={item[0]}>{entry(item)}</span>)}
            <span role="group" aria-label={text('Language', 'Langue')} className="-mr-2 flex">
              {(['fr', 'en'] as const).map((id) => <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)} className={`h-11 min-w-10 px-2 text-[15px] ${language === id ? 'font-medium' : 'text-[#c4c1b8] hover:text-[#ffffff]'}`}>{id.toUpperCase()}</button>)}
            </span>
          </div>
        </div>
      </div>
      <motion.div aria-hidden="true" initial={still ? false : 'down'} whileInView="up" viewport={{ once: true, amount: .35 }} transition={{ staggerChildren: .045 }} className="mx-auto flex w-full max-w-[1280px] select-none items-center justify-center gap-[2.2vw] px-5 pb-[clamp(56px,11vw,150px)] pt-[clamp(28px,4vw,56px)] sm:px-10">
        <motion.img src="/banana_logo.png" alt="" width={715} height={433} draggable={false} variants={{ down: { opacity: 0, y: 50, rotate: -24, scale: .8 }, up: { opacity: 1, y: 0, rotate: 0, scale: 1 } }} transition={{ duration: 1.5, ease: EASE }} className="h-auto w-[23%]" />
        <span className="flex overflow-hidden whitespace-pre pb-[.08em] text-[clamp(50px,13.2vw,172px)] font-medium leading-[.95] tracking-[-.065em]">
          {[...'Banana Sub'].map((letter, index) => <motion.span key={index} variants={{ down: { y: '105%' }, up: { y: '0%' } }} transition={{ duration: 1.3, ease: EASE }} className="block pr-[.02em]">{letter}</motion.span>)}
        </span>
      </motion.div>
    </footer>
    </Sheet>
  )
}
