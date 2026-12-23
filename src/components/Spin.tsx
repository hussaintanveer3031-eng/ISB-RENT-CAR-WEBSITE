import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../lib'

/** A real photo turntable: drag, or use the arrow keys, to walk round the car. */
export default function Spin({ frames, name }: { frames: string[]; name: string }) {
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
    const t = setInterval(() => { if (!touched.current) setAt((i) => wrap(i + 1)) }, 260)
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

/** The same turntable driven by scrolling. Frame 4 is the front of the car and frame 10 is the rear. */
export function ScrollSpin({ frames, progress, name }: { frames: string[]; progress: () => number; name: string }) {
  const [at, setAt] = useState(3)
  useEffect(() => {
    const on = () => setAt(3 + Math.round(progress() * 6))
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [progress])
  return (
    <div className="scroll-spin" role="img" aria-label={`${name}, turning as you scroll`}>
      {frames.slice(3, 10).map((src, i) => <img key={src} src={src} alt="" style={{ visibility: i + 3 === at ? 'visible' : 'hidden' }} />)}
    </div>
  )
}
