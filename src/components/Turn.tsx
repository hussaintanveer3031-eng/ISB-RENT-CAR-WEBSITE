import { useRef, useState, type PointerEvent } from 'react'
import { isCutout, reducedMotion } from '../lib'
import { Stand } from './Studio'

export interface Shot<V extends string> { src: string; view: V }

/**
 * A car with a few separate photos. It leans toward the mouse, and dragging turns it on to the next photo.
 * With one photo it only leans. The view buttons do the same job for the keyboard.
 */
export default function Turn<V extends string>({ shots, view, onView, name }: { shots: Shot<V>[]; view: V; onView: (v: V) => void; name: string }) {
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; from: number } | null>(null)
  const [held, setHeld] = useState(false)
  // The other photos wait for the first one, so the car appears sooner.
  const [loaded, setLoaded] = useState(false)
  const n = shots.length
  const at = Math.max(0, shots.findIndex((s) => s.view === view))
  const lean = (deg: number) => box.current?.style.setProperty('--lean', `${deg.toFixed(2)}deg`)

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, from: at }
    setHeld(true)
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const b = e.currentTarget.getBoundingClientRect()
    if (!drag.current) {
      if (e.pointerType === 'mouse' && !reducedMotion()) lean(((e.clientX - b.left) / b.width - 0.5) * 14)
      return
    }
    const moved = (e.clientX - drag.current.x) / Math.min(240, b.width * 0.4)
    if (n === 1) return lean(32 * Math.tanh(moved * 1.2))
    // Half a step leans the photo one way. Past that, the next photo takes over leaning the other way.
    const next = Math.round(-moved)
    lean((moved + next) * 52)
    const shot = shots[(((drag.current.from + next) % n) + n) % n]!
    if (shot.view !== view) onView(shot.view)
  }
  function rest() { drag.current = null; setHeld(false); lean(0) }

  return (
    <div ref={box} className={`turn ${held ? 'held' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={rest} onPointerCancel={rest}
      onPointerLeave={() => { if (!drag.current) lean(0) }} onDragStart={(e) => e.preventDefault()}>
      {shots.map((s, i) => (i === at || loaded) && (
        <div key={s.src} className={`frame ${i === at ? 'on' : ''}`} aria-hidden={i !== at} onLoad={() => setLoaded(true)}>
          {isCutout(s.src) ? <Stand src={s.src} alt={`${name}, ${s.view}`} name={i === at && i === 0 ? 'car' : undefined} /> : <img className="upload" src={s.src} alt={`${name}, ${s.view}`} />}
        </div>
      ))}
    </div>
  )
}
