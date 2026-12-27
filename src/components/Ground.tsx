import { type CSSProperties, memo, useId } from 'react'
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

/**
 * The ramp, drawn with the same camera as the photo that stands on it. The shadow and the four tyre marks are worked out
 * on the ramp itself, so they always meet the tyres. A `bare` ramp has neither, because the turntable pictures carry
 * their own. The ramp looks the same from every side, so it stays still while the car on it turns.
 *
 * It is a flat drawing of what the camera sees. Tilting a round drawing with CSS instead gives it a ragged edge.
 */
export default memo(function Ground({ stance, bare = false }: { stance: Stance | null; bare?: boolean }) {
  const id = useId(), s = stance ?? PLAIN, { zoom, y } = placed(stance)
  const [length, width, base, track, ahead = 0] = s.car as [number, number, number, number, number?]
  const r = length * RADIUS, unit = s.scale * zoom * 10 // thousandths of the stage width per metre
  const tilt = (s.tilt * Math.PI) / 180, turn = (s.turn * Math.PI) / 180, sin = Math.sin(tilt), cos = Math.cos(tilt)
  /** Where the camera sees a point: metres to the right on the ramp, metres towards the viewer, metres up. */
  const see = (x: number, near: number, up = 0) => {
    const f = (unit * s.dist) / (s.dist - near * cos - up * sin)
    return [x * f, (near * sin - up * cos) * f]
  }
  const path = (points: number[][]) => `M${points.map(([x, v]) => `${x!.toFixed(1)} ${v!.toFixed(1)}`).join('L')}Z`
  const ring = (radius: number, up?: (near: number) => number) => path(Array.from({ length: 180 }, (_, i) => {
    const a = (i * Math.PI) / 90, near = radius * Math.sin(a)
    return see(radius * Math.cos(a), near, up?.(near))
  }))
  /** A box on the ramp that turns with the car: how far ahead of its middle, how far to its side, and half its size. */
  const box = (x: number, side: number, l: number, w: number) => path([[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, b]) => {
    const px = x + a!, py = side + b!
    return see(px * Math.cos(turn) - py * Math.sin(turn), px * Math.sin(turn) + py * Math.cos(turn))
  }))
  const marks = Array.from({ length: 72 }, (_, i) => {
    const a = (i * Math.PI) / 36, d = 0.004
    return path([[a - d, 0.952], [a + d, 0.952], [a + d, 0.976], [a - d, 0.976]].map(([t, k]) => see(r * k! * Math.cos(t!), r * k! * Math.sin(t!))))
  }).join('')
  const blur = (metres: number) => `${(metres * unit).toFixed(1)} ${(metres * unit * sin * 1.6).toFixed(1)}`
  return (
    <svg className="ground" viewBox="-500 -500 1000 1000" style={{ '--y': `${y}%` } as CSSProperties} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}r`}><stop offset="0" /><stop offset=".84" /><stop offset="1" /></radialGradient>
        <filter id={`${id}s`} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation={blur(0.17)} /></filter>
        <filter id={`${id}t`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={blur(0.045)} /></filter>
      </defs>
      <path className="rim" d={ring(r, (near) => (near > 0 ? -0.13 : 0))} />
      <path className="top" d={ring(r)} fill={`url(#${id}r)`} />
      <path className="groove" d={ring(r * 0.94)} />
      <path className="marks" d={marks} />
      {!bare && <><path className="shade" d={box(0, 0, length * 0.49, width * 0.5)} filter={`url(#${id}s)`} />
      <g filter={`url(#${id}t)`}>
        {[-1, 1].flatMap((a) => [-1, 1].map((b) => <path key={`${a}${b}`} d={box(ahead + (a * base) / 2, (b * track) / 2, 0.24, 0.14)} />))}
      </g></>}
    </svg>
  )
})
