import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Arrow, CarCard, Carousel, Reveal } from '../components/ui'
import { ScrollSpin } from '../components/Spin'
import { BUSINESS, CATEGORIES, cover, pkr, SERVICES, useCars, useTitle } from '../lib'
import type { Shape } from '../three/car'

const CarStage = lazy(() => import('../three/CarStage'))
const FloatingFleet = lazy(() => import('../three/FloatingFleet'))
const TYPES: [Shape, string][] = [['sedan', 'Sedan'], ['suv', 'SUV'], ['hatch', 'Hatchback'], ['pickup', 'Pickup'], ['van', 'Van'], ['bus', 'Coaster']]
const SIDES = [
  ['Front', 'Walk around it before you book.'],
  ['Side', 'See the length, the doors and the glass.'],
  ['Rear', 'Check the boot, then choose your car.'],
] as const

export default function Home() {
  useTitle('')
  const cars = useCars()
  const hero = useRef<HTMLElement>(null)
  const turn = useRef<HTMLElement>(null)
  const [shape, setShape] = useState<Shape>('suv')
  const [side, setSide] = useState(0)

  const progress = useCallback(() => {
    const b = turn.current?.getBoundingClientRect()
    return b ? Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight))) : 0
  }, [])
  const angle = useCallback(() => progress() * Math.PI, [progress])
  useEffect(() => {
    const on = () => setSide(Math.min(2, Math.round(progress() * 2)))
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [progress])

  const featured = cars?.filter((c) => c.featured) ?? []
  const real = cars?.find((c) => c.shape === shape && c.spin)
  const lowest = cars && Math.min(...cars.flatMap((c) => c.price_day ?? []))
  return (
    <>
      <section className="hero" ref={hero}>
        <div className="pin">
          {cars && <Suspense><FloatingFleet cars={cars} track={hero} /></Suspense>}
          <div className="hero-copy">
            <h1>Every road out of Islamabad starts here</h1>
            <p>{cars ? `${cars.length} cars` : 'Cars'}, from a city hatchback to a 4x4 or a coaster{lowest && Number.isFinite(lowest) ? `. From ${pkr(lowest)} a day.` : '.'}</p>
            <div className="row center">
              <Link className="btn red" to="/fleet">Choose a car <Arrow /></Link>
              <Link className="btn" to="/contact">Request a booking</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="turn" ref={turn} aria-label="Walk around our car types">
        <div className="pin">
          {real?.spin
            ? <ScrollSpin key={real.slug} frames={real.spin} progress={progress} name={real.name} />
            : cars && <Suspense><CarStage shape={shape} angle={angle} label={`3D model of a ${shape}, turning as you scroll`} /></Suspense>}
          <div className="turn-copy wrap" aria-live="off">
            {SIDES.map(([t, d], i) => <div key={t} className={i === side ? 'on' : ''}><h2>{t}</h2><p>{d}</p></div>)}
          </div>
          <div className="chips turn-types" role="group" aria-label="Car type">
            {TYPES.map(([s, l]) => <button key={s} type="button" aria-pressed={s === shape} onClick={() => setShape(s)}>{l}</button>)}
          </div>
        </div>
      </section>

      <section className="block wrap">
        <Reveal className="head"><h2>Featured cars</h2><Link className="link" to="/fleet">All cars <Arrow /></Link></Reveal>
        <Carousel label="Featured cars">{featured.map((c) => <CarCard key={c.slug} car={c} />)}</Carousel>
      </section>

      <section className="block wrap">
        <Reveal className="head"><h2>Pick by type</h2></Reveal>
        <div className="types">
          {CATEGORIES.map((cat) => {
            const list = cars?.filter((c) => c.category === cat) ?? []
            const pick = list.find((c) => c.featured) ?? list[0]
            return pick && (
              <Link key={cat} to={`/fleet?type=${cat}`} className="type">
                <span><b>{cat}</b><small>{list.length} {list.length === 1 ? 'car' : 'cars'}</small></span>
                <img src={cover(pick)} alt="" loading="lazy" />
              </Link>
            )
          })}
        </div>
      </section>

      <section className="block wrap split">
        <Reveal><h2>What people book us for</h2><Link className="link" to="/services">All services <Arrow /></Link></Reveal>
        <Reveal><ul className="lines">{SERVICES.slice(0, 4).map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul></Reveal>
      </section>

      <section className="block wrap">
        <Reveal className="cta">
          <h2>Tell us the dates. We will tell you the car.</h2>
          <div className="row center"><Link className="btn red" to="/contact">Request a booking</Link><a className="btn" href={`tel:+${BUSINESS.whatsapp}`}>Call {BUSINESS.phoneLabel}</a></div>
        </Reveal>
      </section>
    </>
  )
}
