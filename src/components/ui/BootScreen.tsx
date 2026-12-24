import { useEffect, useRef } from 'react'

interface BootScreenProps {
  leaving?: boolean
}

const FILL_DURATION = 2200
const REDUCED_FILL_DURATION = 1500

const easeInOut = (value: number) =>
  value < 0.5
    ? 2 * value * value
    : 1 - Math.pow(-2 * value + 2, 2) / 2

/** Brand-first loading screen with a frame-by-frame horizontal color reveal. */
export function BootScreen({ leaving = false }: BootScreenProps) {
  const colorLayerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const colorLayer = colorLayerRef.current
    if (!colorLayer) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduceMotion ? REDUCED_FILL_DURATION : FILL_DURATION
    let startTime: number | null = null
    let frameId = 0

    // Drive the reveal directly instead of relying on CSS keyframe support.
    const animate = (now: number) => {
      if (startTime === null) startTime = now
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = easeInOut(progress)
      const hiddenRight = (1 - eased) * 100

      colorLayer.style.clipPath = `inset(0 ${hiddenRight.toFixed(3)}% 0 0)`

      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate)
      } else {
        colorLayer.style.clipPath = 'inset(0 0 0 0)'
      }
    }

    colorLayer.style.clipPath = 'inset(0 100% 0 0)'
    frameId = window.requestAnimationFrame(animate)

    return () => window.cancelAnimationFrame(frameId)
  }, [])

  return (
    <div
      className={leaving ? 'boot-screen boot-screen--leaving' : 'boot-screen'}
      role="status"
      aria-label="Chargement de Banana Sub"
    >
      <div className="boot-screen__logo-stage" aria-hidden="true">
        <img
          className="boot-screen__logo boot-screen__logo--muted"
          src="/banana_logo.webp"
          alt=""
          draggable={false}
        />
        <div
          ref={colorLayerRef}
          className="boot-screen__logo boot-screen__logo--color"
        />
      </div>
    </div>
  )
}
