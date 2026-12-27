import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Proof from '../components/Proof'
import Showroom from '../components/Showroom'
import { TripSearch } from '../components/TripFields'
import TypePanels from '../components/TypePanels'
import { Arrow, CarCard, Carousel, Faq, Reveal, Steps } from '../components/ui'
import site from '../data/site.json'
import { asset, isCutout, pkr, SERVICES, useBusiness, useCars, useTitle } from '../lib'

const FloatingFleet = lazy(() => import('../three/FloatingFleet'))

export default function Home() {
  useTitle('')
  const cars = useCars()
  const { phone, tel } = useBusiness()
  const hero = useRef<HTMLElement>(null)
  const copy = useRef<HTMLDivElement>(null)

  // The headline and search bar step aside as the cars fly past.
  useEffect(() => {
    const on = () => {
      const el = copy.current
      if (!el) return
      const p = Math.min(1, window.scrollY / (window.innerHeight * 0.55))
      el.style.opacity = String(1 - p)
      el.style.transform = `translateY(${-p * 4}rem)`
      el.inert = p > 0.9
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  // A new price must not restart the 3D scene, so it only sees a new list when the cars or their photos change.
  const look = JSON.stringify(cars?.map((c) => [c.slug, c.photo_cutout, c.featured, c.sort]))
  const fleet = useMemo(() => cars, [look])
  const [flying, setFlying] = useState(false)
  const featured = cars?.filter((c) => c.featured) ?? []
  const lowest = cars && Math.min(...cars.flatMap((c) => c.price_day ?? []))
  const makes = [...new Set(cars?.map((c) => c.make))]
  const last = cars?.find((c) => c.slug === 'land-cruiser-v8' && isCutout(c.photo_rear)) ?? cars?.find((c) => isCutout(c.photo_rear))
  return (
    <>
      <section className="hero" ref={hero}>
        <div className="pin">
          {fleet && <Suspense><FloatingFleet cars={fleet} track={hero} onReady={() => setFlying(true)} /></Suspense>}
          {/* The first car, as a plain picture in the same place, until the 3D scene has it. */}
          <img className={`poster ${flying ? 'off' : ''}`} src={asset(`/cars/${site.lead[0]}-front-640.webp`)} alt="" width="640" height="384" />
          <div className="hero-copy" ref={copy}>
            <div className="wrap">
              <h1><span>Every road out of</span> <span>Islamabad starts here</span></h1>
              <p>{cars ? `${cars.length} cars` : 'Cars'} for rent in Islamabad, from a city hatchback to a 4x4 or a coaster{lowest && Number.isFinite(lowest) ? `. From ${pkr(lowest)} a day.` : '.'}</p>
              <TripSearch />
            </div>
          </div>
        </div>
      </section>

      <nav className="makes wrap" aria-label="Car makers">{makes.map((m) => <Link key={m} to={`/fleet?make=${encodeURIComponent(m)}`} viewTransition>{m}</Link>)}</nav>

      {cars && <Showroom cars={cars} />}

      <section className="light">
        <div className="block wrap">
          <Reveal className="head"><h2>Featured cars</h2><Link className="link" to="/fleet" viewTransition>All cars <Arrow /></Link></Reveal>
          <Reveal><Carousel label="Featured cars">{featured.map((c) => <CarCard key={c.slug} car={c} />)}</Carousel></Reveal>
        </div>
      </section>

      <section className="block">
        <Reveal className="wrap head"><h2>Pick by type</h2></Reveal>
        {cars && <TypePanels cars={cars} />}
      </section>

      <section className="block wrap">
        <Reveal><h2>How booking works</h2></Reveal>
        <Steps />
      </section>

      <section className="light">
        <div className="block wrap split">
          <Reveal><h2>What people book us for</h2><Link className="link" to="/services" viewTransition>All services <Arrow /></Link></Reveal>
          <ul className="lines">{SERVICES.map((s, i) => <li key={s.slug}><Reveal delay={i * 40}><Link to={`/services/${s.slug}`} viewTransition><b>{s.name}</b><span>{s.short}</span></Link></Reveal></li>)}</ul>
        </div>
      </section>

      <Proof />

      <section className="block wrap split">
        <Reveal><h2>Before you book</h2><p className="lead">Anything else, message us on WhatsApp.</p></Reveal>
        <Faq />
      </section>

      <section className="last">
        {last && <Reveal className="last-car"><img src={last.photo_rear!} alt="" loading="lazy" width="1800" height="1080" /></Reveal>}
        <Reveal className="wrap">
          <h2>Tell us the dates. We will tell you the car.</h2>
          <div className="row"><Link className="btn red" to="/book" viewTransition>Book a car</Link><a className="btn" href={tel}>Call {phone}</a></div>
        </Reveal>
      </section>
    </>
  )
}
