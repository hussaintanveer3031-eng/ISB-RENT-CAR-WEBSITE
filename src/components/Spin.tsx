import { useEffect, useRef, useState } from 'react'
import { reducedMotion, turnOf } from '../lib'
import Ground from './Ground'
import { painter } from './turntable'

const TURN = 18_000 // one slow walk round the car, in milliseconds
const wrap = (i: number, n: number) => ((i % n) + n) % n
/** The hand can throw the car at two turns a second at most. */
const clampSpeed = (v: number, n: number) => Math.max(-n / 500, Math.min(n / 500, v))

/**
 * A photo turntable. Drag it and it follows the hand, then glides to a stop. The arrow keys work too.
 * Left alone it turns slowly. With `once` it makes one turn, then waits. With `to` it goes from front (0) to rear (1) as told.
 */
export default function Spin({ frames, name, once = false, to }: { frames: string[]; name: string; once?: boolean; to?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { list, start, stance, baked } = turnOf(frames)
  const n = list.length, told = to !== undefined
  // Position in frames, speed in frames per millisecond, and what the hand is doing. `hand` is where the hand wants the car.
  const s = useRef({ at: to === undefined ? start : n / 4, goal: -1, v: 0, x: 0, t: 0, hand: 0, held: false, idle: 0, left: once ? n : Infinity })
  const wake = useRef(() => {})
  const [label, setLabel] = useState(start)

  useEffect(() => {
    const c = canvas.current!, st = s.current
    const paint = painter(c, list, () => wake.current())
    // The slow turn may run as long as the next pictures are here, one in every 5 degrees.
    const five = Math.max(1, Math.round(n / 72))
    const ahead = () => { const i = Math.floor(st.at / five) * five; for (let k = 0; k < Math.min(8, n); k++) if (!paint.tried(wrap(i + k * five, n))) return false; return true }
    let raf = 0, last = 0, seen = false
    const still = reducedMotion()

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(50, now - (last || now))
      last = now
      const was = st.at
      const auto = !still && st.left > 0 && ahead() && now > st.idle
      if (st.goal >= 0) {
        st.v = Math.abs(st.goal - st.at) < 0.05 ? 0 : 1
        st.at += (st.goal - st.at) * (1 - Math.exp(-dt / 110))
      } else if (st.held) {
        // Just enough easing to even out the steps of the mouse.
        const step = (st.hand - st.at) * (1 - Math.exp(-dt / 18))
        st.at += step
        if (dt) st.v = st.v * 0.7 + clampSpeed(step / dt, n) * 0.3
      } else {
        const cruise = auto ? n / TURN : 0
        // Ease from the speed the hand left behind to the slow turn, or to rest.
        st.v += (cruise - st.v) * (1 - Math.exp(-dt / (auto ? 700 : 420)))
        if (!auto && Math.abs(st.v) < n * 5e-6) st.v = 0
        st.at += st.v * dt
        if (auto) st.left -= st.v * dt
      }
      paint.draw(wrap(st.at, n), dt ? (st.at - was) / dt : 0)
      if (seen && (st.held || st.v || (!still && st.left > 0))) raf = requestAnimationFrame(tick)
      else { last = 0; setLabel(Math.round(wrap(st.at, n)) % n) }
    }
    wake.current = () => { raf ||= requestAnimationFrame(tick) }

    // The first picture, then one in every 15 degrees for quick drags, then finer and finer. The home page, where scrolling
    // turns the car, never needs the finest.
    const first = Math.round(wrap(st.at, n)) % n, order = new Set<number>([first])
    for (const parts of [24, 72, 144, ...(told ? [] : [n])]) {
      const gap = Math.max(1, Math.round(n / parts)), from = Math.floor(first / gap) * gap
      // On the home page the car only turns from its front to its rear, which is half the set.
      for (let i = 0; i < n; i += gap) {
        const k = (from + i) % n
        if (!told || Math.abs(k - n / 2) <= n / 4) order.add(k)
      }
    }
    paint.load([...order])

    const io = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); if (seen) wake.current() })
    io.observe(c)
    return () => { io.disconnect(); cancelAnimationFrame(raf); wake.current = () => {}; paint.stop() }
  }, [list, n, told])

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
  if (to !== undefined) return <div className="spin told"><Ground stance={stance} bare={baked} /><canvas ref={canvas} /></div>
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
      <Ground stance={stance} bare={baked} />
      <canvas ref={canvas} />
    </div>
  )
}
