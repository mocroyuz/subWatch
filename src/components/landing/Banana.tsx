import { useEffect, useRef, type RefObject } from 'react'

const COUNT = 52, WIDTH = 1040, HEIGHT = 728
/** Pictures of half a turn, chosen for each moment of the page. Those that no moment shows (32 to 37) are not kept. */
const REST = 7, TOUR = [21, 29] as const, END = [40, 51] as const
const mix = (from: number, to: number, at: number) => from + (to - from) * Math.min(1, Math.max(0, at))
const ease = (at: number) => { const v = Math.min(1, Math.max(0, at)); return v * v * (3 - 2 * v) }

/**
 * The banana, rendered in a dark studio with one soft light above left. It turns with the scroll and a little with the mouse.
 * `hero`, `tour` and `end` are empty boxes in the page: they say where it lies and how wide it is. On a wide screen it
 * travels from the first to the second while the page passes over it; on a phone it stays with the first and the last.
 */
export function Banana({ hero, tour, end, section, still }: { hero: RefObject<HTMLElement | null>; tour: RefObject<HTMLElement | null>; end: RefObject<HTMLElement | null>; section: RefObject<HTMLElement | null>; still: boolean }) {
  const holder = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const box = holder.current!, canvas = picture.current!, context = canvas.getContext('2d')!
    const frames: (HTMLImageElement | undefined)[] = []
    const wide = matchMedia('(min-width: 1024px)')
    const saving = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)
    let request = 0, shown = -1, turn = REST, lean = 0, aim = 0, over = false

    const load = (index: number) => new Promise<void>((done) => {
      if (frames[index] || over) return done()
      const image = new Image()
      image.onload = () => { frames[index] = image; done(); wake() }
      image.onerror = () => done()
      image.src = `/banana/${String(index).padStart(2, '0')}.webp`
    })
    const nearest = (index: number) => {
      for (let gap = 0; gap < COUNT; gap++) for (const at of [index - gap, index + gap]) if (frames[at]) return at
      return -1
    }

    const place = () => {
      request = 0
      const vh = innerHeight, y = scrollY
      const first = hero.current?.getBoundingClientRect(), last = end.current?.getBoundingClientRect(), second = tour.current?.getBoundingClientRect()
      const pinned = section.current?.getBoundingClientRect()
      if (!first || !last) return
      let left = first.left, top = first.top, width = first.width, goal = REST, visible = true
      const near = last.top < vh * 1.15
      if (near) {
        left = last.left; top = last.top; width = last.width
        goal = mix(END[0], END[1], 1 - (last.top + last.height / 2 - vh * .5) / (vh * .75))
      } else if (wide.matches && !still && second?.width && pinned) {
        const start = pinned.top + y, length = pinned.height - vh
        if (y < start) {
          // Where the first box lies at the top of the page, and the second once its section is held.
          const at = ease(y / start), inside = second.top - pinned.top - Math.max(0, Math.min(length, -pinned.top))
          left = mix(first.left, second.left, at); top = mix(first.top + y, inside, at); width = mix(first.width, second.width, at)
          goal = mix(REST, TOUR[0], y / start)
        } else {
          left = second.left; top = second.top; width = second.width
          goal = mix(TOUR[0], TOUR[1], (y - start) / length)
        }
      } else if (!still) goal = mix(REST, REST + 12, y / vh)
      if (still) goal = near ? END[1] : REST
      const height = width * HEIGHT / WIDTH
      visible = top < vh && top + height > 0 && width > 0

      lean += (aim - lean) * .09
      turn = Math.abs(goal - turn) > 14 ? goal : turn + (goal - turn) * .16
      const index = nearest(Math.round(Math.min(COUNT - 1, Math.max(0, turn + lean * 1.8))))
      if (index >= 0 && index !== shown) {
        shown = index; context.clearRect(0, 0, WIDTH, HEIGHT); context.drawImage(frames[index]!, 0, 0, WIDTH, HEIGHT)
      }
      box.style.visibility = visible && index >= 0 ? 'visible' : 'hidden'
      box.style.opacity = index >= 0 ? '1' : '0'
      box.style.transform = `translate3d(${(left + lean * 7).toFixed(1)}px, ${top.toFixed(1)}px, 0) scale(${(width / WIDTH).toFixed(4)})`
      if (visible && (Math.abs(goal - turn) > .05 || Math.abs(aim - lean) > .004)) wake()
    }
    const wake = () => { if (!over) request ||= requestAnimationFrame(place) }
    const point = (event: PointerEvent) => { if (event.pointerType === 'mouse') { aim = event.clientX / innerWidth * 2 - 1; wake() } }

    void load(REST).then(async () => {
      // The page comes first: the other pictures arrive afterwards, spread out so that any position soon has a close one.
      if (document.readyState !== 'complete') await new Promise((done) => addEventListener('load', done, { once: true }))
      if (still || saving) return load(END[1])
      const wanted = Array.from({ length: COUNT }, (_, index) => index).filter((index) => index <= (wide.matches ? TOUR[1] + 2 : REST + 12) || index >= END[0] - 2)
      const order = [6, 3, 1].flatMap((step) => wanted.filter((index) => index % step === 0))
      for (let i = 0; i < order.length; i += 4) await Promise.all(order.slice(i, i + 4).map(load))
    })
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake)
    if (!still) addEventListener('pointermove', point, { passive: true })
    const watch = new ResizeObserver(wake); watch.observe(document.body)
    wake()
    return () => { over = true; cancelAnimationFrame(request); watch.disconnect(); removeEventListener('scroll', wake); removeEventListener('resize', wake); removeEventListener('pointermove', point) }
  }, [hero, tour, end, section, still])

  return (
    <div ref={holder} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-10 origin-top-left transition-opacity duration-700" style={{ width: WIDTH, height: HEIGHT, visibility: 'hidden', opacity: 0 }}>
      <div className="absolute inset-[34%_12%_-6%] bg-[radial-gradient(closest-side,rgba(0,0,0,.8),transparent)]" />
      <canvas ref={picture} width={WIDTH} height={HEIGHT} className="absolute inset-0 size-full" />
    </div>
  )
}
