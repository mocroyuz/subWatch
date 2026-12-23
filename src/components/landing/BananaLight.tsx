import { useEffect, useRef, type RefObject } from 'react'
import type { MotionValue } from 'motion/react'

/**
 * A banana drawn as a crescent of light. It gets longer with `amount`, here the scroll, and brightens on the side of the pointer. Drawn on the graphics card; without it, a plain glow is shown.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 uCenter; uniform float uRadius; uniform float uAmount; uniform float uTime; uniform vec2 uPointer;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 p = (gl_FragCoord.xy - uCenter) / uRadius;
  float drift = noise(p * 1.7 + uTime * .11) - .5;
  p += drift * .05;
  float reach = mix(.42, 2.75, uAmount);
  float turn = atan(p.x, -p.y) + .38 - uAmount * .2;          // 0 at the bottom of the ring
  turn = mod(turn + 3.14159, 6.28318) - 3.14159;
  float t = turn / reach;
  float body = .16 * pow(max(0., 1. - t * t), .62);           // thick in the middle, pointed at both ends
  float ring = length(p) - 1.;
  float past = max(0., abs(t) - 1.) * reach;                  // how far beyond the tip
  float d = max(length(vec2(ring, past)) - body, 0.);
  float fall = mix(13., 4.4, smoothstep(-.14, .12, ring));                         // crisp on the inside, where the total is read
  float core = smoothstep(.05, 0., d);
  float halo = exp(-d * fall);
  float toward = exp(-pow(length(p - uPointer), 2.) * .9);
  float shade = .62 + .5 * smoothstep(-.16, .16, ring) + toward * .45;
  vec3 deep = vec3(.80, .29, .02), yolk = vec3(.96, .70, .05), pale = vec3(1., .91, .56);
  vec3 color = deep * halo * .55 + yolk * pow(halo, 2.4) * .5;
  color = mix(color, mix(yolk * .92, pale, smoothstep(.6, 1.55, shade)), core);
  color *= 1.04 + drift * .3;
  color += (hash(gl_FragCoord.xy + fract(uTime)) - .5) * .035 * (halo + .15);
  float a = clamp(max(color.r, max(color.g, color.b)), 0., 1.);
  gl_FragColor = vec4(clamp(color, 0., 1.), a);
}`

export function BananaLight({ around, amount }: { /** The light curls around this element. */ around: RefObject<HTMLElement | null>; /** 0 to 1. */ amount: MotionValue<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wake = useRef<() => void>(() => undefined)
  useEffect(() => amount.on('change', () => wake.current()), [amount])

  useEffect(() => {
    const element = canvas.current
    const gl = element?.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!element || !gl) return
    const compile = (type: number, source: string) => { const shader = gl.createShader(type)!; gl.shaderSource(shader, source); gl.compileShader(shader); return shader }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    element.dataset.ready = ''
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(program, 0, 'a')
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0)
    const at = Object.fromEntries(['uCenter', 'uRadius', 'uAmount', 'uTime', 'uPointer'].map((name) => [name, gl.getUniformLocation(program, name)]))

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * .75
    let center = [0, 0], radius = 1, shown = still ? amount.get() : 0, frame = 0, visible = true
    const pointer = [.6, -.8], aim = [.6, -.8]

    const measure = () => {
      const box = element.getBoundingClientRect(), hold = around.current?.getBoundingClientRect()
      if (!hold) return
      element.width = Math.round(box.width * scale)
      element.height = Math.round(box.height * scale)
      gl.viewport(0, 0, element.width, element.height)
      radius = Math.min(hold.width, hold.height) / 2 * .84 * scale
      center = [(hold.left + hold.width / 2 - box.left) * scale, element.height - (hold.top + hold.height / 2 - box.top) * scale]
      wake.current()
    }
    const draw = (now: number) => {
      frame = 0
      shown += (amount.get() - shown) * (still ? 1 : .055)
      pointer[0] += (aim[0]! - pointer[0]!) * .07; pointer[1] += (aim[1]! - pointer[1]!) * .07
      gl.uniform2f(at.uCenter!, center[0]!, center[1]!); gl.uniform1f(at.uRadius!, radius); gl.uniform1f(at.uAmount!, shown)
      gl.uniform1f(at.uTime!, still ? 4 : now / 1000); gl.uniform2f(at.uPointer!, pointer[0]!, pointer[1]!)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (!still && visible) frame = requestAnimationFrame(draw)
    }
    wake.current = () => { if (!frame) frame = requestAnimationFrame(draw) }
    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect()
      aim[0] = ((event.clientX - box.left) * scale - center[0]!) / radius
      aim[1] = (element.height - (event.clientY - box.top) * scale - center[1]!) / radius
    }
    const size = new ResizeObserver(measure)
    size.observe(element)
    // Nothing is drawn once the light is scrolled away.
    const watch = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); if (visible) wake.current() })
    watch.observe(element)
    if (!still) window.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(frame); size.disconnect(); watch.disconnect(); window.removeEventListener('pointermove', move)
      wake.current = () => undefined
    }
  }, [around, amount])

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full [&:not([data-ready])]:bg-[radial-gradient(40%_36%_at_50%_74%,rgba(247,209,30,.34),transparent)]" />
}
