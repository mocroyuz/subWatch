import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '@fontsource-variable/wix-madefor-display'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react'
import { Menu, X } from 'lucide-react'
import '../components/landing/landing.css'
import { Counter, EASE, Focus, Glow, gold, Letters, Lit, Rise, Roll, Scatter, Tilt, useCurtain, useNear, useTorch } from '../components/landing/motion'
import { Alerts, Blinds, Checklist, Dust, Floor, Orbit, Reeds, Statement } from '../components/landing/scenes'
import { Reeded } from '../components/landing/Reeded'
import { useText } from '../components/tools/kit'
import { useLanguage } from '../context/LanguageContext'

const shell = 'mx-auto w-full px-5 sm:px-10 lg:w-[min(100vw-80px,max(83.5vw,1120px))] lg:max-w-[1603px] lg:px-0'
const button = 'relative inline-flex h-[52px] overflow-hidden items-center justify-center whitespace-nowrap rounded-[13px] px-7 text-[16px] font-medium tracking-[-.015em] transition-[background-color,transform] duration-300 active:scale-[.98]'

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
    // The loops of a section rest while it is out of sight.
    const watch = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-away', !isIntersecting)), { rootMargin: '100px' })
    document.querySelectorAll('main > section').forEach((section) => watch.observe(section))
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    // The app may be in its dark theme: the window around this page stays white.
    const root = document.documentElement, scheme = root.style.colorScheme, theme = root.dataset.theme
    root.style.colorScheme = root.dataset.theme = 'light'
    return () => { root.style.colorScheme = scheme; root.dataset.theme = theme }
  }, [])
  return (
    <div style={{ fontFamily: '"Wix Madefor Display Variable", "Inter Variable", sans-serif' }} className="relative isolate overflow-clip bg-[#ffffff] text-[#161513] antialiased [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-3 [&_:focus-visible]:outline-current">
      <Dust />
      <Blinds open={curtain} />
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
  <span aria-hidden="true" className={`pointer-events-none block aspect-[715/433] ${className}`} style={{ mask: 'url(/banana_logo.png) center / contain no-repeat', ...style }} />
)

/** Wide figures, as in the headlines of the page. */
const Wide = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`inline-block scale-x-[1.2] font-medium leading-none tracking-[-.045em] ${className}`}>{children}</span>

function Header({ show }: { show: boolean }) {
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
  const link = 'flex h-11 items-center whitespace-nowrap rounded-full px-3 text-[15.5px] font-medium tracking-[-.015em] lg:px-4'
  const row = 'flex min-h-12 items-center rounded-full px-4 text-[17px] font-medium transition-colors hover:bg-[#fff3c4]'
  const how = text('How it works', 'Comment ça marche'), features = text('Features', 'Fonctionnalités'), help = text('Help', 'Aide'), login = text('Log in', 'Connexion'), signup = text('Get started', 'Commencer')
  return (
    <motion.header initial={still ? false : { y: -28, opacity: 0 }} animate={show ? { y: 0, opacity: 1 } : undefined} transition={{ duration: 1.1, delay: .5, ease: EASE }} className="fixed inset-x-0 top-0 z-40 pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-2 sm:pl-[max(16px,env(safe-area-inset-left))] sm:pr-[max(16px,env(safe-area-inset-right))] sm:pt-3">
      {/* A translucent white pill that floats over the page: logo, links, then the black button. */}
      <div className="relative mx-auto flex h-[60px] w-full max-w-[940px] items-center justify-between rounded-full bg-[rgba(255,255,255,.66)] pl-5 pr-1.5 text-[#161513] backdrop-blur-[22px] backdrop-saturate-[1.6] shadow-[inset_0_0_0_1px_rgba(255,255,255,.6),0_14px_34px_-18px_rgba(110,74,0,.55),0_1px_3px_rgba(110,74,0,.1)]">
        <Link to="/" aria-label="Banana Sub" className="flex flex-none items-center gap-2.5 rounded-full">
          <img src="/banana_logo.png" alt="" width={39} height={24} draggable={false} className="ld-peel h-6 w-auto" />
          <span className="whitespace-nowrap text-[18.5px] font-semibold tracking-[-.035em]">Banana Sub</span>
        </Link>
        <nav aria-label={text('Main', 'Principale')} className="hidden items-center md:flex">
          <a href="#how" className={`${link} max-lg:hidden`}><Roll>{how}</Roll></a>
          <Link to="/features" className={link}><Roll>{features}</Roll></Link>
          <Link to="/help" className={link}><Roll>{help}</Roll></Link>
          <Link to="/login" className={link}><Roll>{login}</Roll></Link>
        </nav>
        <Link to="/signup" className="relative hidden h-12 flex-none items-center overflow-hidden whitespace-nowrap rounded-full bg-[#000000] px-6 text-[15.5px] font-medium tracking-[-.015em] text-[#ffffff] transition-[background-color,transform] duration-300 hover:bg-[#34302a] active:scale-[.98] md:flex"><Roll>{signup}</Roll></Link>
        <div ref={box} className="relative md:hidden">
          <button type="button" aria-expanded={open} aria-controls="landing-menu" aria-label={text('Menu', 'Menu')} onClick={() => setOpen(!open)} className="grid size-12 place-items-center">{open ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}</button>
          <div id="landing-menu" inert={!open} className={`absolute right-0 top-[60px] w-[256px] origin-top-right rounded-[26px] bg-[#ffffff] p-2 text-[#161513] shadow-[inset_0_0_0_1px_rgba(150,104,0,.16),0_24px_60px_-16px_rgba(120,82,0,.5)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.19,1,.22,1)] ${open ? '' : '-translate-y-2 scale-[.97] opacity-0'}`}>
            <a href="#how" onClick={() => setOpen(false)} className={row}>{how}</a>
            <Link to="/features" className={row}>{features}</Link>
            <Link to="/help" className={row}>{help}</Link>
            <Link to="/login" className={row}>{login}</Link>
            <Link to="/signup" className={`${button} mt-1 w-full !rounded-full bg-[#000000] text-[#ffffff]`}>{signup}</Link>
          </div>
        </div>
      </div>
    </motion.header>
  )
}

/** Sign-up starts in the hero: the address typed here is already filled in on the sign-up page. */
function QuickSignup() {
  const { text } = useText()
  const navigate = useNavigate()
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigate('/signup', { state: { email: String(new FormData(event.currentTarget).get('email') ?? '').trim() } })
  }
  return (
    <form onSubmit={submit} className="flex h-[60px] w-full max-w-[400px] items-center rounded-full bg-[#000000] p-1.5 text-[#ffffff] transition-shadow duration-300 focus-within:shadow-[0_0_0_3px_rgba(255,255,255,.85)]">
      <input name="email" type="email" required autoComplete="email" aria-label={text('Email', 'E-mail')} placeholder={text('name@email.com', 'nom@email.com')} className="h-full min-w-0 flex-1 rounded-full bg-transparent pl-[18px] pr-3 text-[16.5px] tracking-[-.012em] !outline-none placeholder:text-[#a3a3a3]" />
      <button type="submit" className="relative flex h-full flex-none items-center overflow-hidden whitespace-nowrap rounded-full bg-[#ffffff] px-6 text-[16px] font-medium tracking-[-.015em] text-[#161513] transition-[background-color,transform] duration-300 hover:bg-[#ffe06a] active:scale-[.97]"><Roll>{text('Sign Up', 'S’inscrire')}</Roll></button>
    </form>
  )
}

function Hero({ show }: { show: boolean }) {
  const { language, text } = useText()
  const still = useReducedMotion() ?? false
  const { scrollY } = useScroll()
  const depth = useSpring(scrollY, { stiffness: 140, damping: 32, mass: .35 })
  // On a phone the picture sits under the button: it must not climb over it.
  const [wide] = useState(() => matchMedia('(min-width: 1024px)').matches)
  const phoneY = useTransform(depth, [0, 900], [0, wide ? -92 : -14]), phoneTurn = useTransform(depth, [0, 900], [0, -5])
  // The white floor climbs over the words once the foot of the hero has been seen: on a phone, that is well after the first scroll.
  const section = useRef<HTMLElement>(null)
  const leaving = useTransform(depth, (value) => Math.max(0, value - Math.max(0, (section.current?.offsetHeight ?? 0) - innerHeight)))
  const rise = useTransform(leaving, [110, 860], [0, 1])
  // The name stays behind while the phone goes up in front of it.
  const nameY = useTransform(depth, [0, 900], ['0%', wide ? '46%' : '0%'])
  // The words stretch with the speed of the scroll.
  const pull = useSpring(useTransform(useVelocity(scrollY), [-3200, 0, 3200], [1.34, 1, 1.34]), { stiffness: 210, damping: 20 })
  const title = useNear<HTMLHeadingElement>(130), giant = useNear<HTMLDivElement>(230), torch = useTorch<HTMLDivElement>()
  const copyY = useTransform(depth, [0, 700], [0, wide ? 96 : 0]), copyFade = useTransform(scrollY, [140, 560], [1, 0])
  const cardsY = useTransform(depth, [0, 900], [0, -56])

  // The phone leans a little towards the mouse, and its shadow the other way.
  const aimX = useMotionValue(0), aimY = useMotionValue(0)
  const x = useSpring(aimX, { stiffness: 55, damping: 18 }), y = useSpring(aimY, { stiffness: 55, damping: 18 })
  const phoneX = useTransform(x, (value) => value * 16), phoneTilt = useTransform(x, (value) => value * 1.5), leanX = useTransform(y, (value) => value * -5), leanY = useTransform(x, (value) => value * 8), shadowX = useTransform(x, (value) => value * -20), shadowY = useTransform(y, (value) => value * -14)
  useEffect(() => {
    if (still) return
    const move = (event: PointerEvent) => { if (event.pointerType === 'mouse') { aimX.set(event.clientX / innerWidth * 2 - 1); aimY.set(event.clientY / innerHeight * 2 - 1) } }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [still, aimX, aimY])

  const enter = (delay: number, from: Record<string, number | string> = { opacity: 0, y: 26, filter: 'blur(8px)' }) => ({ initial: still ? false as const : from, animate: show ? { opacity: 1, y: 0, rotate: 0, scale: 1, filter: 'blur(0px)' } : undefined, transition: { duration: 1.3, delay, ease: EASE } })
  const lines = [text('Earn by', 'Gagnez en'), text('saving', 'économisant')]
  // Composed like the cover of a magazine: the name across the top, the phone in front of it, the story on the left and the facts on the right.
  return (
    <section ref={section} className="relative isolate overflow-hidden bg-[#f9cf1f] text-[#161513] [--u:min(1vw,19.2px)] [--p:min(var(--u),max(100svh,640px)/62)] lg:h-[min(100svh,max(calc(var(--u)*64),780px))] lg:min-h-[640px]">
      <div ref={torch} aria-hidden="true" className="absolute inset-0 -z-20 overflow-hidden bg-[linear-gradient(180deg,#f7c50f,#fbd634_52%,#ffe36e)]">
        <div className="ld-sun absolute -inset-[14%] bg-[radial-gradient(38%_52%_at_51%_50%,#fff3bd_0%,rgba(255,232,138,.85)_36%,rgba(255,226,110,0)_78%)]" />
        <div className="ld-beam absolute -inset-x-[40%] inset-y-0 bg-[linear-gradient(112deg,transparent_24%,rgba(255,251,226,.4)_28%,transparent_33%,transparent_37%,rgba(255,251,226,.28)_40%,transparent_44%,transparent_48%,rgba(255,251,226,.2)_50%,transparent_53%,transparent_58%,rgba(255,251,226,.14)_60%,transparent_62%)]" />
        <div className="ld-torch size-[560px] bg-[radial-gradient(closest-side,rgba(255,253,236,.62),transparent)]" />
      </div>

      <div ref={giant} aria-hidden="true" className="pointer-events-none relative z-0 mt-[88px] flex h-[.86em] select-none items-end justify-center whitespace-nowrap text-[18.7vw] font-semibold leading-[.86] tracking-[-.065em] [--lean:-4deg] [--lift:-.12em] lg:absolute lg:inset-x-0 lg:top-[clamp(72px,8.8svh,96px)] lg:mt-0 lg:text-[calc(var(--u)*18.9)]">
        <motion.p style={still ? undefined : { y: nameY, scaleY: pull }} className="-ml-[.06em] origin-top"><Letters text="banana sub" show={show} delay={.2} step={.05} edge={false} /></motion.p>
      </div>

      {/* The yellow and the phone melt into the white of the page: the hero has no edge at its foot. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[46vw] bg-[linear-gradient(to_top,#ffffff_10%,rgba(255,255,255,.94)_22%,rgba(255,255,255,.72)_40%,rgba(255,255,255,.38)_60%,rgba(255,255,255,.12)_80%,transparent)] lg:h-[calc(var(--p)*22)]" />

      <div className={`${shell} relative z-20 pt-9 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-[clamp(24px,5svh,56px)] lg:pt-0`}>
        <motion.div style={still ? undefined : { y: copyY, opacity: copyFade }}>
          <h1 ref={title} aria-label={lines.join(' ')} className={`flex w-fit flex-col font-medium [--lean:-5deg] [--lift:-.19em] leading-[.98] tracking-[-.045em] lg:pointer-events-auto text-[clamp(44px,14.4vw,96px)] lg:text-[calc(var(--p)*5.2)]`}>{lines.map((line, index) => <span key={line} className="block"><Letters text={line} show={show} delay={.5 + index * .13} /></span>)}</h1>
          <div className="mt-5 flex max-w-[400px] flex-col gap-5 lg:pointer-events-auto lg:mt-[calc(var(--p)*1.5)] lg:w-[min(29vw,390px)] lg:gap-[calc(var(--p)*1.4)]">
            <p className="text-[16.5px] font-medium leading-[1.36] tracking-[-.012em] text-pretty lg:text-[clamp(15.5px,1.1vw,19px)]"><motion.span {...enter(1)} className="block">{text('All your subscriptions in one place.', 'Tous vos abonnements au même endroit.')}</motion.span> <motion.span {...enter(1.18)} className="block">{text('An alert before each payment.', 'Une alerte avant chaque prélèvement.')}</motion.span></p>
            <motion.div {...enter(1.36)}><QuickSignup /></motion.div>
          </div>
        </motion.div>
      </div>

      {/* The app itself, in place of a photograph. It stands in front of the name. */}
      <div className="relative z-[2] mx-auto mt-2 h-[112vw] sm:h-[88vw] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto">
        {/* Light between the phone and the name, so that black does not touch black. */}
        <motion.div aria-hidden="true" {...enter(.6, { opacity: 0 })} className="absolute -z-20 hidden bg-[radial-gradient(closest-side,rgba(251,212,46,.96)_30%,rgba(251,212,46,.7)_62%,transparent)] lg:left-[calc(50%-var(--p)*8)] lg:top-[calc(var(--p)*4)] lg:block lg:h-[calc(var(--p)*30)] lg:w-[calc(var(--p)*32)]" />
        <motion.img src="/landing/phone-shadow.webp" alt="" draggable={false} {...enter(.35, { opacity: 0 })} style={still ? undefined : { x: shadowX, translateY: shadowY }} className="ld-breathe pointer-events-none absolute left-[2vw] top-0 -z-10 w-[118vw] max-w-none select-none sm:left-[14vw] sm:w-[84vw] lg:left-[calc(50%-var(--p)*19.6)] lg:top-[calc(var(--p)*9)] lg:w-[calc(var(--p)*57)]" />
        <motion.div style={still ? undefined : { y: phoneY, x: phoneX, rotate: phoneTurn }} className="pointer-events-none absolute left-[-2vw] top-0 w-[108vw] origin-[50%_90%] sm:left-[10vw] sm:w-[76vw] lg:left-[calc(50%-var(--p)*17.2)] lg:top-[calc(var(--p)*8)] lg:w-[calc(var(--p)*50)]">
          <motion.div style={still ? undefined : { rotate: phoneTilt, rotateX: leanX, rotateY: leanY, transformPerspective: 1700 }} className="origin-[50%_70%]">
            <motion.div initial={still ? false : { opacity: 0, y: '46%', rotate: 13, scale: 1.06 }} animate={show ? { opacity: 1, y: '0%', rotate: 0, scale: 1 } : undefined} transition={{ duration: 1.9, delay: .45, ease: EASE, opacity: { duration: .4, delay: .45 } }} className="origin-[50%_90%]">
              <div className="ld-float relative origin-[50%_80%]">
                <img src={`/landing/phone-${language}.webp`} width={1800} height={2037} fetchPriority="high" draggable={false} alt={text('The calendar of the app on a phone: sample subscriptions, each with its past payments and its next one', 'Le calendrier de l’app sur un téléphone : des abonnements d’exemple, avec leurs paiements passés et le prochain')} className="block h-auto w-full select-none" />
                {/* A reflection that crosses the glass, cut to the outline of the phone. */}
                {!still && <span aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ mask: `url(/landing/phone-${language}.webp) 0 0 / 100% 100% no-repeat` }}><span className="ld-glare absolute -inset-x-full inset-y-0 bg-[linear-gradient(118deg,transparent_44.5%,rgba(255,250,226,.34)_48.6%,rgba(255,250,226,.1)_51.2%,rgba(255,250,226,.24)_52.5%,transparent_55.5%)]" /></span>}
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      <div className={`${shell} relative z-20 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-[clamp(24px,5svh,56px)]`}>
        <motion.div style={still ? undefined : { y: cardsY }} className="relative ml-auto flex w-fit justify-end gap-3 max-lg:-mt-[34vw] max-lg:pb-10 sm:gap-6 lg:pointer-events-auto lg:flex-col lg:items-end lg:gap-[calc(var(--p)*1.5)]">
          <Alerts show={show} className="absolute bottom-[calc(100%+22px)] right-0 w-max lg:[@media(max-height:780px)]:[&>li:nth-child(n+2)]:hidden max-lg:bottom-auto max-lg:top-0 max-lg:-translate-y-[calc(100%+12px)]" />
          {[
            { value: 25, label: text('services compared with cheaper offers', 'services comparés à moins cher'), light: true },
            { value: 24, label: text('guides to cancel in time', 'guides pour résilier à temps'), light: false },
          ].map(({ value, label, light }, index) => (
            <motion.div key={value} {...enter(1.2 + index * .2, { opacity: 0, y: 54, rotate: light ? -3 : 3, scale: .95, filter: 'blur(0px)' })} className={light ? 'ld-hover-a' : 'ld-hover-b'}>
              <Tilt turn={9} className={`relative overflow-hidden rounded-[22px] p-[clamp(15px,1.3vw,24px)] max-lg:size-[clamp(132px,38vw,146px)] sm:max-lg:size-[clamp(146px,21vw,190px)] lg:h-[calc(var(--p)*9.4)] lg:w-[calc(var(--p)*19.5)] lg:rounded-[26px] lg:px-[calc(var(--p)*1.6)] lg:py-0 ${light ? 'bg-[#ffffff] text-[#161513] shadow-[0_22px_44px_-24px_rgba(92,62,0,.55)]' : 'bg-[#161513] text-[#ffffff]'}`}>
                {light && <Banana className="ld-swing absolute -bottom-[9%] -right-[14%] w-[62%] bg-[#fbe08a] lg:-right-[7%] lg:w-[38%]" />}
                <Glow className={light ? 'bg-[radial-gradient(circle_at_var(--mx,50%)_var(--my,50%),rgba(249,207,31,.42),transparent_60%)]' : undefined} />
                <p className="relative flex h-full flex-col lg:flex-row lg:items-center lg:gap-[calc(var(--p)*2)]">
                  <Wide className="origin-left text-[clamp(46px,4.1vw,76px)] lg:text-[calc(var(--p)*4.5)]"><Counter value={value} /></Wide>
                  <span className="mt-2.5 max-w-[15ch] text-[14.5px] font-medium leading-[1.3] tracking-[-.015em] text-balance lg:mt-0 lg:text-[clamp(13.5px,calc(var(--p)*1.08),19px)]">{label}</span>
                </p>
              </Tilt>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {!still && <Floor rise={rise} />}
    </section>
  )
}

/** The cards: white, warmed by a drop of yellow. */
const paper = 'bg-[#fffcf0] shadow-[inset_0_0_0_1px_rgba(214,158,10,.24)]'

/** A tall card. It swings up from the floor, plays its scene, and its number slides in from the edge while it crosses the screen. */
function Step({ number, title, children, image, scene, delay }: { number: number; title: string; children: ReactNode; image?: string; scene?: ReactNode; delay: number }) {
  const still = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] })
  const slide = useTransform(scrollYProgress, [.08, .46], ['46%', '0%'])
  const pan = useTransform(scrollYProgress, [0, 1], ['-7%', '7%'])
  return (
    <div ref={box} className="h-full">
      <Rise delay={delay} className="h-full">
        <Tilt className={`relative isolate flex h-[clamp(430px,118vw,520px)] flex-col overflow-hidden rounded-[24px] p-6 sm:max-md:h-[372px] md:h-[clamp(540px,42.4vw,814px)] md:p-[clamp(20px,1.65vw,32px)] ${image ? 'bg-[#23211e] text-[#ffffff]' : paper}`}>
          {image ? (
            <>
              <motion.div style={still ? undefined : { y: pan }} className="pointer-events-none absolute inset-x-0 -top-[8%] -z-20 h-[116%]"><img src={image} alt="" width={840} height={1824} loading="lazy" decoding="async" draggable={false} className="ld-zoom h-full w-full select-none object-cover object-[50%_20%] sm:max-md:object-[50%_30%]" /></motion.div>
              {!still && <span aria-hidden="true" className="ld-glare absolute -inset-x-full inset-y-0 -z-20 bg-[linear-gradient(118deg,transparent_42%,rgba(255,214,90,.5)_48%,rgba(255,240,190,.16)_50.5%,rgba(255,214,90,.34)_52.5%,transparent_58%)]" />}
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(22,21,19,0)_42%,rgba(20,16,8,.82)_66%,rgba(20,16,8,.94))]" />
            </>
          ) : (
            <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden bg-[radial-gradient(92%_58%_at_104%_104%,rgba(249,207,31,.75),rgba(249,207,31,.24)_52%,transparent_76%)] [mask-image:linear-gradient(transparent_30%,#000_70%)]">
              <div className="ld-ribs absolute inset-y-0 -left-4 right-0 bg-[repeating-linear-gradient(61deg,rgba(255,252,240,.95)_0_3px,transparent_3px_11px)]" />
            </div>
          )}
          <Glow className="-z-10 bg-[radial-gradient(circle_at_var(--mx,50%)_var(--my,50%),rgba(249,207,31,.2),transparent_56%)]" />
          {scene && <div className="absolute inset-x-6 top-6 h-[clamp(140px,40vw,178px)] sm:max-md:max-w-[60%] md:inset-x-[clamp(20px,1.65vw,32px)] md:top-[clamp(20px,1.65vw,32px)] md:h-[clamp(212px,18.4vw,360px)]">{scene}</div>}
          <motion.span aria-hidden="true" style={still ? undefined : { x: slide }} className={`pointer-events-none absolute right-[-.05em] -z-10 flex text-[clamp(116px,9.3vw,178px)] ${image ? 'top-[-.1em]' : 'bottom-[-.05em] opacity-80'}`}>
            <Wide className="origin-right !leading-[.86]"><Counter value={number} pad={2} cell="bg-[linear-gradient(160deg,#ffdf63,#f7c60f_55%,#e09c00)] bg-clip-text pr-[.05em] text-transparent" /></Wide>
          </motion.span>
          <Focus delay={delay + .3} className={image ? 'mt-auto' : 'mt-[clamp(170px,48vw,210px)] sm:max-md:mt-auto sm:max-md:max-w-[60%] md:mt-[clamp(236px,20.6vw,396px)]'}>
            <h3 className={`text-[25px] font-medium leading-[1.1] tracking-[-.04em] md:text-[clamp(23px,1.72vw,33px)] ${image ? 'text-[#f9cf1f]' : ''}`}>{title}</h3>
            <p className={`mt-3.5 text-[16.5px] leading-[1.4] tracking-[-.012em] text-pretty md:text-[clamp(15.5px,1.13vw,21px)] ${image ? 'text-[#eceae4]' : 'text-[#4d4636]'}`}>{children}</p>
          </Focus>
        </Tilt>
      </Rise>
    </div>
  )
}

/** True from the moment the element is well inside the screen. */
function useSeen<T extends HTMLElement>(margin = '-14%') {
  const box = useRef<T>(null)
  return [box, useInView(box, { once: true, margin: `0px 0px ${margin} 0px` as never })] as const
}

function Steps() {
  const { language, text } = useText()
  const still = useReducedMotion()
  const box = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] })
  const roll = useTransform(scrollYProgress, [0, 1], [-46, 40]), drift = useTransform(scrollYProgress, [0, 1], [70, -70])
  const [intro, seen] = useSeen<HTMLDivElement>()
  const title = useNear<HTMLHeadingElement>(110)
  const promise = text('we forget nothing.', 'on n’oublie rien.'), echo = text('neither will you.', 'vous non plus.')
  return (
    <section ref={box} id="how" className="relative isolate scroll-mt-[-80px] pt-24 lg:pt-[clamp(110px,11.4vw,190px)]">
      <Reeds className="-left-[14vw] top-[4%] -z-10 h-[1250px] w-[62vw]" />
      <div className={`${shell} grid gap-6 md:grid-cols-3 md:max-lg:gap-4 xl:grid-cols-4`}>
        <div ref={intro} className="relative flex flex-col md:col-span-3 md:max-xl:mb-6 xl:col-span-1">
          <p className="relative pb-[11px] text-[15px] uppercase leading-none tracking-[-.01em] text-[#6e6240]"><Scatter show={seen} text={text('What changes for you', 'Ce qui change pour vous')} /><Rule show={seen} className="origin-left bg-[#f2b705]" /></p>
          <h2 ref={title} aria-label={`${promise} ${echo}`} className="mt-6 [--lean:-5deg] [--lift:-.19em] text-[clamp(34px,9vw,44px)] font-medium leading-[1.08] tracking-[-.045em] xl:text-[clamp(32px,2.72vw,52px)]"><Letters show={seen} delay={.1} text={promise} /> <Letters show={seen} delay={.5} tint={gold} loop="ld-glimmer" text={echo} /></h2>
          <motion.div style={still ? undefined : { rotate: roll, x: drift }} className="my-9 w-[132px] xl:my-auto xl:w-[clamp(120px,9.2vw,170px)]"><Banana className="ld-swing bg-[linear-gradient(120deg,#ffe58a,#f9cf1f)]" /></motion.div>
          <Focus className="grid gap-5 text-[16.5px] leading-[1.4] tracking-[-.012em] text-pretty sm:max-xl:grid-cols-2 sm:max-xl:gap-10 xl:text-[clamp(15.5px,1.13vw,21px)]">
            <p><span className="text-[#7d6c3c]">{text('a subscription is easily forgotten:', 'un abonnement, ça s’oublie vite :')}</span> {text('a series, some storage, a tool you tried once.', 'une série, du stockage, un outil essayé une fois.')}</p>
            <p><span className="text-[#7d6c3c]">{text('Banana Sub puts them all on one page,', 'Banana Sub les réunit sur une seule page,')}</span> {text('with their price, the day they began and their next payment.', 'avec leur prix, leur date de début et leur prochain prélèvement.')}</p>
          </Focus>
        </div>
        <Step number={1} delay={0} scene={<Statement />} title={text('find them all', 'tout repérer')}>{text('drop a bank statement: the payments that come back are found for you. the file stays on your device.', 'déposez un relevé bancaire : les paiements qui reviennent sont trouvés pour vous. le fichier reste sur votre appareil.')}</Step>
        <Step number={2} delay={.12} image={`/landing/savings-${language}.webp`} title={text('pay less', 'payer moins')}>{text('your prices are set against public offers in France. you see the saving over a year before you decide.', 'vos prix sont comparés aux offres publiques en France. vous voyez l’économie sur un an avant de décider.')}</Step>
        <Step number={3} delay={.24} scene={<Checklist />} title={text('cancel in time', 'résilier à temps')}>{text('the last day to act, the steps in order and the official page of the service.', 'le dernier jour pour agir, les étapes dans l’ordre et la page officielle du service.')}</Step>
      </div>
    </section>
  )
}

/** A thin line that draws itself. */
const Rule = ({ show, className }: { show: boolean; className: string }) => {
  const still = useReducedMotion()
  return <motion.span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-px ${className}`} initial={still ? false : { scaleX: 0 }} animate={show ? { scaleX: 1 } : undefined} transition={{ duration: 1.6, delay: .1, ease: EASE }} />
}

function Belief() {
  const { text } = useText()
  const [label, seen] = useSeen<HTMLParagraphElement>()
  return (
    <section className={`${shell} relative py-28 text-center lg:py-[clamp(130px,13vw,220px)]`}>
      <p ref={label} className="relative mx-auto max-w-[900px] pb-[17px] text-[15px] uppercase leading-[1.4] tracking-[-.01em] text-balance text-[#6e6240]"><Scatter show={seen} text={text('A forgotten subscription costs as much as a useful one.', 'Un abonnement oublié coûte autant qu’un abonnement utile.')} /><Rule show={seen} className="bg-[linear-gradient(90deg,transparent,#f2b705_30%,#f2b705_70%,transparent)]" /></p>
      <Lit className="mx-auto mt-7 max-w-[24ch] text-[clamp(28px,7.6vw,40px)] leading-[1.3] tracking-[-.035em] text-balance sm:max-w-[30ch] lg:max-w-[26.2em] lg:text-[clamp(32px,2.72vw,52px)]" parts={[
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
  const seen = useInView(dial, { once: true, amount: .45 })
  const card = 'relative isolate aspect-square overflow-hidden rounded-[24px]'
  const figure = 'text-[clamp(96px,27vw,150px)] sm:text-[clamp(84px,9.3vw,178px)]'
  const note = 'mx-auto mt-4 text-[clamp(16px,1.18vw,22px)] font-medium leading-[1.35] tracking-[-.015em] text-balance'
  return (
    <section className="relative isolate">
      <Reeds className="-right-[12vw] top-[14%] -z-10 h-[1150px] w-[72vw]" />
      <div className={`${shell} grid gap-6 sm:grid-cols-2`}>
        <div ref={dial}><Rise>
          <Tilt turn={5} className={`${card} ${paper}`}>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(90%_34%_at_50%_106%,rgba(249,207,31,.75),transparent)]" />
            <Banana className="ld-swing absolute -right-[7%] -top-[5%] w-[27%] bg-[#fbe08a]" />
            <Glow className="-z-10 bg-[radial-gradient(circle_at_var(--mx,50%)_var(--my,50%),rgba(249,207,31,.34),transparent_52%)]" />
            <svg viewBox="0 0 600 600" aria-hidden="true" className="absolute inset-0 -rotate-90">
              <defs>
                <linearGradient id="dial-tone" x1="1" x2="0" y1="0" y2="0"><stop stopColor="#f9cf1f" /><stop offset=".5" stopColor="#f2b705" /><stop offset="1" stopColor="#d18f00" /></linearGradient>
                <mask id="dial-year" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="600"><motion.circle cx="300" cy="300" r={RADIUS} fill="none" stroke="#ffffff" strokeWidth="40" style={{ pathLength: still ? 1 : year }} /></mask>
              </defs>
              {/* Sixty marks, five for each month. */}
              <circle cx="300" cy="300" r={RADIUS} fill="none" stroke="#eedfae" strokeWidth="25" strokeDasharray={`2.6 ${TURN / 60 - 2.6}`} strokeDashoffset="1.3" />
              <circle cx="300" cy="300" r={RADIUS} fill="none" stroke="url(#dial-tone)" strokeWidth="25" strokeDasharray={`2.6 ${TURN / 60 - 2.6}`} strokeDashoffset="1.3" mask="url(#dial-year)" />
            </svg>
            <Orbit radius={RADIUS} seen={seen} />
            <div className="relative grid h-full place-content-center text-center">
              <p><Wide className={figure}><Counter value={12} /></Wide><span className={`block max-w-[22ch] ${note}`}>{text('months of payments, at a single glance', 'mois de paiements, d’un seul coup d’œil')}</span></p>
            </div>
          </Tilt>
        </Rise></div>
        <Rise delay={.12}>
          <Tilt turn={5} className={`${card} bg-[radial-gradient(70%_80%_at_50%_44%,#f9cf1f,#ffe06a_52%,#fff6d2)]`}>
            <Reeded />
            <div className="relative grid h-full place-content-center pb-[3%] text-center">
              <p><Wide className={figure}><Counter value={0} down /></Wide><span className={`block max-w-[25ch] ${note}`}>{text('access to your bank. you give a file, or you type it in.', 'accès à votre banque. vous donnez un fichier, ou vous saisissez.')}</span></p>
            </div>
          </Tilt>
        </Rise>
      </div>
    </section>
  )
}

/** The page ends as it began: the white melts back into the yellow, and the sign-up of the hero comes back. */
function Start() {
  const { text } = useText()
  const [box, seen] = useSeen<HTMLDivElement>('-16%')
  const title = useNear<HTMLHeadingElement>(170)
  const lines = [text('Your money', 'Vos sous'), text('stays with you', 'restent chez vous')]
  return (
    <section id="start" className="relative pb-20 pt-40 lg:pb-[clamp(72px,7vw,120px)] lg:pt-[clamp(210px,18vw,320px)]">
      <div ref={box} className={`${shell} flex flex-col gap-9 lg:flex-row lg:items-end lg:justify-between lg:gap-12`}>
        <h2 ref={title} aria-label={lines.join(' ')} className="text-[clamp(38px,11.6vw,92px)] font-medium leading-[.98] tracking-[-.055em] [--lean:-5deg] [--lift:-.16em] lg:text-[clamp(60px,8.4vw-24px,134px)]">{lines.map((line, index) => <span key={line} className="block whitespace-nowrap"><Letters text={line} show={seen} delay={index * .12} /></span>)}</h2>
        <div className="w-full max-w-[400px] flex-none lg:w-[400px] lg:pb-[.8vw]">
          <Focus show={seen} delay={.45}><QuickSignup /></Focus>
          <Focus show={seen} delay={.62}><p className="mt-4 pl-6 text-[15px] font-medium leading-[1.5] tracking-[-.012em]"><span className="block text-balance">{text('Pro €4.99, Premium €8.99, Custom from €6.99 a month.', 'Pro 4,99 €, Premium 8,99 €, Custom dès 6,99 € par mois.')}</span> <span className="block">{text('You stop whenever you like.', 'Vous arrêtez quand vous voulez.')}</span></p></Focus>
        </div>
      </div>
    </section>
  )
}

const year = new Date().getFullYear()

function Footer() {
  const { text } = useText()
  const { language, setLanguage } = useLanguage()
  const name = useNear<HTMLDivElement>(230)
  const still = useReducedMotion()
  const [word, seen] = useSeen<HTMLDivElement>('0%')
  const [panel, here] = useSeen<HTMLDivElement>('-12%')
  const groups: { title: string; links: [to: string, label: string][] }[] = [
    { title: text('Discover', 'Découvrir'), links: [['/features', text('Coming next', 'Prochainement')], ['/about', text('About', 'À propos')], ['/help', text('Help', 'Aide')]] },
    { title: text('Your contract', 'Votre contrat'), links: [['/cancel-subscription', text('Cancel your contract', 'Résilier votre contrat')], ['/withdraw', text('Withdraw from contract', 'Se rétracter du contrat')], ['/sales-terms', text('Terms of sale', 'Conditions de vente')]] },
    { title: text('Legal', 'Légal'), links: [['/terms', text('Terms of service', 'Conditions d’utilisation')], ['/privacy', text('Privacy', 'Confidentialité')], ['/legal-notice', text('Legal notice', 'Mentions légales')]] },
  ]
  return (
    <footer className="relative">
      {/* The yellow starts behind the section above, and has no edge at its top. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[calc(100%+500px)] bg-[linear-gradient(#ffe36e,#f9cf1f)] [mask-image:linear-gradient(transparent,rgba(0,0,0,.18)_12%,rgba(0,0,0,.62)_28%,#000_46%)] lg:h-[calc(100%+clamp(470px,38vw,720px))]"><Reeded even /></div>
      <div ref={panel} className={shell}>
        {/* No blur here: it would switch off the frosted glass. */}
        <motion.div initial={still ? false : { opacity: 0, y: 56 }} animate={here ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 1.4, ease: [.22, 1, .36, 1] }} className="relative z-10 rounded-[30px] bg-[rgba(255,255,255,.6)] p-6 shadow-[inset_0_0_0_1px_rgba(255,255,255,.65),0_30px_60px_-34px_rgba(110,74,0,.6)] backdrop-blur-[22px] backdrop-saturate-[1.6] sm:p-9 lg:p-[clamp(36px,3vw,52px)]">
          <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
            <div className="flex flex-col items-start gap-5 lg:justify-between">
              <Focus show={here} delay={.25}><Link to="/" aria-label="Banana Sub" className="flex items-center gap-2.5 rounded-full">
                <img src="/banana_logo.png" alt="" width={52} height={32} loading="lazy" draggable={false} className="ld-peel h-8 w-auto" />
                <span className="text-[24px] font-semibold tracking-[-.04em]">Banana Sub</span>
              </Link></Focus>
              <Focus show={here} delay={.4}><div role="group" aria-label={text('Language', 'Langue')} className="flex rounded-full bg-[rgba(22,21,19,.08)] p-1">
                {(['fr', 'en'] as const).map((id) => <button key={id} type="button" lang={id} aria-pressed={language === id} onClick={() => setLanguage(id)} className={`relative h-11 rounded-full px-5 text-[15px] font-medium tracking-[-.01em] transition-colors duration-300 ${language === id ? 'text-[#ffffff]' : ''}`}>{language === id && <motion.span layoutId="landing-language" aria-hidden="true" className="absolute inset-0 rounded-full bg-[#000000]" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}<span className="relative">{id === 'fr' ? 'Français' : 'English'}</span></button>)}
              </div></Focus>
            </div>
            <nav aria-label={text('Footer', 'Pied de page')} className="grid grid-cols-1 gap-x-8 gap-y-8 min-[430px]:grid-cols-2 sm:grid-cols-3 lg:gap-x-[clamp(40px,4.4vw,84px)]">
              {groups.map(({ title, links }, column) => (
                <div key={title}>
                  <Focus show={here} delay={.35 + column * .12}><h3 className="text-[15px] tracking-[-.01em] text-[#5c4a12]">{title}</h3></Focus>
                  <ul className="mt-2">{links.map(([to, label], row) => <li key={to}><Focus show={here} delay={.43 + column * .12 + row * .08}><Link to={to} className="inline-flex min-h-11 items-center text-[16.5px] font-medium tracking-[-.015em]"><Roll>{label}</Roll></Link></Focus></li>)}</ul>
                </div>
              ))}
            </nav>
          </div>
        </motion.div>
        <Focus show={seen} className="relative z-10"><p className="mt-5 text-center text-[14.5px] font-medium tracking-[-.01em]">© {year} Banana Sub</p></Focus>
      </div>
      <div ref={word} aria-hidden="true" className="mt-4 select-none overflow-clip">
        <div ref={name} className="flex h-[.79em] items-start justify-center whitespace-nowrap text-[18.7vw] font-semibold leading-[.86] tracking-[-.065em] [--lean:-4deg] [--lift:-.05em]"><p className="-ml-[.06em]"><Letters text="banana sub" show={seen} step={.05} edge={false} /></p></div>
      </div>
    </footer>
  )
}
