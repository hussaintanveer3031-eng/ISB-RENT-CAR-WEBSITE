import { type CSSProperties, useEffect, useId, useRef } from 'react'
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
 * The ramp, drawn with the same camera as the photo that stands on it. The shadow and the four tyre marks are painted
 * on the ramp itself, seen from above, so they always meet the tyres. `--turn` turns the ramp.
 */
export default function Ground({ stance }: { stance: Stance | null }) {
  const id = useId(), s = stance ?? PLAIN, { zoom, y } = placed(stance)
  const [length, width, base, track, ahead = 0] = s.car.map((m) => m * 100) as [number, number, number, number, number?]
  // From one photo to the next it turns the short way round.
  const last = useRef(s.turn), turn = s.turn + Math.round((last.current - s.turn) / 360) * 360
  useEffect(() => { last.current = turn }, [turn])
  const r = length * RADIUS, unit = s.scale * zoom // percent of the stage per metre
  const style = { '--y': `${y}%`, '--turn': `${turn}deg`, '--tilt': `${90 - s.tilt}deg`, '--far': `${(s.dist * unit).toFixed(2)}cqw`, '--size': `${((2 * r) / 100 * unit).toFixed(2)}cqw`, '--rim': `${(-0.13 * unit).toFixed(2)}cqw` } as CSSProperties
  return (
    <div className="ground" style={style} aria-hidden="true">
      <i />
      <svg viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`}>
        <defs>
          <radialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r}><stop offset="0" /><stop offset=".84" /><stop offset="1" /></radialGradient>
          <filter id={`${id}s`} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="17" /></filter>
          <filter id={`${id}t`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4.5" /></filter>
        </defs>
        <circle className="top" r={r} fill={`url(#${id}r)`} />
        <circle className="groove" r={r * 0.94} />
        <circle className="marks" r={r * 0.965} strokeDasharray={`2 ${(2 * Math.PI * r * 0.965) / 72 - 2}`} />
        <rect className="shade" x={-length * 0.49} y={-width * 0.5} width={length * 0.98} height={width} rx="40" filter={`url(#${id}s)`} />
        <g filter={`url(#${id}t)`}>
          {[-1, 1].flatMap((a) => [-1, 1].map((b) => <rect key={`${a}${b}`} x={ahead + (a * base) / 2 - 24} y={(b * track) / 2 - 14} width="48" height="28" rx="12" />))}
        </g>
      </svg>
    </div>
  )
}
