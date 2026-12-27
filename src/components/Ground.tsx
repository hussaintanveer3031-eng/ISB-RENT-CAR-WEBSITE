import { type CSSProperties, memo, type Ref, useId } from 'react'
import type { Stance } from '../lib'

// A photo we know nothing about, such as a new upload: a three-quarter view with the wheels near the bottom of the frame.
const PLAIN: Stance = { turn: 40, tilt: 7, dist: 14, scale: 23, x: 50, y: 85, car: [4.7, 1.8, 2.75, 1.55], fixed: true }
const RADIUS = 0.585 // of the ramp, in car lengths
const TYRE = 93 // height of the lowest tyre in every photo, in percent

/** Close-up photos are drawn a little smaller, so that the ramp keeps about the same size from view to view. */
export function placed(at: Stance | null) {
  const s = at ?? PLAIN
  if (s.fixed) return { zoom: 1, y: s.y }
  const zoom = Math.min(1, (90 / (s.scale * s.car[0]!)) ** 0.6)
  return { zoom, y: Math.min(87, 97 - (TYRE - s.y) * zoom) }
}

/** Works out what the camera sees of a ramp: turns metres to the right, metres towards the viewer and metres up into thousandths of the stage width. */
function camera(stance: Stance | null) {
  const s = stance ?? PLAIN, { zoom, y } = placed(stance), unit = s.scale * zoom * 10 // thousandths of the stage width per metre
  const tilt = (s.tilt * Math.PI) / 180, sin = Math.sin(tilt), cos = Math.cos(tilt)
  const see = (x: number, near: number, up = 0) => {
    const f = (unit * s.dist) / (s.dist - near * cos - up * sin)
    return [x * f, (near * sin - up * cos) * f] as const
  }
  return { s, y, unit, sin, see, r: s.car[0]! * RADIUS }
}

/** The marks round the edge of the ramp, turned by an angle in radians. Every sixth one is longer. */
function marksAt(r: number, see: ReturnType<typeof camera>['see'], turn: number) {
  return Array.from({ length: 72 }, (_, i) => {
    const a = turn + (i * Math.PI) / 36, long = i % 6 === 0, d = long ? 0.0055 : 0.004, from = long ? 0.875 : 0.952
    return [[a - d, from], [a + d, from], [a + d, 0.976], [a - d, 0.976]].map(([t, k]) => see(r * k! * Math.cos(t!), r * k! * Math.sin(t!)))
  })
}

/** Draws the marks on the `.ring` canvas of a turning ramp. Returns a function that takes the angle in degrees. */
export function ringPainter(canvas: HTMLCanvasElement, stance: Stance | null) {
  const { see, r } = camera(stance), g = canvas.getContext('2d')!
  let last = NaN
  return (degrees: number) => {
    const w = Math.min(1800, Math.round(canvas.clientWidth * devicePixelRatio))
    if (!w || (Math.abs(degrees - last) < 0.02 && canvas.width === w)) return
    if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w / 3) } else g.clearRect(0, 0, w, canvas.height)
    // The canvas is 1.2 times as wide as the stage, and the middle of the ramp is in its middle.
    const k = w / 1200
    g.beginPath()
    for (const mark of marksAt(r, see, (degrees * Math.PI) / 180)) mark.forEach(([x, v], i) => (i ? g.lineTo(x * k + w / 2, v * k + w / 6) : g.moveTo(x * k + w / 2, v * k + w / 6)))
    g.fillStyle = '#fff'
    g.fill()
    last = degrees
  }
}

/**
 * The ramp, drawn with the same camera as the photo that stands on it. The shadow and the four tyre marks are worked out
 * on the ramp itself, so they always meet the tyres. Under a turntable (`ring`) it has neither, because the turntable
 * pictures carry their own, and the marks round its edge are on a canvas of their own, so that they can turn with the car.
 *
 * It is a flat drawing of what the camera sees. Tilting a round drawing with CSS instead gives it a ragged edge.
 */
export default memo(function Ground({ stance, ring: turning }: { stance: Stance | null; ring?: Ref<HTMLCanvasElement> | false }) {
  const id = useId(), { s, y, unit, sin, see, r } = camera(stance)
  const [length, width, base, track, ahead = 0] = s.car as [number, number, number, number, number?]
  const turn = (s.turn * Math.PI) / 180, at = { '--y': `${y}%` } as CSSProperties
  const path = (points: (readonly number[])[]) => `M${points.map(([x, v]) => `${x!.toFixed(1)} ${v!.toFixed(1)}`).join('L')}Z`
  const ring = (radius: number, up?: (near: number) => number) => path(Array.from({ length: 180 }, (_, i) => {
    const a = (i * Math.PI) / 90, near = radius * Math.sin(a)
    return see(radius * Math.cos(a), near, up?.(near))
  }))
  /** A box on the ramp that turns with the car: how far ahead of its middle, how far to its side, and half its size. */
  const box = (x: number, side: number, l: number, w: number) => path([[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, b]) => {
    const px = x + a!, py = side + b!
    return see(px * Math.cos(turn) - py * Math.sin(turn), px * Math.sin(turn) + py * Math.cos(turn))
  }))
  const blur = (metres: number) => `${(metres * unit).toFixed(1)} ${(metres * unit * sin * 1.6).toFixed(1)}`
  return <>
    <svg className="ground" viewBox="-500 -500 1000 1000" style={at} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}r`}><stop offset="0" /><stop offset=".84" /><stop offset="1" /></radialGradient>
        <filter id={`${id}s`} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation={blur(0.17)} /></filter>
        <filter id={`${id}t`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={blur(0.045)} /></filter>
      </defs>
      <path className="rim" d={ring(r, (near) => (near > 0 ? -0.13 : 0))} />
      <path className="top" d={ring(r)} fill={`url(#${id}r)`} />
      <path className="groove" d={ring(r * 0.94)} />
      {!turning && <><path className="marks" d={marksAt(r, see, 0).map(path).join('')} />
      <path className="shade" d={box(0, 0, length * 0.49, width * 0.5)} filter={`url(#${id}s)`} />
      <g filter={`url(#${id}t)`}>
        {[-1, 1].flatMap((a) => [-1, 1].map((b) => <path key={`${a}${b}`} d={box(ahead + (a * base) / 2, (b * track) / 2, 0.24, 0.14)} />))}
      </g></>}
    </svg>
    {turning && <canvas className="ground ring" ref={turning} style={at} />}
  </>
})
