import { useEffect, useRef, useState } from 'react'
import { reducedMotion, turnOf } from '../lib'

const TURN = 18_000 // one slow walk round the car, in milliseconds
const wrap = (i: number, n: number) => ((i % n) + n) % n

/**
 * A photo turntable. Drag it and it follows the hand, then glides to a stop. The arrow keys work too.
 * Left alone it turns slowly. With `once` it makes one turn, then waits. With `to` it goes from front (0) to rear (1) as told.
 */
export default function Spin({ frames, name, once = false, to }: { frames: string[]; name: string; once?: boolean; to?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { list, start } = turnOf(frames)
  const n = list.length
  // Position in frames, speed in frames per millisecond, and what the hand is doing.
  const s = useRef({ at: to === undefined ? start : n / 4, goal: -1, v: 0, x: 0, t: 0, held: false, idle: 0, left: once ? n : Infinity })
  const wake = useRef(() => {})
  const [label, setLabel] = useState(start)

  useEffect(() => {
    const c = canvas.current!, g = c.getContext('2d')!, st = s.current
    const pics = list.map(() => new Image()), ready = new Set<number>(), tried = new Set<number>()
    // The slow turn may run as long as the next few pictures are here.
    const ahead = () => { for (let i = 0; i < Math.min(8, n); i++) if (!tried.has(wrap(Math.floor(st.at) + i, n))) return false; return true }
    let raf = 0, last = 0, shown = -1, seen = false, live = true
    const still = reducedMotion()

    const draw = () => {
      let best = -1, gap = n
      for (const i of ready) { const d = Math.abs(wrap(i - st.at + n / 2, n) - n / 2); if (d < gap) { gap = d; best = i } }
      if (best < 0 || best === shown) return
      const p = pics[best]!
      if (c.width !== p.naturalWidth) { c.width = p.naturalWidth; c.height = p.naturalHeight }
      g.clearRect(0, 0, c.width, c.height)
      // The shadow under the car is long from the side and short from the front.
      const turn = (best / n) * Math.PI * 2, half = c.width * (0.45 * Math.abs(Math.cos(turn)) + 0.24 * Math.abs(Math.sin(turn)))
      g.save()
      g.translate(c.width / 2, c.height * 0.905)
      g.scale(half, c.height * 0.075)
      const shade = g.createRadialGradient(0, 0, 0.2, 0, 0, 1)
      shade.addColorStop(0, 'rgb(0 0 0 / 0.75)')
      shade.addColorStop(1, 'rgb(0 0 0 / 0)')
      g.fillStyle = shade
      g.fillRect(-1, -1, 2, 2)
      g.restore()
      g.drawImage(p, 0, 0)
      shown = best
    }
    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(50, now - (last || now))
      last = now
      const auto = !still && st.left > 0 && ahead() && now > st.idle
      if (st.goal >= 0) {
        st.v = Math.abs(st.goal - st.at) < 0.05 ? 0 : 1
        st.at += (st.goal - st.at) * (1 - Math.exp(-dt / 110))
      } else if (!st.held) {
        const cruise = auto ? n / TURN : 0
        // Ease from the speed the hand left behind to the slow turn, or to rest.
        st.v += (cruise - st.v) * (1 - Math.exp(-dt / (auto ? 700 : 420)))
        if (!auto && Math.abs(st.v) < 0.0004) st.v = 0
        st.at = wrap(st.at + st.v * dt, n)
        if (auto) st.left -= st.v * dt
      }
      draw()
      if (seen && (st.held || st.v || (!still && st.left > 0))) raf = requestAnimationFrame(tick)
      else { last = 0; setLabel(Math.round(st.at) % n) }
    }
    wake.current = () => { raf ||= requestAnimationFrame(tick) }

    // The first picture, then one in six for quick drags, then the rest in the order the slow turn needs them.
    const order: number[] = []
    for (const gap of [n, 6, 1]) for (let i = 0; i < n; i += gap) { const j = (start + i) % n; if (!order.includes(j)) order.push(j) }
    const load = async () => {
      while (live && order.length) {
        const i = order.shift()!, p = pics[i]!
        p.src = list[i]!
        try { await p.decode() } catch { tried.add(i); continue }
        if (!live) return
        ready.add(i)
        tried.add(i)
        shown = -1
        wake.current()
      }
    }
    void load().then(() => Promise.all(Array.from({ length: 12 }, load)))

    const io = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); if (seen) wake.current() })
    io.observe(c)
    return () => { live = false; io.disconnect(); cancelAnimationFrame(raf); for (const p of pics) p.src = '' }
  }, [list])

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
  if (to !== undefined) return <div className="spin told"><canvas ref={canvas} /></div>
  return (
    <div className="spin" role="slider" tabIndex={0} aria-label={`Turn the ${name}`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round((label / n) * 360)} aria-valuetext={`${Math.round((label / n) * 360)} degrees`}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); Object.assign(st, { held: true, x: e.clientX, t: performance.now(), v: 0 }); wake.current() }}
      onPointerMove={(e) => {
        if (!st.held) return
        // One sweep across most of the stage is one full turn.
        const now = performance.now(), moved = -((e.clientX - st.x) / Math.min(900, e.currentTarget.clientWidth * 0.95)) * n
        st.at = wrap(st.at + moved, n)
        st.v = st.v * 0.6 + Math.max(-0.12, Math.min(0.12, moved / Math.max(8, now - st.t))) * 0.4
        st.x = e.clientX
        st.t = now
        wake.current()
      }}
      onPointerUp={letGo} onPointerCancel={letGo}
      onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); if (once) st.left = 0; st.idle = performance.now() + 5000; st.v = 0; st.at = wrap(Math.round(st.at) + d * Math.max(1, n / 36), n); setLabel(st.at); wake.current() } }}>
      <canvas ref={canvas} />
    </div>
  )
}
