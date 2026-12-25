import { useRef, useState, type PointerEvent } from 'react'
import { isCutout } from '../lib'
import { Stand } from './Studio'

export interface Shot<V extends string> { src: string; view: V }

/** A car with a few separate photos. They sit side by side and slide with the hand. The view buttons do the same for the keyboard. */
export default function Turn<V extends string>({ shots, view, onView, name }: { shots: Shot<V>[]; view: V; onView: (v: V) => void; name: string }) {
  const strip = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; t: number; dx: number } | null>(null)
  const [held, setHeld] = useState(false)
  // The other photos wait for the first one, so the car appears sooner.
  const [loaded, setLoaded] = useState(false)
  const n = shots.length
  const at = Math.max(0, shots.findIndex((s) => s.view === view))
  const pull = (dx: number) => strip.current?.style.setProperty('--dx', `${dx.toFixed(1)}px`)

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || n < 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, t: performance.now(), dx: 0 }
    setHeld(true)
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    d.dx = e.clientX - d.x
    // Past the first or last photo the strip gives a little, then holds.
    pull((at === 0 && d.dx > 0) || (at === n - 1 && d.dx < 0) ? d.dx * 0.25 : d.dx * 1.6)
  }
  function drop() {
    const d = drag.current
    if (!d) return
    drag.current = null
    setHeld(false)
    pull(0)
    const quick = performance.now() - d.t < 300 && Math.abs(d.dx) > 30
    if (!quick && Math.abs(d.dx) < Math.min(140, (strip.current?.clientWidth ?? 600) * 0.2)) return
    const next = shots[at - Math.sign(d.dx)]
    if (next) onView(next.view)
  }

  return (
    <div className={`turn ${held ? 'held' : ''} ${n > 1 ? '' : 'one'}`} onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onDragStart={(e) => e.preventDefault()}>
      <div ref={strip} className="strip-of" style={{ '--at': at } as React.CSSProperties}>
        {shots.map((s, i) => (i === at || loaded) && (
          <div key={s.src} className={`frame ${i === at ? 'on' : ''}`} style={{ left: `${i * 100}vw` }} aria-hidden={i !== at} onLoad={() => setLoaded(true)}>
            {isCutout(s.src) ? <Stand src={s.src} alt={`${name}, ${s.view}`} name={i === at && i === 0 ? 'car' : undefined} /> : <img className="upload" src={s.src} alt={`${name}, ${s.view}`} />}
          </div>
        ))}
      </div>
    </div>
  )
}
