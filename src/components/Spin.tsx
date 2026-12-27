import { useEffect, useRef, useState } from 'react'
import { reducedMotion, turnOf } from '../lib'
import Ground, { ringPainter } from './Ground'
import { painter } from './turntable'

const REST = 750, GLIDE = 850 // how long the slow turn stays on a photo, and how long it takes to the next, in milliseconds
const wrap = (i: number, n: number) => ((i % n) + n) % n
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)
/** Follows the hand, but holds on to each photo for a moment, so the pictures in between are only seen on the move. */
const catches = (at: number, stop: number) => {
  const k = Math.floor(at / stop), f = Math.min(1, Math.max(0, (at / stop - k - 0.2) / 0.6))
  return (k + f * f * (3 - 2 * f)) * stop
}

interface Motion { at: number; from: number; goal: number | null; t0: number; ms: number; x: number; t: number; v: number; hand: number; held: boolean; idle: number; left: number }

/**
 * A photo turntable. It always comes to rest on a real photo: the pictures in between only carry the movement.
 * Drag it and it follows the hand, then glides to the nearest photo. The arrow keys go one photo on. Left alone it goes round
 * photo by photo. With `once` it makes one turn, then waits. With `to` it goes from front (0) to rear (1) as told.
 */
export default function Spin({ frames, name, once = false, to }: { frames: string[]; name: string; once?: boolean; to?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), ring = useRef<HTMLCanvasElement>(null)
  const { list, start, stance, baked, stop, angles } = turnOf(frames)
  const n = list.length, told = to !== undefined
  // Position in pictures, the glide it is on (from, goal, start, length), where the hand wants the car, and the photos left to show.
  const s = useRef<Motion>({ at: told ? n / 4 : start, from: 0, goal: null, t0: 0, ms: 1, x: 0, t: 0, v: 0, hand: 0, held: false, idle: 0, left: once ? n / stop : Infinity })
  const wake = useRef(() => {})
  const [label, setLabel] = useState(start)

  useEffect(() => {
    const c = canvas.current!, st = s.current
    const paint = painter(c, list, stop, () => wake.current())
    // The ramp turns with the car: its angle at each real photo is known, and in between it goes on evenly.
    const turnRing = ring.current && angles ? ringPainter(ring.current, stance) : null
    const angle = (at: number) => {
      const k = Math.floor(at / stop), a = angles![k % angles!.length]!, b = angles![(k + 1) % angles!.length]!
      return a + ((b - a + 360) % 360) * (at / stop - k)
    }
    // The slow turn goes on when enough of the way to the next photo is here.
    const step = Math.max(1, Math.round(n / 72))
    const ahead = () => { for (let k = 0; k <= stop; k += step) if (!paint.tried(wrap(Math.round(st.at) + k, n))) return false; return true }
    let raf = 0, last = 0, seen = false, timer = 0
    const still = reducedMotion()

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(50, now - (last || now)), was = st.at
      last = now
      if (st.held) {
        if (now - st.t > 180) {
          // The hand waits: show the photo it is closest to, and go on from there.
          const rest = Math.round(st.hand / stop) * stop
          st.at += (rest - st.at) * (1 - Math.exp(-dt / 90))
          if (Math.abs(rest - st.at) < 0.4) { st.at = rest; st.hand = rest }
        } else st.at += (catches(st.hand, stop) - st.at) * (1 - Math.exp(-dt / 30))
        if (dt) st.v = st.v * 0.7 + ((st.at - was) / dt) * 0.3
      } else if (st.goal !== null) {
        if (told) {
          st.at += (st.goal - st.at) * (1 - Math.exp(-dt / 130))
          if (Math.abs(st.goal - st.at) < 0.4) { st.at = st.goal; st.goal = null }
        } else {
          const t = Math.min(1, (now - st.t0) / st.ms)
          st.at = st.from + (st.goal - st.from) * ease(t)
          if (t === 1) { st.at = wrap(Math.round(st.goal), n); st.goal = null; st.idle = Math.max(st.idle, now + REST) }
        }
      } else if (!still && st.left > 0 && now >= st.idle && ahead()) {
        st.left--
        glide(st, st.at + stop, GLIDE, now)
      }
      const moving = st.held || st.goal !== null
      paint.draw(wrap(st.at, n), dt && moving ? (st.at - was) / dt : 0)
      turnRing?.(angle(wrap(st.at, n)))
      if (seen && moving) raf = requestAnimationFrame(tick)
      else {
        last = 0
        setLabel(Math.round(wrap(st.at, n)) % n)
        clearTimeout(timer)
        if (seen && !still && st.left > 0) timer = window.setTimeout(() => wake.current(), Math.max(60, st.idle - now))
      }
    }
    wake.current = () => { raf ||= requestAnimationFrame(tick) }

    // The real photos first, then what the movement between them needs, finer and finer. The home page, where scrolling turns
    // the car, never needs the finest.
    const first = Math.round(wrap(st.at, n)) % n, order = new Set<number>([first])
    for (const parts of [n / stop, 72, 144, ...(told ? [] : [n])]) {
      const gap = Math.max(1, Math.round(n / parts)), from = Math.floor(first / gap) * gap
      // On the home page the car only turns from its front to its rear, which is half the set.
      for (let i = 0; i < n; i += gap) {
        const k = (from + i) % n
        if (!told || Math.abs(k - n / 2) <= n / 4) order.add(k)
      }
    }
    paint.load([...order])

    const io = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); if (seen) { st.idle = Math.max(st.idle, performance.now() + REST); wake.current() } })
    io.observe(c)
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer); wake.current = () => {}; paint.stop() }
  }, [list, n, stop, told, angles, stance])

  const st = s.current
  useEffect(() => {
    if (to === undefined) return
    st.goal = Math.round((n * (0.25 + to / 2)) / stop) * stop
    st.left = 0
    wake.current()
  }, [to, n, stop])
  /** Glides to a photo, the short way, in a time that fits the distance. */
  const goTo = (goal: number, now = performance.now()) => {
    const far = Math.abs(goal - st.at) / stop
    glide(st, goal, reducedMotion() ? 0 : Math.min(1100, 320 + 560 * Math.sqrt(far)), now)
    if (once) st.left = 0
    // On the gallery it carries on by itself after a while. On a car page the visitor has taken over.
    st.idle = now + 5000
    wake.current()
  }
  const letGo = () => {
    if (!st.held) return
    st.held = false
    // A flick carries it on to the next photos.
    const push = performance.now() - st.t > 80 ? 0 : Math.max(-2 * stop, Math.min(2 * stop, st.v * 220))
    goTo(Math.round((st.at + push) / stop) * stop)
  }
  if (to !== undefined) return <div className="spin told"><Ground stance={stance} ring={baked && ring} /><canvas ref={canvas} /></div>
  return (
    <div className="spin" role="slider" tabIndex={0} aria-label={`Turn the ${name}`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round((label / n) * 360)} aria-valuetext={`${Math.round((label / n) * 360)} degrees`}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); Object.assign(st, { held: true, goal: null, x: e.clientX, t: performance.now(), v: 0, hand: st.at }); wake.current() }}
      onPointerMove={(e) => {
        if (!st.held) return
        // One sweep across most of the stage is one full turn.
        st.hand -= ((e.clientX - st.x) / Math.min(900, e.currentTarget.clientWidth * 0.95)) * n
        st.x = e.clientX
        st.t = performance.now()
        wake.current()
      }}
      onPointerUp={letGo} onPointerCancel={letGo}
      onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); goTo((Math.round((st.goal ?? st.at) / stop) + d) * stop) } }}>
      <Ground stance={stance} ring={baked && ring} />
      <canvas ref={canvas} />
    </div>
  )
}

function glide(st: Motion, goal: number, ms: number, now: number) {
  Object.assign(st, { from: st.at, goal, t0: now, ms: ms || 1 })
}
