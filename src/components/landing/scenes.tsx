/** The small scenes of the landing page. They are decoration: hidden from screen readers, and still when less motion is asked for. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion, type MotionValue } from 'motion/react'
import { useText } from '../tools/kit'
import { CALM, EASE, useTorch } from './motion'

/** The black of the opening splash fades away. Without a splash, there is nothing to fade. */
export function Blinds({ open }: { open: boolean }) {
  const still = useReducedMotion()
  const [gone, setGone] = useState(() => typeof document === 'undefined' || !document.getElementById('initial-boot'))
  if (still || gone) return null
  return <motion.div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 bg-[#080808]" initial={{ opacity: 1 }} animate={open ? { opacity: 0 } : undefined} transition={{ duration: .6, ease: 'easeInOut' }} onAnimationComplete={() => setGone(true)} />
}

/** The white of the page climbs like a mist over the yellow while the hero leaves. */
export const Floor = ({ rise }: { rise: MotionValue<number> }) => (
  <motion.div aria-hidden="true" style={{ scaleY: rise }} className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[78%] origin-bottom bg-[linear-gradient(to_top,#ffffff_40%,rgba(255,255,255,.8)_58%,rgba(255,255,255,.34)_80%,transparent)]" />
)

/** Reeds that slide in front of a lamp. The lamp drifts, and a second one follows the mouse. */
export function Reeds({ className }: { className: string }) {
  const box = useTorch<HTMLDivElement>()
  return (
    <div ref={box} aria-hidden="true" className={`pointer-events-none absolute overflow-hidden [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,#000_26%_74%,transparent),linear-gradient(transparent,#000_20%_80%,transparent)] ${className}`}>
      <div className="ld-lamp absolute inset-[7%] bg-[radial-gradient(closest-side,rgba(249,207,31,.55),rgba(249,207,31,.2)_58%,transparent)]" />
      <div className="ld-torch size-[620px] bg-[radial-gradient(closest-side,rgba(249,207,31,.5),rgba(249,207,31,.16)_55%,transparent)]" />
      <div className="absolute inset-y-0 -left-5 right-0 bg-[repeating-linear-gradient(90deg,#ffffff_0_2px,rgba(255,255,255,.45)_2px_7px,transparent_7px_20px)]" />
    </div>
  )
}

/** Gold dust in the light. It drifts up, and follows the scroll with a little delay. */
export function Dust() {
  const still = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const sheet = canvas.current, pen = sheet?.getContext('2d')
    if (!sheet || !pen || still) return
    const ratio = Math.min(devicePixelRatio || 1, 2)
    const motes = Array.from({ length: innerWidth < 700 ? 30 : 74 }, () => ({ x: Math.random(), y: Math.random(), near: .3 + Math.random() * .7, phase: Math.random() * 6.28 }))
    const fit = () => { sheet.width = innerWidth * ratio; sheet.height = innerHeight * ratio }
    let frame = 0
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      // The hero hides this canvas: nothing to draw while it fills the screen.
      if (scrollY < innerHeight * .25) return
      const time = now / 1000, { width, height } = sheet
      pen.clearRect(0, 0, width, height)
      for (const { x, y, near, phase } of motes) {
        const down = (y - time * .012 * near - scrollY / innerHeight * .22 * near) % 1
        pen.globalAlpha = (.1 + .5 * (.5 + .5 * Math.sin(time * (.6 + near) + phase))) * near
        pen.fillStyle = '#f2b705'
        pen.beginPath()
        pen.arc((x + .012 * Math.sin(time * .3 + phase)) * width, (down < 0 ? down + 1 : down) * height, near * 1.5 * ratio, 0, 6.29)
        pen.fill()
      }
    }
    fit()
    addEventListener('resize', fit)
    frame = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', fit) }
  }, [still])
  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full" />
}

/** The same sample subscriptions as on the phone. */
const SOON = [['iCloud+', 'icloud', 2], ['Netflix', 'netflix', 4], ['Claude Pro', 'anthropic', 6], ['Spotify', 'spotify', 9], ['Dropbox', 'dropbox', 12]] as const

/** The alerts of the app, that come out of the phone one after the other. */
export function Alerts({ show, className }: { show: boolean; className: string }) {
  const { text } = useText()
  const still = useReducedMotion()
  const [turn, setTurn] = useState(-1)
  useEffect(() => {
    if (!show || still) return
    const first = window.setTimeout(() => setTurn(0), 3400)
    const next = window.setInterval(() => { if (!document.hidden && scrollY < innerHeight) setTurn((value) => value + 1) }, 4600)
    return () => { window.clearTimeout(first); window.clearInterval(next) }
  }, [show, still])
  const live = still ? [0] : [turn, turn - 1].filter((value) => value >= 0)
  return (
    <ul aria-hidden="true" className={`flex flex-col-reverse items-end gap-2.5 ${className}`}>
      <AnimatePresence initial={false} mode="popLayout">
        {live.map((value, index) => {
          const [name, logo, days] = SOON[value % SOON.length]!
          return (
            <motion.li key={value} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: index ? .92 : 1, y: 0, scale: index ? .96 : 1 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 1.1, ease: CALM }}
              className="flex origin-right items-center gap-3 rounded-[19px] bg-[rgba(255,253,244,.9)] p-2 pr-5 text-[#161513] shadow-[inset_0_0_0_1px_rgba(255,255,255,.6),0_22px_44px_-20px_rgba(92,62,0,.6)] backdrop-blur-[14px] max-sm:[&:nth-child(n+2)]:hidden">
              <span className="grid size-[42px] place-items-center rounded-[13px] bg-[#161513]"><img src={`/logos/${logo}.svg`} alt="" width={22} height={22} /></span>
              <span className="grid text-[14px] font-medium leading-[1.25] tracking-[-.015em]"><span className="font-semibold">{name}</span>{text(`renews in ${days} days`, `se renouvelle dans ${days} jours`)}</span>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

const FOUND = [['Netflix', 'netflix', 14.99], ['Spotify', 'spotify', 12.14], ['iCloud+', 'icloud', 2.99]] as const

/** What a bank statement gives: the subscriptions come out one after the other, and their total grows with them. Played once, then still. */
export function Findings() {
  const { language, text } = useText()
  const still = useReducedMotion() ?? false
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box, { once: true, amount: .6 })
  const [found, setFound] = useState(still || typeof document === 'undefined' ? FOUND.length : 0)
  useEffect(() => {
    if (!seen || still || found === FOUND.length) return
    const next = window.setTimeout(() => setFound((value) => value + 1), found ? 620 : 450)
    return () => window.clearTimeout(next)
  }, [seen, still, found])
  const money = (value: number) => new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: 'EUR' }).format(value)
  return (
    <div ref={box} aria-hidden="true" className="absolute inset-0 flex flex-col justify-center gap-[clamp(10px,1.35vw,24px)] tabular-nums">
      <p className="flex items-baseline gap-2.5">
        <span className="text-[clamp(32px,2.75vw,52px)] font-medium leading-none tracking-[-.05em]">{money(FOUND.slice(0, found).reduce((sum, [, , price]) => sum + price, 0))}</span>
        <span className="text-[14px] tracking-[-.01em] text-[#4d4636]">{text('a month', 'par mois')}</span>
      </p>
      <ul className="grid gap-[clamp(5px,.5vw,9px)]">
        {FOUND.map(([name, logo, price], index) => (
          <li key={name} className={`flex h-[clamp(33px,2.95vw,54px)] items-center gap-2.5 rounded-[clamp(11px,.95vw,17px)] bg-[#ffffff] pl-[5px] pr-3 text-[clamp(13.5px,.98vw,18px)] font-medium tracking-[-.015em] shadow-[0_0_0_1px_rgba(214,158,10,.16),0_10px_20px_-14px_rgba(110,74,0,.5)] transition-[opacity,transform] duration-[.8s] ease-[cubic-bezier(.3,.08,.45,1)] ${index < found ? '' : 'translate-y-2 opacity-0'}`}>
            <span className="grid aspect-square h-[calc(100%-10px)] flex-none place-items-center rounded-[clamp(7px,.6vw,11px)] bg-[#161513]"><img src={`/logos/${logo}.svg`} alt="" width={16} height={16} loading="lazy" draggable={false} className="h-auto w-[56%]" /></span>
            <span className="flex-1">{name}</span><span className="text-[#6e6240]">{money(price)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The days run out, the steps get done one after the other: cancelled in time. */
export function Checklist() {
  const { text } = useText()
  const still = useReducedMotion() ?? false
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box, { amount: .4 })
  const [done, setDone] = useState(still ? 3 : 0)
  useEffect(() => {
    if (!seen || still) return
    const next = window.setTimeout(() => setDone((value) => (value + 1) % 4), done === 3 ? 3000 : 1350)
    return () => window.clearTimeout(next)
  }, [seen, still, done])
  const steps = [text('sign in to the account', 'se connecter au compte'), text('cancel the subscription', 'annuler l’abonnement'), text('check the confirmation', 'vérifier la confirmation')]
  const left = 3 - done
  const caption = left === 0 ? text('cancelled in time', 'résilié à temps') : left === 1 ? text('day left to act', 'jour pour agir') : text('days left to act', 'jours pour agir')
  return (
    <div ref={box} aria-hidden="true" className="absolute inset-0 flex flex-col justify-center gap-[clamp(9px,1vw,18px)]">
      <div className="flex items-center gap-3">
        <span className="relative grid h-[46px] w-[38px] overflow-hidden">
          <AnimatePresence initial={false}>
            <motion.span key={left} className="absolute inset-0 grid place-items-center text-[46px] font-medium leading-none tracking-[-.04em]" initial={{ y: '100%' }} animate={{ y: '0%' }} exit={{ y: '-100%' }} transition={{ duration: .7, ease: EASE }}>
              {left || <Check className="size-9" now />}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="text-[14px] tracking-[-.01em] text-[#4d4636]">{caption}</span>
      </div>
      <ul className="grid gap-[clamp(7px,.75vw,14px)]">
        {steps.map((step, index) => (
          <li key={step} className={`flex items-center gap-2.5 text-[clamp(13px,.94vw,17px)] tracking-[-.01em] transition-colors duration-500 ${index < done ? 'text-[#161513]' : 'text-[#857648]'}`}>
            <span className={`relative grid size-[19px] flex-none place-items-center rounded-full transition-[background-color,box-shadow] duration-500 ${index < done ? 'bg-[#f9cf1f] text-[#161513]' : 'shadow-[inset_0_0_0_1.5px_#d9bf6c]'}`}>
              {index < done && <Check className="size-3" now={!still} />}
              {index === done - 1 && !still && <motion.span key={done} className="absolute inset-0 rounded-full bg-[#f9cf1f]" initial={{ scale: 1, opacity: .7 }} animate={{ scale: 2.7, opacity: 0 }} transition={{ duration: .9, ease: EASE }} />}
            </span>
            {step}
          </li>
        ))}
      </ul>
    </div>
  )
}

const Check = ({ className, now }: { className: string; now: boolean }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <motion.path d="M2.4 6.4 5 8.9l4.7-5.6" initial={now ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: .45, delay: .12, ease: 'easeOut' }} />
  </svg>
)

/** Payments of the year, on the dial. `at` is the moment of the year, from 0 to 1. */
const PAID = [['spotify', .11], ['icloud', .31], ['netflix', .47], ['anthropic', .68], ['dropbox', .86]] as const

/** A ray turns around the dial. Each payment answers when it passes. */
export function Orbit({ radius, seen }: { radius: number; seen: boolean }) {
  const still = useReducedMotion()
  const turn = 2 * Math.PI * radius
  const marks = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'><circle cx='300' cy='300' r='${radius}' fill='none' stroke='#fff' stroke-width='25' stroke-dasharray='3 ${turn / 60 - 3}' stroke-dashoffset='1.5' transform='rotate(-90 300 300)'/></svg>`)}") center / 100% 100% no-repeat`
  return (
    <div aria-hidden="true" className="absolute inset-0">
      {!still && (
        <div className={`absolute inset-0 transition-opacity delay-700 duration-1000 ${seen ? '' : 'opacity-0'}`} style={{ mask: marks }}>
          <div className="ld-turn absolute inset-0 bg-[conic-gradient(transparent_58%,rgba(168,106,0,.9)_99.4%,transparent)]" />
        </div>
      )}
      {PAID.map(([logo, at], index) => {
        const angle = at * 2 * Math.PI, reach = radius / 6
        return (
          <motion.span key={logo} className="absolute size-[7.2%]" style={{ left: `${50 + Math.sin(angle) * reach - 3.6}%`, top: `${50 - Math.cos(angle) * reach - 3.6}%`, '--at': at } as CSSProperties} initial={still ? false : { opacity: 0 }} animate={seen ? { opacity: 1 } : undefined} transition={{ duration: .6, delay: .2 + index * .07, ease: CALM }}>
            <span className="absolute inset-0 grid place-items-center rounded-full bg-[#161513] shadow-[0_0_0_5px_#fffcf0]"><img src={`/logos/${logo}.svg`} alt="" className="size-[54%]" loading="lazy" /></span>
          </motion.span>
        )
      })}
    </div>
  )
}

/** The banana of the logo, reduced to its outline. */
export const Banana = ({ className, style }: { className: string; style?: CSSProperties }) => (
  <span aria-hidden="true" className={`pointer-events-none block aspect-[715/433] ${className}`} style={{ mask: 'url(/banana_logo.webp) center / contain no-repeat', ...style }} />
)

/** Wide figures, as in the headlines of the page. */
export const Wide = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`inline-block scale-x-[1.2] font-medium leading-none tracking-[-.045em] ${className}`}>{children}</span>
