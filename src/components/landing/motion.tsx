/** Movement of the landing page. Everything here stands still when the visitor asked for less motion. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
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

/** Lines that slide up from behind an edge, one after the other. */
export function Lines({ lines, show, delay = 0 }: { lines: string[]; show: boolean; delay?: number }) {
  const still = useReducedMotion()
  return lines.map((line, index) => (
    <span key={line} className="-my-[.2em] block overflow-hidden py-[.2em]">
      <motion.span className="block will-change-transform" initial={still ? false : { y: '125%', rotate: 2 }} animate={show ? { y: '0%', rotate: 0 } : undefined} transition={{ duration: 1.35, delay: delay + index * .09, ease: EASE }} style={{ transformOrigin: '0 100%' }}>{line}</motion.span>
    </span>
  ))
}

function Word({ children, progress, from, color }: { children: string; progress: MotionValue<number>; from: number; color?: string }) {
  const opacity = useTransform(progress, [from, from + .13], [.16, 1])
  return <motion.span style={{ opacity, color }}>{children} </motion.span>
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

/** Runs to its value the first time it is seen. */
export function Count({ to, from = 0 }: { to: number; from?: number }) {
  const still = useReducedMotion()
  const box = useRef<HTMLSpanElement>(null)
  const seen = useInView(box, { once: true, margin: '0px 0px -8% 0px' })
  const [value, setValue] = useState(still ? to : from)
  useEffect(() => {
    if (!seen || still) return
    const run = animate(from, to, { duration: 1.8, delay: .15, ease: EASE, onUpdate: (now) => setValue(Math.round(now)) })
    return () => run.stop()
  }, [seen, still, from, to])
  return <span ref={box} className="tabular-nums"><span aria-hidden="true">{value}</span><span className="sr-only">{to}</span></span>
}
