import { useEffect } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'

const BANDS = 7
/** Share of the hero covered by the glass, from its top edge. */
const TOP = 13.5
const HEIGHT = 10.2
/** How much a band enlarges what is behind it: this breaks the shape at every edge. */
const ZOOM = 1.75

/** The blurred shape, a little wider than the hero so it can move without showing its ends. */
const Light = ({ delay }: { delay: number }) => (
  <img src="/landing/bolt.webp" alt="" width={960} height={600} draggable={false} style={{ animationDelay: `${delay}s` }} className="bolt-drift absolute inset-y-0 -left-[6%] h-full w-[112%] max-w-none select-none" />
)

function Band({ index, pointer }: { index: number; pointer: MotionValue<number> }) {
  const top = TOP + index * HEIGHT
  const x = useTransform(pointer, (value) => `${value * (1.1 + Math.sin(index * 1.7) * .9)}%`)
  return (
    <div className="absolute inset-x-0 overflow-hidden bg-[#000000]" style={{ top: `${top}%`, height: `${HEIGHT + .05}%` }}>
      <motion.div className="absolute inset-x-0" style={{ x, height: `${100 / HEIGHT * 100}%`, top: `${-top / HEIGHT * 100}%`, scaleY: ZOOM, scaleX: 1.04, originX: 0, originY: (top + HEIGHT / 2) / 100 }}>
        <Light delay={-3 - index * .75} />
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.07),transparent_22%,transparent_74%,rgba(0,0,0,.3))] md:[mask-image:linear-gradient(90deg,#000_30%,transparent_56%)]" />
      <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,rgba(255,255,255,.34),rgba(255,255,255,.12)_44%,transparent_92%)] md:bg-[linear-gradient(90deg,rgba(255,255,255,.34),rgba(255,255,255,.12)_34%,transparent_54%)]" />
    </div>
  )
}

/** Three blurred shapes, one inside the other, seen through seven bands of glass. Decoration only. On a phone it stays above the text. */
export function GlassBolt() {
  const still = useReducedMotion()
  const target = useMotionValue(0)
  const pointer = useSpring(target, { stiffness: 45, damping: 16, mass: .8 })
  useEffect(() => {
    if (still) return
    const move = (event: PointerEvent) => { if (event.pointerType === 'mouse') target.set((event.clientX / innerWidth - .5) * 5) }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [still, target])
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-11 h-[42%] overflow-hidden md:top-0 md:h-full">
      <Light delay={-3 - BANDS * .75} />
      {Array.from({ length: BANDS }, (_, index) => <Band key={index} index={index} pointer={pointer} />)}
      <div className="absolute inset-x-0 h-px bg-[linear-gradient(90deg,rgba(255,255,255,.3),transparent_54%)]" style={{ top: `${TOP + BANDS * HEIGHT}%` }} />
    </div>
  )
}
