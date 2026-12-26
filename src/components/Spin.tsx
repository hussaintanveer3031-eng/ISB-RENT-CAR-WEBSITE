import { useEffect, useRef, useState } from 'react'
import { reducedMotion, turnOf } from '../lib'
import Ground from './Ground'
import { painter } from './turntable'

const TURN = 18_000 // one slow walk round the car, in milliseconds
const wrap = (i: number, n: number) => ((i % n) + n) % n

/**
 * A photo turntable. Drag it and it follows the hand, then glides to a stop. The arrow keys work too.
 * Left alone it turns slowly. With `once` it makes one turn, then waits. With `to` it goes from front (0) to rear (1) as told.
 */
export default function Spin({ frames, name, once = false, to }: { frames: string[]; name: string; once?: boolean; to?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { list, start, stance, flow } = turnOf(frames)
  const n = list.length
  // Position in frames, speed in frames per millisecond, and what the hand is doing. `hand` is where the hand wants the car.
  const s = useRef({ at: to === undefined ? start : n / 4, goal: -1, v: 0, x: 0, t: 0, hand: 0, held: false, idle: 0, left: once ? n : Infinity })
  const wake = useRef(() => {})
  const [label, setLabel] = useState(start)

  useEffect(() => {
    const c = canvas.current!, st = s.current
    const ground = stance && c.parentElement!.querySelector<HTMLElement>('.ground')
    const paint = painter(c, list, flow, () => wake.current())
    // The slow turn may run as long as the next few pictures are here.
    const ahead = () => { for (let i = 0; i < Math.min(8, n); i++) if (!paint.tried(wrap(Math.floor(st.at) + i, n))) return false; return true }
    let raf = 0, last = 0, seen = false
    const still = reducedMotion()

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(50, now - (last || now))
      last = now
      const auto = !still && st.left > 0 && ahead() && now > st.idle
      if (st.goal >= 0) {
        st.v = Math.abs(st.goal - st.at) < 0.01 ? 0 : 1
        st.at += (st.goal - st.at) * (1 - Math.exp(-dt / 110))
      } else if (st.held) {
        // The car has weight: it follows the hand closely, but never jumps.
        const step = (st.hand - st.at) * (1 - Math.exp(-dt / 45))
        st.at += step
        if (dt) st.v = st.v * 0.7 + Math.max(-0.12, Math.min(0.12, step / dt)) * 0.3
      } else {
        const cruise = auto ? n / TURN : 0
        // Ease from the speed the hand left behind to the slow turn, or to rest.
        st.v += (cruise - st.v) * (1 - Math.exp(-dt / (auto ? 700 : 420)))
        if (!auto && Math.abs(st.v) < 0.0004) st.v = 0
        st.at += st.v * dt
        if (auto) st.left -= st.v * dt
      }
      paint.draw(wrap(st.at, n))
      // The ramp turns with the car, so the tyres stay on the same spot of it.
      ground?.style.setProperty('--turn', `${(st.at / n) * 360}deg`)
      if (seen && (st.held || st.v || (!still && st.left > 0))) raf = requestAnimationFrame(tick)
      else { last = 0; setLabel(Math.round(wrap(st.at, n)) % n) }
    }
    wake.current = () => { raf ||= requestAnimationFrame(tick) }

    // The first picture, then one in six for quick drags, then the rest in the order the slow turn needs them.
    const first = Math.round(wrap(st.at, n)) % n, order = new Set<number>()
    for (const gap of [n, 6, 1]) for (let i = 0; i < n; i += gap) order.add((first + i) % n)
    paint.load([...order])

    const io = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); if (seen) wake.current() })
    io.observe(c)
    const ro = new ResizeObserver(() => wake.current())
    ro.observe(c)
    return () => { io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); wake.current = () => {}; paint.stop() }
  }, [list, flow, stance, n])

  const st = s.current
  useEffect(() => {
    if (to === undefined) return
    st.goal = n * (0.25 + to / 2)
    st.left = 0
    st.v = 1
    wake.current()
  }, [to])
  const letGo = () => {
    if (!st.held) return
    st.held = false
    if (performance.now() - st.t > 80 || reducedMotion()) st.v = 0
    // On the gallery it carries on by itself after a while. On a car page the visitor has taken over.
    if (once) st.left = 0
    st.idle = performance.now() + 5000
    wake.current()
  }
  if (to !== undefined) return <div className="spin told"><Ground stance={stance} /><canvas ref={canvas} /></div>
  return (
    <div className="spin" role="slider" tabIndex={0} aria-label={`Turn the ${name}`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round((label / n) * 360)} aria-valuetext={`${Math.round((label / n) * 360)} degrees`}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); Object.assign(st, { held: true, x: e.clientX, t: performance.now(), v: 0, hand: st.at }); wake.current() }}
      onPointerMove={(e) => {
        if (!st.held) return
        // One sweep across most of the stage is one full turn.
        st.hand -= ((e.clientX - st.x) / Math.min(900, e.currentTarget.clientWidth * 0.95)) * n
        st.x = e.clientX
        st.t = performance.now()
        wake.current()
      }}
      onPointerUp={letGo} onPointerCancel={letGo}
      onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); if (once) st.left = 0; st.idle = performance.now() + 5000; st.v = 0; st.at = Math.round(st.at) + d * Math.max(1, n / 36); setLabel(wrap(st.at, n)); wake.current() } }}>
      <Ground stance={stance} />
      <canvas ref={canvas} />
    </div>
  )
}
