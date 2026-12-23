import { useEffect, useRef, useState } from 'react'

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

/**
 * A lit sheet seen through slanted slats. Each slat bends the picture more and more towards its edges:
 * that turns the border of the light into the S curves, and leaves the thin lines that run along the slats.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 size;      // CSS pixels
uniform float ratio;    // device pixels per CSS pixel
uniform float time, rise, lift;
uniform vec3 pointer;   // x, y (0 to 1), strength

vec3 light(vec2 px){
  float slat = max(46., size.x * .061);
  float run = px.y * .68;
  float c = (px.x - run) / slat;
  float f = fract(c);
  float x = ((floor(c) + .5) * slat + run) / size.x;
  float bend = .029 * tan(1.44 * (2. * f - 1.));
  float y = px.y / size.y + bend;
  float near = pointer.z * exp(-pow((x - pointer.x) / .15, 2.));
  float top = .5 + .4 * smoothstep(.12, .86, x) + lift
    + .02 * sin(x * 6.5 - time * .5) + .012 * sin(x * 13. + time * .34)
    - .07 * near + (1. - rise) * .75;
  float low = .755 + .1 * x + .9 * x * x + lift * .8
    + .018 * sin(x * 5. + time * .42) + .04 * near + (1. - rise) * .75;
  float e = min(y - top, low - y);

  vec3 color = vec3(.03, .07, .3) * smoothstep(-.012, .008, e);
  color = mix(color, vec3(.1, .27, .72), smoothstep(.0, .016, e));
  color = mix(color, vec3(.56, .8, .22), smoothstep(.014, .036, e));
  color = mix(color, vec3(.9, .9, .3), smoothstep(.03, .085, e));
  color = mix(color, vec3(.985, .955, .58), smoothstep(.07, .2, e));
  return color;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y);
  vec3 sum = vec3(0.);
  sum += light((px + vec2(-.125, -.375)) / ratio);
  sum += light((px + vec2(.375, -.125)) / ratio);
  sum += light((px + vec2(.125, .375)) / ratio);
  sum += light((px + vec2(-.375, .125)) / ratio);
  sum *= .25;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  float alpha = clamp(max(sum.r, max(sum.g, sum.b)) * 1.6, 0., 1.);
  gl_FragColor = vec4(clamp(sum + grain * .014 * alpha, 0., alpha), alpha);
}`

function start(canvas: HTMLCanvasElement, still: boolean) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const at = Object.fromEntries(['size', 'ratio', 'time', 'rise', 'lift', 'pointer'].map((name) => [name, gl.getUniformLocation(program, name)]))

  let frame = 0, visible = true, clock = 0, last = 0
  const aim = { x: .5, on: 0 }, now = { x: .5, on: 0 }
  const draw = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio || 1, 1.75)
    const w = Math.round(width * ratio), h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h)
    gl.uniform2f(at.size!, width, height)
    gl.uniform1f(at.ratio!, ratio)
    gl.uniform1f(at.time!, clock)
    gl.uniform1f(at.rise!, still ? 1 : 1 - Math.pow(1 - Math.min(clock / 2.2, 1), 4))
    // Narrow screens: the text takes more height, so the light starts lower.
    gl.uniform1f(at.lift!, width < 768 ? .13 : 0)
    gl.uniform3f(at.pointer!, now.x, 0, now.on)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const tick = (stamp: number) => {
    const step = Math.min((stamp - (last || stamp)) / 1000, .05)
    last = stamp; clock += step
    now.x += (aim.x - now.x) * Math.min(step * 3.2, 1)
    now.on += (aim.on - now.on) * Math.min(step * 2.4, 1)
    draw()
    frame = requestAnimationFrame(tick)
  }
  // Nothing is drawn while the hero is out of sight.
  const run = () => { cancelAnimationFrame(frame); last = 0; if (visible && !still) frame = requestAnimationFrame(tick) }
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const box = canvas.getBoundingClientRect()
    aim.x = (event.clientX - box.left) / box.width
    aim.on = event.clientY < box.bottom ? 1 : 0
  }
  const leave = () => { aim.on = 0 }
  const resize = new ResizeObserver(draw)
  const sight = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? true; run() })
  resize.observe(canvas); sight.observe(canvas)
  if (!still) { addEventListener('pointermove', move); document.documentElement.addEventListener('pointerleave', leave) }
  return () => {
    cancelAnimationFrame(frame); resize.disconnect(); sight.disconnect()
    removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave)
  }
}

/** Decoration only. Without WebGL a still picture takes its place. */
export function Slats({ still, className = '' }: { still: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    if (!canvas.current) return
    const stop = start(canvas.current, still)
    if (!stop) { setFlat(true); return }
    return stop
  }, [still])
  return flat
    ? <img src="/landing/slats.webp" alt="" className={`pointer-events-none h-full w-full object-cover object-bottom ${className}`} />
    : <canvas ref={canvas} aria-hidden="true" className={`pointer-events-none h-full w-full ${className}`} />
}
