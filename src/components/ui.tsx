import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { askAbout, type Car, cover, priceLabel, render, thumb } from '../lib'

export const Arrow = ({ flip = false }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** Fades content in once, the first time it is scrolled to. */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { rootMargin: '0px 0px -8% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`reveal ${className}`}>{children}</div>
}

const VIEWS = [['photo_front', 'Front', 'front'], ['photo_side', 'Side', 'side'], ['photo_rear', 'Rear', 'rear']] as const
export const photosOf = (c: Car) => VIEWS.flatMap(([k, label]) => (c[k] ? [{ src: c[k]!, label }] : []))

export function CarCard({ car }: { car: Car }) {
  const [at, setAt] = useState<number | null>(null)
  const [key, label, view] = VIEWS[at ?? 0]!
  const src = at === null ? cover(car) : car[key] ? thumb(car[key]) : render(car, view)
  return (
    <article className="card">
      <Link to={`/fleet/${car.slug}`} className="card-photo" aria-label={`${car.name}, details`}>
        <img src={src} alt={car[key] ? `${car.name}, ${label.toLowerCase()}` : `3D ${car.category.toLowerCase()} shown for ${car.name}, ${label.toLowerCase()}`} loading="lazy" />
        {!car[key] && <small>3D preview</small>}
      </Link>
      <div className="card-views" role="group" aria-label={`${car.name} view`}>
        {VIEWS.map(([k, l], i) => <button key={k} type="button" aria-pressed={i === (at ?? 0)} onClick={() => setAt(i)}>{l}</button>)}
      </div>
      <div className="card-body">
        <h3><Link to={`/fleet/${car.slug}`}>{car.name}</Link></h3>
        <p className="muted">{car.category}{car.seats ? `, ${car.seats} seats` : ''}</p>
        <p className="price">{priceLabel(car)}{car.price_day && <span> / day</span>}</p>
        <div className="row">
          <Link className="btn small" to={`/fleet/${car.slug}`}>View car</Link>
          <a className="btn small red" href={askAbout(car)} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>
      </div>
    </article>
  )
}

export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const measure = () => {
    const el = ref.current!
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })
  }
  useEffect(() => {
    const ro = new ResizeObserver(measure)
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [children])
  const move = (d: number) => ref.current!.scrollBy({ left: d * ref.current!.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="carousel">
      <div className="carousel-track" ref={ref} onScroll={measure} tabIndex={0} role="group" aria-label={label}>{children}</div>
      <div className="carousel-nav">
        <button type="button" className="round" aria-label="Previous cars" disabled={edge.start} onClick={() => move(-1)}><Arrow flip /></button>
        <button type="button" className="round" aria-label="Next cars" disabled={edge.end} onClick={() => move(1)}><Arrow /></button>
      </div>
    </div>
  )
}
