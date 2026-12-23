import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useViewTransitionState } from 'react-router-dom'
import { askAbout, type Car, cover, daysLabel, pkr, priceLabel, quote, thumb, tripDays, useBusiness, useTrip } from '../lib'
import { Brand } from './Social'

const Icon = ({ d, flip = false }: { d: string; flip?: boolean }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
export const Arrow = ({ flip = false }) => <Icon d="M5 12h14M13 6l6 6-6 6" flip={flip} />
export const Chevron = () => <Icon d="M7 10l5 5 5-5" />

/** Brings content in once, the first time it is scrolled to. Headings inside rise out of a mask. */
export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { rootMargin: '0px 0px -8% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`reveal ${className}`} style={{ '--delay': `${delay}ms` } as CSSProperties}>{children}</div>
}

export const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`${n} out of 5 stars`}>{'★'.repeat(n)}<i>{'★'.repeat(5 - n)}</i></span>

export const VIEWS = [['photo_front', 'Front', 'front'], ['photo_side', 'Side', 'side'], ['photo_rear', 'Rear', 'rear']] as const
/** The views this car has a real photo of. */
export const viewsOf = (c: Car) => VIEWS.filter(([k]) => c[k])
export const photosOf = (c: Car) => VIEWS.flatMap(([k, label]) => (c[k] ? [{ src: c[k]!, label }] : []))
export const specsOf = (c: Car) => [c.category, c.seats && `${c.seats} seats`, c.transmission, c.fuel, c.driver].filter(Boolean).join(', ')

export function CarCard({ car, booked = false }: { car: Car; booked?: boolean }) {
  const { trip } = useTrip()
  const { chat } = useBusiness()
  const [at, setAt] = useState<number | null>(null)
  const to = `/fleet/${car.slug}`
  const opening = useViewTransitionState(to)
  const views = viewsOf(car)
  const [key, label] = (views[at ?? 0] ?? VIEWS[0])!
  const src = at === null || !car[key] ? cover(car) : thumb(car[key])
  const q = quote(car, tripDays(trip))
  return (
    <article className="card">
      <Link to={to} className="card-photo" aria-label={`${car.name}, details`} viewTransition>
        <img key={src} src={src} width="640" height="384" loading="lazy" style={opening ? { viewTransitionName: 'car' } : undefined}
          alt={car[key] ? `${car.name}, ${label.toLowerCase()}` : `3D ${car.category.toLowerCase()} shown for ${car.name}`} />
        {booked ? <small className="badge">Booked on your dates</small> : !car[key] && <small>3D preview</small>}
      </Link>
      <div className="card-views" role="group" aria-label={`${car.name} view`}>
        {(views.length ? views : VIEWS.slice(0, 1)).map(([k, l], i) => <button key={k} type="button" aria-pressed={i === (at ?? 0)} onClick={() => setAt(i)}>{l}</button>)}
      </div>
      <div className="card-body">
        <h3><Link to={to} viewTransition>{car.name}</Link></h3>
        <p className="muted">{specsOf(car)}</p>
        <p className="price">{priceLabel(car)}{car.price_day && <span> / day</span>}</p>
        {q && <p className="muted">{pkr(q.total)} for {daysLabel(q.days)}</p>}
        <div className="row">
          <Link className="btn small red" to={`/book?car=${car.slug}`} viewTransition>Book</Link>
          <Link className="btn small" to={to} viewTransition>View car</Link>
          <a className="round small" href={chat(askAbout(car))} target="_blank" rel="noreferrer" aria-label={`Ask about ${car.name} on WhatsApp`}><Brand name="whatsapp" /></a>
        </div>
      </div>
    </article>
  )
}

export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const measure = () => {
    const el = ref.current
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })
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

const STEPS = [
  ['Choose a car', 'Compare photos, seats and daily prices, or ask us to pick one for your trip.'],
  ['Send your dates', 'Give the pick-up place, the times and the number of passengers. You see an estimate, then WhatsApp opens with everything written out.'],
  ['We confirm', 'We reply to agree the car, the price and what is included.'],
  ['Drive', 'Collect the car at our office or at the place we agreed.'],
] as const
export const Steps = () => <ol className="steps">{STEPS.map(([t, d], i) => <li key={t}><Reveal delay={i * 90}><h3>{t}</h3><p>{d}</p></Reveal></li>)}</ol>

const FAQ = [
  ['When is my booking confirmed?', 'After we contact you and agree the car, the dates and the price. Sending a request does not reserve the car by itself, and nothing is charged on this site.'],
  ['How is the price worked out?', 'Each car has a daily rate in rupees. The estimate counts a day as 24 hours, and a part day as a full one. Cars marked “Price on call” are quoted for your trip.'],
  ['What does the price include?', 'Ask us about a driver, fuel, tolls and the deposit. We tell you what is included before you agree to anything.'],
  ['Will I get the car in the photo?', 'The photos show the model. The colour, trim and year of the car you receive can be different.'],
  ['Can you bring the car to me?', 'Enter your address or the airport as the pick-up place. We will tell you if we can meet you there.'],
] as const
export const Faq = () => (
  <div className="faq">{FAQ.map(([q, a]) => <details key={q} name="faq"><summary>{q}<Chevron /></summary><p>{a}</p></details>)}</div>
)
