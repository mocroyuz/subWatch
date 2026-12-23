/** Movement of the landing page. Everything here stands still when the visitor asked for less motion. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'

export const EASE = [.19, 1, .22, 1] as const

/** True once the opening splash of the site is leaving: the entrance must not play behind it. */
export function useCurtain() {
  const [open, setOpen] = useState(() => !document.getElementById('initial-boot'))
  useEffect(() => {
    if (open) return
    const check = () => {
      const splash = document.getElementById('initial-boot')
      if (!splash || splash.classList.contains('boot-screen--leaving')) setOpen(true)
    }
    const watch = new MutationObserver(check)
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
    const late = window.setTimeout(() => setOpen(true), 5000)
    check()
    return () => { watch.disconnect(); window.clearTimeout(late) }
  }, [open])
  return open
}

/** Comes into focus as it enters the screen. */
export function Focus({ children, className, delay = 0, as = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' }) {
  const still = useReducedMotion()
  const Tag = motion[as]
  return (
    <Tag className={className} initial={still ? false : { opacity: 0, y: 34, filter: 'blur(10px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.15, delay, ease: EASE }}>{children}</Tag>
  )
}

/** Lines that slide up from behind an edge, one after the other. */
export function Lines({ lines, show = true, delay = 0, className = '' }: { lines: string[]; show?: boolean; delay?: number; className?: string }) {
  const still = useReducedMotion()
  return lines.map((line, index) => (
    <span key={line} className={`-mb-[.16em] block overflow-hidden pb-[.16em] ${className}`}>
      <motion.span className="block will-change-transform" initial={still ? false : { y: '112%', rotate: 2.5 }} animate={show ? { y: '0%', rotate: 0 } : undefined} transition={{ duration: 1.35, delay: delay + index * .1, ease: EASE }} style={{ transformOrigin: '0 100%' }}>{line}</motion.span>
    </span>
  ))
}

function Word({ children, progress, from, to }: { children: string; progress: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(progress, [from, to], [.2, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}

/** A paragraph that inks itself in, word by word, at the pace of the scroll. */
export function Inked({ text, className }: { text: string; className?: string }) {
  const still = useReducedMotion()
  const box = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start 88%', 'end 58%'] })
  const words = text.split(' ')
  return (
    <p ref={box} className={className}>
      {still ? text : words.map((word, index) => <Word key={index} progress={scrollYProgress} from={index / words.length * .86} to={index / words.length * .86 + .14}>{word}</Word>)}
    </p>
  )
}

/** Runs up (or down) to its value the first time it is seen. */
export function Count({ to, from = 0 }: { to: number; from?: number }) {
  const still = useReducedMotion()
  const box = useRef<HTMLSpanElement>(null)
  const seen = useInView(box, { once: true, margin: '0px 0px -14% 0px' })
  const [value, setValue] = useState(still ? to : from)
  useEffect(() => {
    if (!seen || still) return
    const run = animate(from, to, { duration: 1.7, ease: EASE, onUpdate: (now) => setValue(Math.round(now)) })
    return () => run.stop()
  }, [seen, still, from, to])
  return <span ref={box} className="tabular-nums"><span aria-hidden="true">{value}</span><span className="sr-only">{to}</span></span>
}

/** A dark section that starts as a rounded sheet and spreads to the edges while it comes up. */
export function Sheet({ children, className, ...rest }: { children: ReactNode; className: string; id?: string; 'data-tone': string; 'data-foot': string }) {
  const still = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'start 12%'] })
  const side = useTransform(scrollYProgress, [0, 1], [5, 0])
  const round = useTransform(scrollYProgress, [0, .8, 1], [56, 40, 0])
  const clipPath = useTransform(() => `inset(0 ${side.get()}% 0 ${side.get()}% round ${round.get()}px ${round.get()}px 0 0)`)
  return <motion.div ref={box} className={className} style={still ? undefined : { clipPath }} {...rest}>{children}</motion.div>
}

/** Blur that grows towards the bottom: each layer covers a lower slice and blurs twice as much. */
export function SoftEdge({ className = '', strength = 1 }: { className?: string; strength?: number }) {
  const layers = [1.5, 4, 9, 16]
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      {layers.map((size, index) => {
        const start = index * 20
        const mask = `linear-gradient(transparent ${start}%, #000 ${start + 26}%)`
        const blur = `blur(${size * strength}px)`
        return <div key={size} className="absolute inset-0" style={{ backdropFilter: blur, WebkitBackdropFilter: blur, maskImage: mask, WebkitMaskImage: mask } as CSSProperties} />
      })}
    </div>
  )
}

/** What lies under the header and at the foot of the screen, read from the data-tone and data-foot of the sections. */
export function useTones() {
  const [tones, setTones] = useState({ scrolled: false, top: 'dark', foot: 'light' })
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const under = (key: 'tone' | 'foot', y: number, fallback: string) => {
        let found = fallback
        document.querySelectorAll<HTMLElement>(`[data-${key}]`).forEach((element) => {
          const box = element.getBoundingClientRect()
          if (box.top <= y && box.bottom > y) found = element.dataset[key]!
        })
        return found
      }
      const next = { scrolled: scrollY > 24, top: under('tone', 44, 'light'), foot: under('foot', innerHeight - 70, 'light') }
      setTones((now) => now.scrolled === next.scrolled && now.top === next.top && now.foot === next.foot ? now : next)
    }
    const ask = () => { frame ||= requestAnimationFrame(read) }
    read()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
  }, [])
  return tones
}
