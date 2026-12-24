import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../lib'

/** A real photo turntable: drag, or use the arrow keys, to walk round the car. With `once` it shows one full turn, then waits. */
export default function Spin({ frames, name, once = false }: { frames: string[]; name: string; once?: boolean }) {
  const [at, setAt] = useState(3 % frames.length)
  const [ready, setReady] = useState(false)
  const drag = useRef<{ x: number; at: number } | null>(null)
  const touched = useRef(false)
  const n = frames.length
  const wrap = (i: number) => ((i % n) + n) % n

  useEffect(() => {
    let live = true
    void Promise.all(frames.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}) })).then(() => live && setReady(true))
    return () => { live = false }
  }, [frames])
  useEffect(() => {
    if (!ready || reducedMotion()) return
    let left = once ? n : Infinity
    const t = setInterval(() => { if (touched.current || left-- <= 0) clearInterval(t); else setAt((i) => wrap(i + 1)) }, once ? 170 : 260)
    return () => clearInterval(t)
  }, [ready])

  return (
    <div className="spin" role="slider" tabIndex={0} aria-label={`Turn the ${name}`} aria-valuemin={1} aria-valuemax={n} aria-valuenow={at + 1}
      onPointerDown={(e) => { touched.current = true; drag.current = { x: e.clientX, at }; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { if (drag.current) setAt(wrap(drag.current.at - Math.round((e.clientX - drag.current.x) / 45))) }}
      onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
      onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); touched.current = true; setAt((i) => wrap(i + d)) } }}>
      {frames.map((src, i) => <img key={src} src={src} alt="" draggable={false} style={{ visibility: i === at ? 'visible' : 'hidden' }} />)}
    </div>
  )
}
