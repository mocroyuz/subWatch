import { useEffect, type RefObject } from 'react'

/** The light on every sheet of glass leans toward the mouse. One listener for the whole page. */
export function usePointerLight(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = root.current
    if (!page || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let frame = 0, x = 0, y = 0
    const light = () => {
      frame = 0
      for (const sheet of page.querySelectorAll<HTMLElement>('.g')) {
        const box = sheet.getBoundingClientRect()
        if (box.bottom < -80 || box.top > innerHeight + 80) continue
        const near = x > box.left - 160 && x < box.right + 160 && y > box.top - 160 && y < box.bottom + 160
        if (near) {
          sheet.style.setProperty('--mx', `${Math.round(x - box.left)}px`)
          sheet.style.setProperty('--my', `${Math.round(y - box.top)}px`)
        } else if (sheet.dataset.near !== undefined) {
          sheet.style.removeProperty('--mx'); sheet.style.removeProperty('--my')
        }
        if (near) sheet.dataset.near = ''; else delete sheet.dataset.near
      }
    }
    const move = (event: PointerEvent) => { x = event.clientX; y = event.clientY; frame ||= requestAnimationFrame(light) }
    addEventListener('pointermove', move, { passive: true })
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(frame) }
  }, [root])
}

/** Only Chromium can bend what is behind an element. Elsewhere the sheet keeps its blur, which reads the same. */
const canBend = () => {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands
  return Boolean(brands?.some((item) => item.brand === 'Chromium')) && !matchMedia('(prefers-reduced-transparency: reduce)').matches
}

/** Bends what passes behind the edge of a sheet, like the rounded edge of real glass. */
export function useLens(target: RefObject<HTMLElement | null>, { edge = 16, bend = 26, blur = 5, dim = .7 } = {}) {
  useEffect(() => {
    const sheet = target.current
    if (!sheet || !canBend()) return
    const id = `lens-${Math.random().toString(36).slice(2, 8)}`
    const NS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0'
    document.body.append(svg)
    let last = ''
    const draw = () => {
      const w = Math.round(sheet.offsetWidth), h = Math.round(sheet.offsetHeight)
      if (!w || !h || last === `${w}x${h}`) return
      last = `${w}x${h}`
      // Red moves sideways, green up and down; mid grey leaves the picture where it is.
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
      const context = canvas.getContext('2d')!, image = context.createImageData(w, h)
      const radius = Math.min(parseFloat(getComputedStyle(sheet).borderTopLeftRadius) || 0, w / 2, h / 2)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const px = i + .5 - w / 2, py = j + .5 - h / 2
        const qx = Math.abs(px) - (w / 2 - radius), qy = Math.abs(py) - (h / 2 - radius)
        const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
        const depth = radius - corner - Math.min(Math.max(qx, qy), 0)
        let nx = 0, ny = 0
        if (corner > 0) { nx = Math.max(qx, 0) / corner; ny = Math.max(qy, 0) / corner } else if (qx > qy) nx = 1; else ny = 1
        const force = depth < edge ? (1 - Math.max(depth, 0) / edge) ** 2 : 0
        const k = (j * w + i) * 4
        image.data[k] = 128 - Math.sign(px) * nx * force * 127
        image.data[k + 1] = 128 - Math.sign(py) * ny * force * 127
        image.data[k + 2] = 128; image.data[k + 3] = 255
      }
      context.putImageData(image, 0, 0)
      svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${canvas.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/><feDisplacementMap in="soft" in2="map" scale="${bend * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>`
      sheet.style.backdropFilter = `url(#${id}) saturate(1.5) brightness(${dim})`
    }
    const watch = new ResizeObserver(draw)
    watch.observe(sheet)
    return () => { watch.disconnect(); svg.remove(); sheet.style.backdropFilter = '' }
  }, [target, edge, bend, blur, dim])
}
