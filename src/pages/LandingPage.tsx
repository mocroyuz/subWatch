import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '@fontsource-variable/wix-madefor-display'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { Count, EASE, Focus, Lines, Lit, useCurtain, useScrolled } from '../components/landing/motion'
import { Reeded } from '../components/landing/Reeded'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'

const shell = 'mx-auto w-full px-5 sm:px-10 lg:w-[min(100vw-80px,max(83.5vw,1120px))] lg:max-w-[1603px] lg:px-0'
const shine = 'bg-[linear-gradient(100deg,#ffe58a,#f9cf1f_48%,#dfa308)] bg-clip-text text-transparent'
const button = 'inline-flex h-[52px] items-center justify-center whitespace-nowrap rounded-[13px] px-7 text-[16px] font-medium tracking-[-.015em] transition-[background-color,transform] duration-300 active:scale-[.98]'
/** The black of the page is also the black of the giant words of the hero: they rise from the same floor. */
const night = `${button} bg-[#161513] text-[#ffffff] hover:bg-[#34302a]`

export function LandingPage() {
  const still = useReducedMotion() ?? false
  const curtain = useCurtain()
  useEffect(() => {
    if (still) return
    // Wheel and trackpad only. Touch screens keep their own scrolling, which is already smooth.
    const lenis = new Lenis({ autoRaf: true, lerp: .085, anchors: true })
    return () => lenis.destroy()
  }, [still])
  useEffect(() => {
    // The app may be in its light theme: the window around this page stays dark.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    root.style.colorScheme = root.dataset.theme = 'dark'
    return () => { root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
  return (
    <div style={{ fontFamily: '"Wix Madefor Display Variable", "Inter Variable", sans-serif' }} className="overflow-clip bg-[#161513] text-[#ffffff] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-current">
      <Header show={curtain} />
      <main>
        <Hero show={curtain} />
        <Steps />
        <Belief />
        <Figures />
        <Start />
      </main>
      <Footer />
    </div>
  )
}

/** The banana of the logo, reduced to its outline. */
const Banana = ({ className, style }: { className: string; style?: CSSProperties }) => (
  <span aria-hidden="true" className={`pointer-events-none absolute block aspect-[715/433] ${className}`} style={{ mask: 'url(/banana_logo.png) center / contain no-repeat', ...style }} />
)

/** Wide figures, as in the headlines of the page. */
const Wide = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`inline-block scale-x-[1.2] font-medium leading-none tracking-[-.045em] ${className}`}>{children}</span>

/** Faint reeds with a warm glow behind them, on the black parts of the page. */
const Reeds = ({ className }: { className: string }) => (
  <div aria-hidden="true" className={`pointer-events-none absolute ${className}`} style={{ backgroundImage: 'repeating-linear-gradient(90deg, #161513 0 2px, rgba(22,21,19,.35) 2px 7px, transparent 7px 20px), radial-gradient(closest-side, rgba(214,146,14,.3), rgba(214,146,14,.1) 58%, transparent)' }} />
)

function Header({ show }: { show: boolean }) {
  const { text } = useText()
  const still = useReducedMotion()
  const scrolled = useScrolled()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', outside)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', outside) }
  }, [open])
  const link = 'flex h-11 items-center px-3.5 text-[15.5px] font-medium tracking-[-.015em] opacity-90 transition-opacity duration-300 hover:opacity-100'
  const row = 'flex min-h-12 items-center rounded-[10px] px-3.5 text-[17px] font-medium transition-colors hover:bg-[rgba(255,255,255,.08)]'
  const how = text('how it works', 'comment ça marche'), help = text('help', 'aide'), login = text('log in', 'connexion'), signup = text('create my account', 'créer mon compte')
  return (
    <motion.header initial={still ? false : { y: -28, opacity: 0 }} animate={show ? { y: 0, opacity: 1 } : undefined} transition={{ duration: 1.1, delay: .5, ease: EASE }} className="fixed inset-x-0 top-0 z-40 pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-2 sm:pl-[max(16px,env(safe-area-inset-left))] sm:pr-[max(16px,env(safe-area-inset-right))] sm:pt-3">
      <div className={`mx-auto flex h-[58px] w-full items-center justify-between rounded-[18px] transition-[max-width,background-color,box-shadow,color,padding] duration-700 ease-[cubic-bezier(.19,1,.22,1)] ${scrolled ? 'max-w-[980px] bg-[rgba(30,28,24,.74)] pl-4 pr-[5px] text-[#ffffff] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1),0_18px_40px_-20px_rgba(0,0,0,.7)] backdrop-blur-[18px]' : 'max-w-[1603px] px-3 text-[#161513] sm:px-6 lg:w-[min(100vw-80px,max(83.5vw,1120px))] lg:px-0'}`}>
        <Link to="/" aria-label="Banana Sub" className="flex items-center gap-2.5">
          <img src="/banana_logo.png" alt="" width={39} height={24} draggable={false} className={`h-6 w-auto transition-[filter] duration-500 ${scrolled ? '' : 'brightness-0'}`} />
          <span className="text-[17.5px] font-semibold tracking-[-.035em]">Banana Sub</span>
        </Link>
        <nav aria-label={text('Main', 'Principale')} className="hidden items-center md:flex">
          <a href="#how" className={link}>{how}</a>
          <Link to="/help" className={link}>{help}</Link>
          <Link to="/login" className={link}>{login}</Link>
          <div inert={!scrolled} className={`grid transition-[grid-template-columns,opacity] duration-700 ease-[cubic-bezier(.19,1,.22,1)] ${scrolled ? 'grid-cols-[1fr]' : 'grid-cols-[0fr] opacity-0'}`}>
            <div className="overflow-hidden"><Link to="/signup" className="ml-2 flex h-12 items-center whitespace-nowrap rounded-[13px] bg-[#f9cf1f] px-5 text-[15.5px] font-medium tracking-[-.015em] text-[#161513] transition-colors duration-300 hover:bg-[#ffe06a]">{signup}</Link></div>
          </div>
        </nav>
        <div ref={box} className="relative md:hidden">
          <button type="button" aria-expanded={open} aria-controls="landing-menu" aria-label={text('Menu', 'Menu')} onClick={() => setOpen(!open)} className="grid size-12 place-items-center">{open ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}</button>
          <div id="landing-menu" inert={!open} className={`absolute right-0 top-[56px] w-[248px] origin-top-right rounded-[18px] bg-[#1f1d1a] p-2 text-[#ffffff] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1),0_24px_60px_-16px_rgba(0,0,0,.7)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.19,1,.22,1)] ${open ? '' : '-translate-y-2 scale-[.97] opacity-0'}`}>
            <a href="#how" onClick={() => setOpen(false)} className={row}>{how}</a>
            <Link to="/help" className={row}>{help}</Link>
            <Link to="/login" className={row}>{login}</Link>
            <Link to="/signup" className={`${button} mt-1 w-full bg-[#f9cf1f] text-[#161513]`}>{signup}</Link>
          </div>
        </div>
      </div>
    </motion.header>
  )
}

/** Letters that come up through the floor. */
function Giant({ word, show, delay }: { word: string; show: boolean; delay: number }) {
  const still = useReducedMotion()
  return [...word].map((letter, index) => <motion.span key={index} className="inline-block" initial={still ? false : { y: '105%' }} animate={show ? { y: '0%' } : undefined} transition={{ duration: 1.5, delay: delay + index * .055, ease: EASE }}>{letter}</motion.span>)
}

function Hero({ show }: { show: boolean }) {
  const { language, text } = useText()
  const still = useReducedMotion() ?? false
  const { scrollY } = useScroll()
  const depth = useSpring(scrollY, { stiffness: 140, damping: 32, mass: .35 })
  const phoneY = useTransform(depth, [0, 900], [0, -92]), phoneTurn = useTransform(depth, [0, 900], [0, -5])
  // The words sink back into the floor once the foot of the hero has been seen: on a phone, that is well after the first scroll.
  const section = useRef<HTMLElement>(null)
  const leaving = useTransform(depth, (value) => Math.max(0, value - Math.max(0, (section.current?.offsetHeight ?? 0) - innerHeight)))
  const sink = useTransform(leaving, [0, 900], ['0%', '24%'])
  const copyY = useTransform(depth, [0, 700], [0, 96]), copyFade = useTransform(scrollY, [140, 560], [1, 0])
  const cardsY = useTransform(depth, [0, 900], [0, -56])

  // The phone leans a little towards the mouse, and its shadow the other way.
  const aimX = useMotionValue(0), aimY = useMotionValue(0)
  const x = useSpring(aimX, { stiffness: 55, damping: 18 }), y = useSpring(aimY, { stiffness: 55, damping: 18 })
  const phoneX = useTransform(x, (value) => value * 16), phoneTilt = useTransform(x, (value) => value * 1.5), shadowX = useTransform(x, (value) => value * -20), shadowY = useTransform(y, (value) => value * -14)
  useEffect(() => {
    if (still) return
    const move = (event: PointerEvent) => { if (event.pointerType === 'mouse') { aimX.set(event.clientX / innerWidth * 2 - 1); aimY.set(event.clientY / innerHeight * 2 - 1) } }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [still, aimX, aimY])

  const enter = (delay: number, from: Record<string, number | string> = { opacity: 0, y: 26, filter: 'blur(8px)' }) => ({ initial: still ? false as const : from, animate: show ? { opacity: 1, y: 0, rotate: 0, scale: 1, filter: 'blur(0px)' } : undefined, transition: { duration: 1.3, delay, ease: EASE } })
  const word = 'pointer-events-none absolute -bottom-[.155em] z-10 select-none whitespace-nowrap text-[18.4vw] font-semibold leading-[.8] tracking-[-.06em] text-[#161513] lg:text-[calc(var(--u)*11.7)]'
  return (
    <section ref={section} className="relative isolate overflow-hidden bg-[#f9cf1f] text-[#161513] [--u:min(1vw,19.2px)] [--p:min(var(--u),max(100svh,600px)/62)] lg:h-[min(100svh,calc(var(--u)*62.5))] lg:min-h-[600px]">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(62%_84%_at_-4%_84%,#fff6d2_0%,#ffeb9e_36%,rgba(255,226,110,0)_78%),radial-gradient(56%_110%_at_106%_62%,#cf9200_0%,rgba(224,164,8,.72)_38%,rgba(240,188,16,0)_82%),linear-gradient(98deg,#ffdc4a,#f9cf1f_46%,#f2bd0c)]" />
      <div className={`${shell} relative z-20 pt-[104px] lg:pt-[clamp(96px,min(21svh,calc(var(--u)*13)),230px)]`}>
        <motion.div style={still ? undefined : { y: copyY, opacity: copyFade }}>
          <h1 className={`flex flex-col font-medium leading-[.95] tracking-[-.045em] lg:text-[calc(var(--u)*5.5)] ${language === 'fr' ? 'text-[clamp(34px,10.9vw,68px)]' : 'text-[clamp(31px,10.4vw,66px)]'}`}><Lines show={show} delay={.12} lines={[text('your subscriptions', 'vos abonnements'), text('have nothing left', 'n’ont plus rien'), text('to hide from you', 'à vous cacher')]} /></h1>
          <motion.div {...enter(.5)} className="mt-7 flex flex-col items-start gap-6 sm:max-lg:flex-row sm:max-lg:items-center xl:flex-row xl:items-center lg:mt-[calc(var(--u)*2.6)]">
            <p className="max-w-[34ch] text-[16.5px] font-medium leading-[1.36] tracking-[-.012em] text-pretty sm:max-w-[17.7em] lg:text-[clamp(16px,1.14vw,20px)]">{text('everything you pay each month in one place, an alert before each payment, and help to cancel.', 'tout ce que vous payez chaque mois au même endroit, une alerte avant chaque prélèvement et de l’aide pour résilier.')}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:max-lg:flex-col sm:max-lg:items-start sm:max-lg:gap-2.5 xl:flex-col xl:items-start xl:gap-2.5">
              <Link to="/signup" className={night}>{text('create my account', 'créer mon compte')}</Link>
              <span className="whitespace-nowrap text-[15px] font-medium tracking-[-.012em] sm:max-lg:pl-0.5 xl:pl-0.5">{text('from €4.99 a month', 'dès 4,99 € par mois')}</span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* The app itself, in place of a photograph. */}
      <div className="relative mx-auto mt-4 h-[104vw] max-w-[1920px] sm:h-[86vw] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto">
        <motion.img src="/landing/phone-shadow.webp" alt="" draggable={false} {...enter(.35, { opacity: 0 })} style={still ? undefined : { x: shadowX, translateY: shadowY }} className="pointer-events-none absolute -top-[4vw] left-[2vw] -z-10 w-[122vw] max-w-none select-none sm:left-[14vw] sm:w-[84vw] lg:bottom-[calc(var(--p)*-12.4)] lg:left-[calc(var(--u)*65.2-var(--p)*35.5)] lg:top-auto lg:w-[calc(var(--p)*71)]" />
        <motion.div style={still ? undefined : { y: phoneY, x: phoneX, rotate: phoneTurn }} className="pointer-events-none absolute -top-[4vw] left-[-3vw] w-[112vw] origin-[50%_90%] sm:left-[10vw] sm:w-[76vw] lg:bottom-[calc(var(--p)*-12.4)] lg:left-[calc(var(--u)*63.8-var(--p)*32)] lg:top-auto lg:w-[calc(var(--p)*64)]">
          <motion.div style={still ? undefined : { rotate: phoneTilt }} className="origin-[50%_90%]">
            <motion.img src={`/landing/phone-${language}.webp`} width={1800} height={2037} fetchPriority="high" draggable={false} alt={text('The calendar of the app on a phone: sample subscriptions, each with its past payments and its next one', 'Le calendrier de l’app sur un téléphone : des abonnements d’exemple, avec leurs paiements passés et le prochain')}
              initial={still ? false : { opacity: 0, y: '46%', rotate: 13, scale: 1.06 }} animate={show ? { opacity: 1, y: '0%', rotate: 0, scale: 1 } : undefined} transition={{ duration: 1.9, delay: .1, ease: EASE, opacity: { duration: .4, delay: .1 } }} className="block h-auto w-full origin-[50%_90%] select-none" />
          </motion.div>
        </motion.div>
      </div>

      <div className={`${shell} z-20 lg:absolute lg:inset-x-0 lg:bottom-[calc(var(--u)*10.4)]`}>
        <motion.div style={still ? undefined : { y: cardsY }} className="relative flex justify-end gap-3 max-lg:-mt-[34vw] max-lg:pb-[25vw] sm:gap-6">
          {[
            { value: 25, label: text('services compared with cheaper offers', 'services comparés à moins cher'), light: true },
            { value: 24, label: text('guides to cancel in time', 'guides pour résilier à temps'), light: false },
          ].map(({ value, label, light }, index) => (
            <motion.div key={value} {...enter(.75 + index * .1, { opacity: 0, y: 60, rotate: light ? -5 : 5, scale: .94, filter: 'blur(0px)' })} className={`relative size-[clamp(146px,12.6vw,232px)] overflow-hidden rounded-[22px] p-[clamp(15px,1.3vw,24px)] ${light ? 'bg-[#ffffff] text-[#161513]' : 'bg-[#161513] text-[#ffffff]'}`}>
              {light && <Banana className="-bottom-[9%] -right-[14%] w-[62%] bg-[#fbe08a]" />}
              <p className="relative flex h-full flex-col">
                <Wide className="origin-left text-[clamp(46px,4.1vw,76px)]"><Count to={value} /></Wide>
                <span className="mt-2.5 max-w-[15ch] text-[clamp(14.5px,1.1vw,20px)] font-medium leading-[1.3] tracking-[-.015em] text-balance">{label}</span>
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <motion.p aria-hidden="true" style={still ? undefined : { y: sink }} className={`${word} -left-[.03em]`}><Giant word="banana" show={show} delay={.25} /></motion.p>
      <motion.p aria-hidden="true" style={still ? undefined : { y: sink }} className={`${word} right-[.02em]`}><Giant word="sub" show={show} delay={.5} /></motion.p>
    </section>
  )
}

/** A tall card. Its number slides in from the edge while the card crosses the screen. */
function Step({ number, title, children, image, delay }: { number: string; title: string; children: ReactNode; image?: string; delay: number }) {
  const still = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] })
  const slide = useTransform(scrollYProgress, [.08, .46], ['46%', '0%'])
  const pan = useTransform(scrollYProgress, [0, 1], ['-7%', '7%'])
  return (
    <Focus delay={delay} className="h-full">
      <div ref={box} className="relative isolate flex h-[clamp(430px,118vw,520px)] flex-col overflow-hidden rounded-[24px] bg-[#23211e] p-6 sm:max-md:h-[372px] md:h-[clamp(540px,42.4vw,814px)] md:p-[clamp(20px,1.65vw,32px)]">
        {image ? (
          <>
            <motion.img src={image} alt="" width={840} height={1824} loading="lazy" decoding="async" draggable={false} style={still ? undefined : { y: pan }} className="pointer-events-none absolute inset-x-0 -top-[8%] -z-20 h-[116%] w-full select-none object-cover object-[50%_20%] sm:max-md:object-[50%_30%]" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(22,21,19,0)_42%,rgba(20,16,8,.82)_66%,rgba(20,16,8,.94))]" />
          </>
        ) : (
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(92%_58%_at_104%_104%,rgba(226,160,14,.36),rgba(226,160,14,.1)_52%,transparent_76%)] transition-opacity duration-700 [mask-image:linear-gradient(transparent_30%,#000_70%)]">
            <div className="absolute inset-0 bg-[repeating-linear-gradient(61deg,rgba(35,33,30,.95)_0_3px,transparent_3px_11px)]" />
          </div>
        )}
        <motion.span aria-hidden="true" style={still ? undefined : { x: slide }} className={`pointer-events-none absolute right-[-.05em] -z-10 flex text-[clamp(116px,9.3vw,178px)] ${image ? 'top-[-.1em]' : 'bottom-[-.05em] opacity-80'}`}>
          <Wide className="origin-right !leading-[.86]"><span className="bg-[linear-gradient(160deg,#ffdf63,#f2b705_55%,#a86a02)] bg-clip-text pr-[.05em] text-transparent">{number}</span></Wide>
        </motion.span>
        <div className={image ? 'mt-auto' : 'mt-[clamp(170px,48vw,210px)] sm:max-md:mt-auto sm:max-md:max-w-[60%] md:mt-[clamp(236px,20.6vw,396px)]'}>
          <h3 className="text-[25px] font-medium leading-[1.1] tracking-[-.04em] text-[#f9cf1f] md:text-[clamp(23px,1.72vw,33px)]">{title}</h3>
          <p className="mt-3.5 text-[16.5px] leading-[1.4] tracking-[-.012em] text-pretty text-[#eceae4] md:text-[clamp(15.5px,1.13vw,21px)]">{children}</p>
        </div>
      </div>
    </Focus>
  )
}

function Steps() {
  const { language, text } = useText()
  const still = useReducedMotion()
  const box = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] })
  const roll = useTransform(scrollYProgress, [0, 1], [-26, 22])
  return (
    <section ref={box} id="how" className="relative isolate scroll-mt-[-80px] pt-24 lg:pt-[clamp(110px,11.4vw,190px)]">
      <Reeds className="-left-[14vw] top-[4%] -z-10 h-[1250px] w-[62vw]" />
      <div className={`${shell} grid gap-6 md:grid-cols-3 md:max-lg:gap-4 xl:grid-cols-4`}>
        <Focus className="relative flex flex-col md:col-span-3 md:max-xl:mb-6 xl:col-span-1">
          <p className="border-b border-[#a87a10] pb-2.5 text-[15px] uppercase leading-none tracking-[-.01em] text-[#b9b5aa]">{text('What changes for you', 'Ce qui change pour vous')}</p>
          <h2 className="mt-6 text-[clamp(34px,9vw,44px)] font-medium leading-[1.08] tracking-[-.045em] xl:text-[clamp(32px,2.72vw,52px)]">{text('we forget nothing.', 'on n’oublie rien.')} <span className={shine}>{text('neither will you.', 'vous non plus.')}</span></h2>
          <motion.div style={still ? undefined : { rotate: roll }} className="relative my-9 aspect-[715/433] w-[132px] xl:my-auto xl:w-[clamp(120px,9.2vw,170px)]"><Banana className="inset-0 bg-[linear-gradient(120deg,#f9cf1f,#6b4604)] opacity-45" /></motion.div>
          <div className="grid gap-5 text-[16.5px] leading-[1.4] tracking-[-.012em] text-pretty sm:max-xl:grid-cols-2 sm:max-xl:gap-10 xl:text-[clamp(15.5px,1.13vw,21px)]">
            <p><span className="text-[#9b978c]">{text('a subscription is easily forgotten:', 'un abonnement, ça s’oublie vite :')}</span> {text('a series, some storage, a tool you tried once.', 'une série, du stockage, un outil essayé une fois.')}</p>
            <p><span className="text-[#9b978c]">{text('Banana Sub puts them all on one page,', 'Banana Sub les réunit sur une seule page,')}</span> {text('with their price, the day they began and their next payment.', 'avec leur prix, leur date de début et leur prochain prélèvement.')}</p>
          </div>
        </Focus>
        <Step number="01" delay={.06} title={text('find them all', 'tout repérer')}>{text('drop a bank statement: the payments that come back are found for you. the file stays on your device.', 'déposez un relevé bancaire : les paiements qui reviennent sont trouvés pour vous. le fichier reste sur votre appareil.')}</Step>
        <Step number="02" delay={.14} image={`/landing/savings-${language}.webp`} title={text('pay less', 'payer moins')}>{text('your prices are set against public offers in France. you see the saving over a year before you decide.', 'vos prix sont comparés aux offres publiques en France. vous voyez l’économie sur un an avant de décider.')}</Step>
        <Step number="03" delay={.22} title={text('cancel in time', 'résilier à temps')}>{text('the last day to act, the steps in order and the official page of the service.', 'le dernier jour pour agir, les étapes dans l’ordre et la page officielle du service.')}</Step>
      </div>
    </section>
  )
}

function Belief() {
  const { text } = useText()
  return (
    <section className={`${shell} relative py-28 text-center lg:py-[clamp(130px,13vw,220px)]`}>
      <Focus className="mx-auto max-w-[900px]">
        <p className="text-[15px] uppercase leading-[1.4] tracking-[-.01em] text-balance text-[#a5a196]">{text('A forgotten subscription costs as much as a useful one.', 'Un abonnement oublié coûte autant qu’un abonnement utile.')}</p>
        <div aria-hidden="true" className="mx-auto mt-4 h-px bg-[linear-gradient(90deg,transparent,#a87a10_30%,#a87a10_70%,transparent)]" />
      </Focus>
      <Lit className="mx-auto mt-7 max-w-[24ch] text-[clamp(28px,7.6vw,40px)] leading-[1.3] tracking-[-.035em] text-balance text-[#d3d0c7] sm:max-w-[30ch] lg:max-w-[26.2em] lg:text-[clamp(32px,2.72vw,52px)]" parts={[
        { text: text('We think a subscription should', 'On pense qu’un abonnement doit') },
        { text: text('be useful, warn you before it charges, and stop when you say so.', 'servir, prévenir avant de prélever, et s’arrêter quand vous le décidez.'), strong: true },
        { text: text('Forgetting is not a choice. Cancelling is.', 'Oublier n’est pas un choix. Résilier, si.') },
      ]} />
    </section>
  )
}

const RADIUS = 234.5
const TURN = 2 * Math.PI * RADIUS

/** A year around a dial, and the glass that keeps the bank out of it. */
function Figures() {
  const { text } = useText()
  const still = useReducedMotion()
  const dial = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: dial, offset: ['start 82%', 'center 46%'] })
  const year = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: .5 })
  const card = 'relative isolate aspect-square overflow-hidden rounded-[24px]'
  const figure = 'text-[clamp(96px,27vw,150px)] sm:text-[clamp(84px,9.3vw,178px)]'
  const note = 'mx-auto mt-4 text-[clamp(16px,1.18vw,22px)] font-medium leading-[1.35] tracking-[-.015em] text-balance'
  return (
    <section className="relative isolate">
      <Reeds className="-right-[12vw] top-[14%] -z-10 h-[1150px] w-[72vw]" />
      <div className={`${shell} grid gap-6 sm:grid-cols-2`}>
        <Focus>
          <div ref={dial} className={`${card} bg-[#23211e]`}>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(76%_24%_at_50%_106%,rgba(226,160,14,.42),transparent)]" />
            <Banana className="-right-[7%] -top-[5%] w-[27%] rotate-[-8deg] bg-[#f9cf1f] opacity-[.16]" />
            <svg viewBox="0 0 600 600" aria-hidden="true" className="absolute inset-0 -rotate-90">
              <defs>
                <linearGradient id="dial-tone" x1="1" x2="0" y1="0" y2="0"><stop stopColor="#ffe58a" /><stop offset=".5" stopColor="#f9cf1f" /><stop offset="1" stopColor="#c98a04" /></linearGradient>
                <mask id="dial-year" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="600"><motion.circle cx="300" cy="300" r={RADIUS} fill="none" stroke="#ffffff" strokeWidth="40" style={{ pathLength: still ? 1 : year }} /></mask>
              </defs>
              {/* Sixty marks, five for each month. */}
              <circle cx="300" cy="300" r={RADIUS} fill="none" stroke="#4a463d" strokeWidth="25" strokeDasharray={`2.6 ${TURN / 60 - 2.6}`} strokeDashoffset="1.3" />
              <circle cx="300" cy="300" r={RADIUS} fill="none" stroke="url(#dial-tone)" strokeWidth="25" strokeDasharray={`2.6 ${TURN / 60 - 2.6}`} strokeDashoffset="1.3" mask="url(#dial-year)" />
            </svg>
            <div className="grid h-full place-content-center text-center">
              <p><Wide className={figure}><Count to={12} /></Wide><span className={`block max-w-[22ch] ${note}`}>{text('months of payments, at a single glance', 'mois de paiements, d’un seul coup d’œil')}</span></p>
            </div>
          </div>
        </Focus>
        <Focus delay={.1}>
          <div className={`${card} bg-[radial-gradient(70%_80%_at_50%_44%,#ffe58a,#f9cf1f_46%,#a86a02_82%,#23211e)] text-[#161513]`}>
            <Reeded />
            <div className="relative grid h-full place-content-center pb-[3%] text-center">
              <p><Wide className={figure}><Count to={0} from={9} /></Wide><span className={`block max-w-[25ch] ${note}`}>{text('access to your bank. you give a file, or you type it in.', 'accès à votre banque. vous donnez un fichier, ou vous saisissez.')}</span></p>
            </div>
          </div>
        </Focus>
      </div>
    </section>
  )
}

/** The last word sinks behind the form. What is typed here is waiting on the sign-up page. */
function Start() {
  const { language, text } = useText()
  const still = useReducedMotion()
  const navigate = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box, { once: true, margin: '0px 0px -16% 0px' })
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const typed = new FormData(event.currentTarget)
    navigate('/signup', { state: { firstName: String(typed.get('firstName') ?? '').trim(), email: String(typed.get('email') ?? '').trim() } })
  }
  const field = 'h-[54px] w-full rounded-[13px] bg-[#ffffff] px-6 text-[16.5px] font-medium tracking-[-.012em] text-[#161513] placeholder:text-[#5f5b52]'
  return (
    <section id="start" className="relative isolate pt-28 lg:pt-[clamp(150px,13vw,210px)]">
      <div className={shell}>
        <div ref={box} className="@container">
          <div className="overflow-hidden">
            {/* Sized to run from one edge of the form to the other. Words without descenders only: the form hides the foot of the letters. */}
            <motion.h2 initial={still ? false : { y: '88%' }} animate={seen ? { y: '0%' } : undefined} transition={{ duration: 1.6, ease: EASE }} style={{ fontSize: language === 'fr' ? '8.78cqw' : '10.38cqw' }} className={`-mb-[.38em] whitespace-nowrap pb-[.1em] text-center font-semibold leading-[1.12] tracking-[-.055em] ${shine}`}>{text('let’s cut the extra costs', 'vos sous restent chez vous')}</motion.h2>
          </div>
          <form onSubmit={submit} className="relative isolate overflow-hidden rounded-[24px] bg-[linear-gradient(100deg,#d99c06,#f9cf1f_45%,#ffe58a)] px-5 pb-8 pt-9 text-[#161513] sm:px-[clamp(28px,4.8%,64px)] sm:pb-12 sm:pt-[clamp(44px,5.4vw,80px)]">
            <Reeded even />
            <div className="relative grid gap-3 md:grid-cols-[1fr_1fr_.92fr] md:gap-6">
              <input name="firstName" autoComplete="given-name" aria-label={text('First name', 'Prénom')} placeholder={text('first name', 'prénom')} className={field} />
              <input name="email" type="email" autoComplete="email" aria-label={text('Email', 'E-mail')} placeholder={text('email', 'e-mail')} className={field} />
              <button type="submit" className={`${night} !h-[54px] w-full`}>{text('create my account', 'créer mon compte')}</button>
            </div>
            <p className="relative mt-6 text-[16px] font-medium leading-[1.45] tracking-[-.012em] text-pretty">{text('Pro €4.99, Premium €8.99, Custom from €6.99 a month. you stop whenever you like.', 'Pro 4,99 €, Premium 8,99 €, Custom dès 6,99 € par mois. vous arrêtez quand vous voulez.')}</p>
          </form>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const { text } = useText()
  const { language, setLanguage } = useLanguage()
  const links = [
    ['/help', text('help', 'aide')], ['/features', text('coming next', 'prochainement')], ['/about', text('about', 'à propos')], ['/sales-terms', text('terms of sale', 'conditions de vente')], ['/cancel-subscription', text('cancel your contract', 'résilier votre contrat')],
    ['/withdraw', text('withdraw from contract', 'se rétracter du contrat')], ['/terms', text('terms of service', 'conditions d’utilisation')], ['/privacy', text('privacy', 'confidentialité')], ['/legal-notice', text('legal notice', 'mentions légales')],
  ]
  const quiet = 'text-[15px] tracking-[-.01em] text-[#aaa69b] transition-colors hover:text-[#ffffff]'
  return (
    <footer className={`${shell} relative flex flex-wrap items-end justify-between gap-x-12 gap-y-5 pb-10 pt-12`}>
      <nav aria-label={text('Footer', 'Pied de page')} className="flex max-w-[860px] flex-wrap gap-x-7">{links.map(([to, label]) => <Link key={to} to={to!} className={`${quiet} inline-flex min-h-11 items-center`}>{label}</Link>)}</nav>
      <div role="group" aria-label={text('Language', 'Langue')} className="-mx-2.5 flex">
        {(['fr', 'en'] as const).map((id) => <button key={id} type="button" lang={id} aria-label={id === 'fr' ? 'Français' : 'English'} aria-pressed={language === id} onClick={() => setLanguage(id)} className={`h-11 min-w-10 px-2.5 ${language === id ? 'text-[15px] font-semibold' : quiet}`}>{id}</button>)}
      </div>
    </footer>
  )
}
