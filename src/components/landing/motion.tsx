/** Movement of the landing page. Everything here stands still when the visitor asked for less motion. */
import { Fragment, useEffect, useRef, useState, type PointerEvent as Pointer, type ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'

import { matches } from '../../lib/matches'

/** Every movement of the page uses this curve. It leaves gently, never goes much faster than its average speed, and settles for a long time. */
export const CALM = [.3, .08, .45, 1] as const
export const EASE = CALM

/** Invisible, yet drawn: at a true 0 the browser prepares the pictures only when they start to show, and the first frames of the entrance are lost. */
export const HIDDEN = .001

/** The opening of the page, in seconds after the curtain: the navbar (in `Header`, without this library, which the guides do not load), the words and the form from the left, then the phone from the top of the screen.
 * Each one starts before the last has settled. `near` is the start on a narrow screen, `less` the one for a visitor who asked for less motion. */
const ARRIVALS = {
  copy: { axis: 'X', from: '-30vw', near: '-55vw', less: '-16px', delay: .3, duration: 2.3, fade: 1.2 },
  phone: { axis: 'Y', from: '-68%', near: '-34%', less: '-20px', delay: .65, duration: 2.8, fade: 1.1 },
} as const

/** Motion props of one arrival. The whole `transform` is animated, not `x` or `y`, so that the browser plays it off the main thread while the page loads.
 * It must sit on an element of its own: the parallax and the lean of the mouse live on its parents. */
export function arrive(who: keyof typeof ARRIVALS, show: boolean, still: boolean, wide = true) {
  const { axis, from, near, less, delay, duration, fade } = ARRIVALS[who]
  const start = still ? less : wide ? from : near
  return {
    initial: { opacity: HIDDEN, transform: `translate${axis}(${start})` },
    animate: show ? { opacity: 1, transform: `translate${axis}(0${start.replace(/^-[\d.]+/, '')})` } : undefined,
    transition: { delay, duration: still ? 1.4 : duration, ease: CALM, opacity: { delay, duration: fade, ease: CALM } },
  }
}

/** True when the entrance can play: the opening splash is leaving or, for a visitor who sees none, the typeface and the picture are there. */
export function useCurtain(picture: { src: string; srcSet: string; sizes: string }) {
  const [open, setOpen] = useState(false)
  const first = useRef(picture)
  useEffect(() => {
    if (open) return
    if (!document.getElementById('initial-boot')) {
      let active = true
      const ready = (source: { src: string; srcSet?: string; sizes?: string }) => { const image = new Image(); if (source.srcSet) { image.sizes = source.sizes ?? ''; image.srcset = source.srcSet } image.src = source.src; return image.decode() }
      const start = () => { if (active) setOpen(true) }
      // The first frames of the page are the heaviest: the entrance waits until the browser has drawn them, or it would begin with a jolt.
      const settled = () => { if ('requestIdleCallback' in window) requestIdleCallback(() => requestAnimationFrame(start), { timeout: 400 }); else setTimeout(start, 120) }
      const late = window.setTimeout(start, 1800)
      void Promise.allSettled([document.fonts.load('600 20px "Wix Madefor Display Variable"'), ready(first.current), ready({ src: '/landing/phone-shadow.webp' })]).then(settled)
      return () => { active = false; window.clearTimeout(late) }
    }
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

/** Stone-style entrance: alternating side movement, a soft blur that clears, and a once-only reveal. */
export function Focus({ children, className, delay = 0, show }: { children: ReactNode; className?: string; delay?: number; show?: boolean }) {
  const still = useReducedMotion()
  const direction = Math.round(delay / .065) % 2 === 0 ? -1 : 1
  const seen = still ? { opacity: 1 } : { opacity: 1, transform: 'translate(0px, 0px)', filter: 'blur(0px)' }
  return (
    <motion.div className={className}
      initial={still ? { opacity: 0 } : { opacity: 0, transform: `translate(${direction * 18}px, 6px)`, filter: 'blur(4px)' }}
      {...(show === undefined ? { whileInView: seen, viewport: { once: true, margin: '0px 0px -10% 0px' } } : { animate: show ? seen : undefined })}
      transition={{ duration: still ? .8 : 1.6, delay, ease: EASE }}>{children}</motion.div>
  )
}

/** True with a real mouse, when motion is welcome. */
export function useMouse() {
  const still = useReducedMotion() ?? false
  const [mouse] = useState(() => matches('(hover: hover) and (pointer: fine)'))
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

/** The gold of the headlines, deep enough to be read on white. */
export const gold = (at: number) => at < .48 ? `color-mix(in oklab, #dd9d00, #cb8b00 ${Math.round(at / .48 * 100)}%)` : `color-mix(in oklab, #cb8b00, #b87900 ${Math.round((at - .48) / .52 * 100)}%)`

/** The build writes whole words: a robot must not read a title letter by letter. */
const WHOLE_WORDS = typeof document === 'undefined'

/** A text cut into letters. They fade in almost together, then lift under the mouse (with useNear). The heading around it needs an `aria-label`. */
export function Letters({ text, show, delay = 0, step = .008, edge = true, tint }: { text: string; show: boolean; delay?: number; step?: number; edge?: boolean; tint?: (at: number) => string }) {
  const still = useReducedMotion()
  const words = text.split(' ')
  const starts = words.map((_, at) => words.slice(0, at).reduce((sum, word) => sum + word.length + 1, 0))
  return (
    <span aria-hidden={!WHOLE_WORDS}>
      {words.map((word, at) => (
        <Fragment key={at}>
          {at > 0 && ' '}
          <span className={`inline-block whitespace-nowrap ${edge ? '-my-[.24em] overflow-y-clip py-[.24em] align-top' : ''}`}>
            {(WHOLE_WORDS ? [word] : [...word]).map((letter, spot) => {
              const index = starts[at]! + spot
              return (
                <motion.span key={spot} className="inline-block origin-bottom-left" initial={still ? { opacity: 0 } : { transform: 'translateY(8%)', opacity: 0 }} animate={show ? still ? { opacity: 1 } : { transform: 'translateY(0%)', opacity: 1 } : undefined} transition={{ duration: still ? .8 : 1.5, delay: delay + index * step, ease: CALM }}>
                  <span className={`ld-letter ${letter === '’' ? '-mx-[.035em]' : ''}`} style={{ color: tint?.(index / Math.max(text.length - 1, 1)) }}>{letter}</span>
                </motion.span>
              )
            })}
          </span>
        </Fragment>
      ))}
    </span>
  )
}

/** A small line of text that fades in. */
export function Fade({ text, show }: { text: string; show: boolean }) {
  const still = useReducedMotion()
  return <span style={still ? undefined : { opacity: show ? 1 : 0, transition: 'opacity 1.2s ease-in-out' }}>{text}</span>
}

/** Leans towards the mouse. What sits inside reads the place of the pointer in `--mx` and `--my`. */
export function Tilt({ children, className = '', turn = 6 }: { children: ReactNode; className?: string; turn?: number }) {
  const mouse = useMouse()
  const x = useSpring(0, { stiffness: 120, damping: 24, mass: .8 }), y = useSpring(0, { stiffness: 120, damping: 24, mass: .8 })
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

/** Stone-style scroll reveal: alternating left/right entrances with a subtle blur and a smooth settle. */
export function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const still = useReducedMotion()
  const direction = Math.round(delay / .065) % 2 === 0 ? -1 : 1
  return (
    <motion.div className={`origin-bottom ${className}`}
      initial={still ? { opacity: 0 } : { opacity: 0, transform: `translate(${direction * 18}px, 6px)`, filter: 'blur(4px)' }}
      whileInView={still ? { opacity: 1 } : { opacity: 1, transform: 'translate(0px, 0px)', filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: still ? .8 : 1.6, delay, ease: EASE }}>{children}</motion.div>
  )
}

function Word({ children, progress, from, color }: { children: string; progress: MotionValue<number>; from: number; color?: string }) {
  const opacity = useTransform(progress, [from, from + .13], [.16, 1])
  return <><motion.span className="inline-block" style={{ opacity }}><span style={{ color }}>{children}</span></motion.span> </>
}

/** A sentence that lights up word by word, at the pace of the scroll. Strong words are in gold. */
export function Lit({ parts, className }: { parts: { text: string; strong?: boolean }[]; className?: string }) {
  const still = useReducedMotion()
  const box = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start 86%', 'end 52%'] })
  const words = parts.flatMap(({ text, strong }) => {
    const list = text.trim().split(' ')
    return list.map((word, index) => ({ word, color: strong ? `color-mix(in oklab, #cb8b00, #b87900 ${Math.round(index / Math.max(list.length - 1, 1) * 100)}%)` : undefined }))
  })
  return (
    <p ref={box} className={className}>
      {words.map(({ word, color }, index) => still
        ? <span key={index} style={{ color }}>{word} </span>
        : <Word key={index} progress={scrollYProgress} from={index / words.length * .87} color={color}>{word}</Word>)}
    </p>
  )
}

/** A large figure, padded with zeros. */
export const Figure = ({ value, pad = 1, cell = '' }: { value: number; pad?: number; cell?: string }) => <span className={cell}>{String(value).padStart(pad, '0')}</span>
