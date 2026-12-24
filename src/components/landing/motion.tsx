/** Movement of the landing page. Everything here stands still when the visitor asked for less motion. */
import { Fragment, useEffect, useRef, useState, type CSSProperties, type PointerEvent as Pointer, type ReactNode } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'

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

/** True as soon as the page has left its top. */
export function useScrolled(from = 24) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const read = () => setScrolled(scrollY > from)
    read()
    addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [from])
  return scrolled
}

/** Comes into focus as it enters the screen. */
export function Focus({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const still = useReducedMotion()
  return (
    <motion.div className={className} initial={still ? false : { opacity: 0, y: 44, filter: 'blur(10px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.2, delay, ease: EASE }}>{children}</motion.div>
  )
}

/** True with a real mouse, when motion is welcome. */
export function useMouse() {
  const still = useReducedMotion() ?? false
  const [mouse] = useState(() => matchMedia('(hover: hover) and (pointer: fine)').matches)
  return mouse && !still
}

/** Runs once per frame while the mouse moves over the page. */
function follow(paint: (x: number, y: number) => void) {
  let frame = 0, x = 0, y = 0
  const move = (event: PointerEvent) => { x = event.clientX; y = event.clientY; frame ||= requestAnimationFrame(() => { frame = 0; paint(x, y) }) }
  addEventListener('pointermove', move, { passive: true })
  return () => { cancelAnimationFrame(frame); removeEventListener('pointermove', move) }
}

/** Tells every letter inside how close the mouse is. */
export function useNear<T extends HTMLElement>(reach: number) {
  const box = useRef<T>(null)
  const mouse = useMouse()
  useEffect(() => {
    if (!mouse) return
    let close = false
    return follow((x, y) => {
      const area = box.current?.getBoundingClientRect()
      if (!area) return
      const inside = x > area.left - reach && x < area.right + reach && y > area.top - reach && y < area.bottom + reach
      if (!inside && !close) return
      close = inside
      const letters = [...box.current!.querySelectorAll<HTMLElement>('.ld-letter')]
      const places = letters.map((letter) => letter.parentElement!.getBoundingClientRect())
      letters.forEach((letter, index) => {
        const { left, top, width, height } = places[index]!
        letter.style.setProperty('--near', inside ? Math.max(0, 1 - Math.hypot(x - left - width / 2, y - top - height / 2) / reach).toFixed(3) : '0')
      })
    })
  }, [mouse, reach])
  return box
}

/** Gives the place of the mouse to the `ld-torch` inside, in pixels. */
export function useTorch<T extends HTMLElement>() {
  const box = useRef<T>(null)
  const mouse = useMouse()
  useEffect(() => {
    if (!mouse) return
    return follow((x, y) => {
      const area = box.current?.getBoundingClientRect()
      if (!area || area.bottom < -200 || area.top > innerHeight + 200) return
      const inside = x > area.left && x < area.right && y > area.top && y < area.bottom
      box.current!.style.setProperty('--tx', `${Math.round(x - area.left)}px`)
      box.current!.style.setProperty('--ty', `${Math.round(y - area.top)}px`)
      box.current!.style.setProperty('--on', inside ? '1' : '0')
    })
  }, [mouse])
  return box
}

/** The yellow of the headlines, from pale to deep. */
export const gold = (at: number) => at < .48 ? `color-mix(in oklab, #ffe58a, #f9cf1f ${Math.round(at / .48 * 100)}%)` : `color-mix(in oklab, #f9cf1f, #dfa308 ${Math.round((at - .48) / .52 * 100)}%)`

/** A text cut into letters. They rise one by one from behind an edge, then lift under the mouse (with useNear). The heading around it needs an `aria-label`. */
export function Letters({ text, show, delay = 0, step = .022, edge = true, loop = '', tint }: { text: string; show: boolean; delay?: number; step?: number; edge?: boolean; loop?: string; tint?: (at: number) => string }) {
  const still = useReducedMotion()
  const words = text.split(' ')
  const starts = words.map((_, at) => words.slice(0, at).reduce((sum, word) => sum + word.length + 1, 0))
  return (
    <span aria-hidden="true">
      {words.map((word, at) => (
        <Fragment key={at}>
          {at > 0 && ' '}
          <span className={`inline-block whitespace-nowrap ${edge ? '-my-[.24em] overflow-y-clip py-[.24em] align-top' : ''}`}>
            {[...word].map((letter, spot) => {
              const index = starts[at]! + spot
              return (
                <motion.span key={spot} className="inline-block origin-bottom-left" initial={still ? false : { y: '128%', rotate: 10 }} animate={show ? { y: '0%', rotate: 0 } : undefined} transition={{ duration: 1.25, delay: delay + index * step, ease: EASE }}>
                  <span className={`ld-letter ${loop} ${letter === '’' ? '-mx-[.035em]' : ''}`} style={{ '--i': index, '--tone': tint?.(index / Math.max(text.length - 1, 1)), color: tint && 'var(--tone)' } as CSSProperties}>{letter}</span>
                </motion.span>
              )
            })}
          </span>
        </Fragment>
      ))}
    </span>
  )
}

/** Capitals that light up in no particular order. */
export function Scatter({ text, show }: { text: string; show: boolean }) {
  const still = useReducedMotion()
  return [...text].map((letter, index) => <span key={index} style={still ? undefined : { opacity: show ? 1 : 0, transition: `opacity .6s ${index * 7919 % 97 / 97 * .9}s` }}>{letter}</span>)
}

/** Leans towards the mouse. What sits inside reads the place of the pointer in `--mx` and `--my`. */
export function Tilt({ children, className = '', turn = 6 }: { children: ReactNode; className?: string; turn?: number }) {
  const mouse = useMouse()
  const x = useSpring(0, { stiffness: 170, damping: 17 }), y = useSpring(0, { stiffness: 170, damping: 17 })
  const rotateY = useTransform(x, (value) => value * turn), rotateX = useTransform(y, (value) => value * -turn)
  const move = (event: Pointer<HTMLDivElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const across = (event.clientX - left) / width, down = (event.clientY - top) / height
    x.set(across * 2 - 1); y.set(down * 2 - 1)
    event.currentTarget.style.setProperty('--mx', `${across * 100}%`); event.currentTarget.style.setProperty('--my', `${down * 100}%`)
  }
  if (!mouse) return <div className={className}>{children}</div>
  return <motion.div className={`group/tilt ${className}`} style={{ rotateX, rotateY, transformPerspective: 1100 }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0) }}>{children}</motion.div>
}

/** The light under the pointer, on a card that leans. */
export const Glow = ({ className = 'bg-[radial-gradient(circle_at_var(--mx,50%)_var(--my,50%),rgba(249,207,31,.22),transparent_56%)]' }: { className?: string }) => <span aria-hidden="true" className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/tilt:opacity-100 ${className}`} />

/** A button that comes to the mouse. */
export function Magnet({ children, className = 'inline-block', pull = .26 }: { children: ReactNode; className?: string; pull?: number }) {
  const mouse = useMouse()
  const x = useSpring(0, { stiffness: 230, damping: 14, mass: .5 }), y = useSpring(0, { stiffness: 230, damping: 14, mass: .5 })
  const move = (event: Pointer<HTMLSpanElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    x.set((event.clientX - left - width / 2) * pull); y.set((event.clientY - top - height / 2) * Math.max(pull, .26))
  }
  return <motion.span className={className} style={{ x, y }} onPointerMove={mouse ? move : undefined} onPointerLeave={() => { x.set(0); y.set(0) }}>{children}</motion.span>
}

/** A label that rolls over when its link or button is hovered. */
export const Roll = ({ children }: { children: string }) => <span className="ld-roll"><span>{children}</span><span aria-hidden="true">{children}</span></span>

/** A band of light that crosses a button from time to time. The button must hide what overflows. */
export const Sheen = ({ className = 'via-[rgba(255,255,255,.28)]' }: { className?: string }) => <span aria-hidden="true" className={`ld-sheen pointer-events-none absolute inset-y-0 left-0 w-[34%] bg-linear-to-r from-transparent to-transparent ${className}`} />

/** Swings up from the floor as it enters the screen. */
export function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const still = useReducedMotion()
  return (
    <motion.div className={`origin-bottom ${className}`} initial={still ? false : { opacity: 0, y: 150, rotateX: -42, scale: .88, transformPerspective: 1200 }} whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1, transformPerspective: 1200 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 1.45, delay, ease: EASE, opacity: { duration: .7, delay } }}>{children}</motion.div>
  )
}

function Word({ children, progress, from, color }: { children: string; progress: MotionValue<number>; from: number; color?: string }) {
  const opacity = useTransform(progress, [from, from + .13], [.13, 1]), y = useTransform(progress, [from, from + .13], ['.42em', '0em'])
  const filter = useTransform(progress, [from, from + .13], ['blur(5px)', 'blur(0px)'])
  return <><motion.span className="inline-block" style={{ opacity, y, filter }}><span className={color && 'ld-glimmer'} style={{ '--i': Math.round(from * 60), '--tone': color, color } as CSSProperties}>{children}</span></motion.span> </>
}

/** A sentence that lights up word by word, at the pace of the scroll. Strong words go from pale to deep yellow. */
export function Lit({ parts, className }: { parts: { text: string; strong?: boolean }[]; className?: string }) {
  const still = useReducedMotion()
  const box = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start 86%', 'end 52%'] })
  const words = parts.flatMap(({ text, strong }) => {
    const list = text.trim().split(' ')
    return list.map((word, index) => ({ word, color: strong ? `color-mix(in oklab, #ffe58a, #f2b705 ${Math.round(index / Math.max(list.length - 1, 1) * 100)}%)` : undefined }))
  })
  return (
    <p ref={box} className={className}>
      {words.map(({ word, color }, index) => still
        ? <span key={index} style={{ color }}>{word} </span>
        : <Word key={index} progress={scrollYProgress} from={index / words.length * .87} color={color}>{word}</Word>)}
    </p>
  )
}

/** Digits that roll into place, like the counter of a car. `down` goes from 9 to the value. */
export function Counter({ value, down = false, pad = 1, cell = '' }: { value: number; down?: boolean; pad?: number; cell?: string }) {
  const still = useReducedMotion()
  const box = useRef<HTMLSpanElement>(null)
  const seen = useInView(box, { once: true, margin: '0px 0px -8% 0px' })
  return (
    <span ref={box} className="inline-flex">
      <span className="sr-only">{value}</span>
      {[...String(value).padStart(pad, '0')].map((digit, index) => {
        const strip = down ? Array.from({ length: 10 - Number(digit) }, (_, at) => 9 - at) : Array.from({ length: index * 10 + Number(digit) + 1 }, (_, at) => at % 10)
        return (
          <span key={index} aria-hidden="true" className="relative inline-block overflow-y-clip">
            <span className={still ? cell : 'invisible'}>{digit}</span>
            {!still && <motion.span className="absolute inset-x-0 top-0 flex flex-col items-center" initial={{ y: '0%' }} animate={seen ? { y: `${-100 + 100 / strip.length}%` } : undefined} transition={{ duration: 2, delay: .15 + index * .12, ease: EASE }}>{strip.map((step, at) => <span key={at} className={cell}>{step}</span>)}</motion.span>}
          </span>
        )
      })}
    </span>
  )
}
