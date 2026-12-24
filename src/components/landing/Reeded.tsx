import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

/**
 * Banana light behind reeded glass. Each reed is a small lens: it squeezes a wide slice of the light into its own width,
 * which is what draws the fine pale and bright lines where the yellow meets the white.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 size;     // CSS pixels
uniform float ratio;   // device pixels per CSS pixel
uniform float time, even, reed;
uniform vec3 pointer;  // x, y (0 to 1), strength

float spot(vec2 p, vec2 at, vec2 r){ vec2 d = (p - at) / r; return exp(-dot(d, d)); }

float card(vec2 p){
  float t = time * .32;
  vec2 lamp = mix(vec2(.50 + .05 * sin(t), .33 + .05 * cos(t * 1.27)), pointer.xy, .34 * pointer.z);
  float v = 1.10 * spot(p, lamp, vec2(.40, .54));
  v += .74 * spot(p, vec2(.38 + .06 * cos(t * .83), .80), vec2(.62, .27));
  v += .60 * spot(p, vec2(.96, .62 + .06 * sin(t * 1.1)), vec2(.24, .26));
  v += .30 * spot(p, vec2(.10, .06), vec2(.16, .22));
  v -= 1.05 * spot(p, vec2(.66 + .05 * sin(t * .7), 1.02), vec2(.20, .14));
  v -= .72 * spot(p, vec2(.0, .50 + .05 * cos(t)), vec2(.17, .24));
  v -= .85 * spot(p, vec2(1., .02), vec2(.28, .32));
  return v;
}

float sheet(vec2 p){
  float t = time * .26;
  float v = .66 + .26 * smoothstep(0., 1., p.x);
  v += .12 * sin(p.x * 5.2 + t * 1.6) * (1. - .4 * p.y);
  v += .09 * sin(p.x * 11. - t * 1.1 + p.y * 1.4);
  v -= .16 * spot(p, vec2(.0, 1.), vec2(.20, .7));
  v += .26 * pointer.z * spot(p, pointer.xy, vec2(.12, .7));
  return max(v, .52);
}

vec3 tone(float v){
  vec3 c = mix(vec3(1., .992, .955), vec3(1., .955, .77), smoothstep(.02, .32, v));
  c = mix(c, vec3(1., .885, .46), smoothstep(.26, .56, v));
  c = mix(c, vec3(.976, .812, .122), smoothstep(.50, .78, v));
  return mix(c, vec3(.985, .765, .055), smoothstep(.86, 1.30, v));
}

vec3 look(vec2 px){
  vec2 p = px / size;
  float count = max(1., floor(size.x / reed + .5));
  float u = p.x * count, f = fract(u) - .5;
  float bend = f * .8 + f * f * f * 9.;
  vec2 q = vec2((floor(u) + .5) / count + bend * mix(.17, .06, even), p.y);
  float v = mix(card(q), sheet(q), even);
  // The joint between two reeds: a thin line, that the light almost fills where it is strong.
  float joint = smoothstep(.40, .5, abs(f));
  v *= 1. - joint * mix(.46, .20, even) * (1. - .45 * smoothstep(.7, 1.3, v));
  v += .07 * smoothstep(.2, .8, v) * exp(-pow((f + .27) / .10, 2.));
  return tone(v);
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y);
  vec3 c = look((px + vec2(-.375, 0.)) / ratio) + look((px + vec2(-.125, 0.)) / ratio) + look((px + vec2(.125, 0.)) / ratio) + look((px + vec2(.375, 0.)) / ratio);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  gl_FragColor = vec4(c * .25 + grain * .018, 1.);
}`

function start(canvas: HTMLCanvasElement, still: boolean, even: boolean) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
  if (!gl) return
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const at = Object.fromEntries(['size', 'ratio', 'time', 'even', 'reed', 'pointer'].map((name) => [name, gl.getUniformLocation(program, name)]))

  let frame = 0, visible = false, clock = 9, last = 0
  const aim = { x: .5, y: .4, on: 0 }, now = { x: .5, y: .4, on: 0 }
  const draw = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio || 1, 1.5)
    const w = Math.round(width * ratio), h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h)
    gl.uniform2f(at.size!, width, height)
    gl.uniform1f(at.ratio!, ratio)
    gl.uniform1f(at.time!, clock)
    gl.uniform1f(at.even!, even ? 1 : 0)
    gl.uniform1f(at.reed!, even ? 34 : Math.max(11, Math.min(18, width / 33)))
    gl.uniform3f(at.pointer!, now.x, now.y, now.on)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
  }
  const tick = (stamp: number) => {
    // The light moves slowly: every other frame is enough, and half the work for the graphics chip.
    if (last && stamp - last < 28) { frame = requestAnimationFrame(tick); return }
    const step = Math.min((stamp - (last || stamp)) / 1000, .05)
    last = stamp; clock += step
    const pull = Math.min(step * 3, 1)
    now.x += (aim.x - now.x) * pull; now.y += (aim.y - now.y) * pull; now.on += (aim.on - now.on) * pull
    draw()
    frame = requestAnimationFrame(tick)
  }
  // Nothing is drawn while the glass is out of sight.
  const run = () => { cancelAnimationFrame(frame); last = 0; if (visible && !still) frame = requestAnimationFrame(tick) }
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const box = canvas.getBoundingClientRect()
    aim.x = (event.clientX - box.left) / box.width; aim.y = (event.clientY - box.top) / box.height; aim.on = 1
  }
  const leave = () => { aim.on = 0 }
  const host = canvas.parentElement!
  const resize = new ResizeObserver(draw)
  const sight = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? true; run() }, { rootMargin: '80px' })
  resize.observe(canvas); sight.observe(canvas)
  if (!still) { host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave) }
  return () => {
    cancelAnimationFrame(frame); resize.disconnect(); sight.disconnect()
    host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave)
  }
}

/** Decoration only: it fills its parent, and lets the parent's own background show where WebGL is missing. */
export function Reeded({ even = false }: { even?: boolean }) {
  const still = useReducedMotion() ?? false
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const sheet = canvas.current
    if (!sheet) return
    // Nothing is prepared before the visitor comes near: it would slow the arrival on the page.
    let stop: (() => void) | undefined
    const near = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { near.disconnect(); stop = start(sheet, still, even) } }, { rootMargin: '700px' })
    near.observe(sheet)
    return () => { near.disconnect(); stop?.() }
  }, [still, even])
  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
}
