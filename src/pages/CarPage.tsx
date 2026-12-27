import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Credit from '../components/Credit'
import Estimate from '../components/Estimate'
import Spin from '../components/Spin'
import Ground from '../components/Ground'
import Studio from '../components/Studio'
import { When } from '../components/TripFields'
import Turn from '../components/Turn'
import { CarCard, Carousel, Reveal, viewsOf } from '../components/ui'
import { askAbout, nowInPakistan, pkr, priceLabel, SITE, thumb, useBooked, useBusiness, useCars, useFacts, useTitle, useSite, useTrip } from '../lib'
import type { View } from '../three/CarStage'

const CarStage = lazy(() => import('../three/CarStage'))
const SUITS: Record<string, string> = {
  Hatchback: 'City driving, tight parking and short trips for up to four or five people.',
  Sedan: 'Daily use, meetings and the motorway, with a separate boot for luggage.',
  SUV: 'Families, rough roads and mountain routes, with a high seat and more room for luggage.',
  Pickup: 'Site visits, equipment and rough roads, with a double cabin for passengers.',
  Van: 'Groups who want to travel together, with luggage.',
  Coaster: 'Large groups: wedding guests, staff transport and tours.',
  Luxury: 'Weddings, visiting guests and business travel.',
}
const CONDITIONS = [
  'A request is not a booking until we confirm it with you.',
  'The daily price is in Pakistani rupees. A day is 24 hours, and a part day counts as a full one.',
  'Ask us about the driver, fuel, tolls, deposit and papers for this car. We agree them with you before the trip.',
  'The colour, trim and year can differ from the photos.',
]

export default function CarPage() {
  const { slug } = useParams()
  const go = useNavigate()
  const cars = useCars()
  const { live } = useSite()
  const { chat } = useBusiness()
  const { trip } = useTrip()
  const booked = useBooked(trip)
  const car = cars?.find((c) => c.slug === slug)
  const [picked, setView] = useState<View | 'spin' | null>(null)
  const [day, setDay] = useState(false)
  useTitle(car ? `${car.name} for rent in Islamabad` : 'Car', car && `Rent a ${car.name} in Islamabad or Rawalpindi. ${car.price_day ? `${pkr(car.price_day)} a day.` : 'Price on call.'} Photos, seats and booking.`)
  useFacts(car ? {
    '@type': 'Product', name: car.name, brand: { '@type': 'Brand', name: car.make }, category: car.category,
    description: `${car.name} for rent in Islamabad`, image: [car.photo_front, car.photo_side, car.photo_rear].flatMap((p) => (p ? [new URL(p, window.location.origin).href] : [])),
    ...(car.price_day && { offers: { '@type': 'Offer', url: `${SITE}/fleet/${car.slug}`, price: car.price_day, priceCurrency: 'PKR', availability: 'https://schema.org/InStock', businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut', priceSpecification: { '@type': 'UnitPriceSpecification', price: car.price_day, priceCurrency: 'PKR', unitCode: 'DAY' }, seller: { '@id': `${SITE}/#business` } } }),
  } : null)
  useEffect(() => { setView(null) }, [slug])
  // A car added on the dashboard since the last visit is only known once the live list is in.
  if (!cars || (!car && !live)) return <div className="page" />
  if (!car) return <div className="page wrap"><h1>This car is not in the fleet</h1><p><Link className="btn" to="/fleet">See all cars</Link></p></div>

  const shots = viewsOf(car).map(([k, , v]) => ({ src: car[k]!, view: v as View }))
  // A car photographed all the way round opens on its turntable.
  const view = picked ?? (car.spin ? 'spin' : (shots[0]?.view ?? 'three'))
  const photo = shots.some((s) => s.view === view)
  const turns = Boolean(car.spin) || shots.length > 1
  const more = cars.filter((c) => c.category === car.category && c.slug !== car.slug)
  const prices = [['Week', car.price_week], ['Month', car.price_month]] as const
  const today = nowInPakistan().slice(0, 10)
  const isBooked = booked.has(car.id)
  const book = () => void go(`/book?car=${car.slug}`, { viewTransition: true })
  return (
    <>
      <section className={`car-hero ${day ? 'day' : ''}`} aria-label={`${car.name}, photos`}>
        <Studio word={car.make}>
          {view === 'spin' && car.spin ? <Spin key={car.slug} frames={car.spin} name={car.name} once />
            : photo ? <Turn key={car.slug} shots={shots} view={view as View} onView={setView} name={car.name} />
            : <Suspense><Ground stance={null} /><CarStage shape={car.shape} view="three" drag stand label={`3D model of a ${car.category.toLowerCase()}, drag to turn`} /></Suspense>}
        </Studio>
        <div className="car-title wrap">
          <p className="crumb"><Link to="/fleet" viewTransition>Fleet</Link> / <Link to={`/fleet?type=${car.category}`} viewTransition>{car.category}</Link></p>
          <h1>{car.name}</h1>
          <p className="big-price">{priceLabel(car)}{car.price_day && <span> / day</span>}</p>
        </div>
        <div className="views wrap">
          {turns && <p className="turn-hint">{view === 'spin' ? 'Drag to walk round the car' : 'Drag for the next view'}</p>}
          {turns && <div className="thumbs" role="group" aria-label="View">
            {viewsOf(car).map(([k, l, v]) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}><img src={thumb(car[k]!)} alt="" width="640" height="384" /><span>{l}</span></button>)}
            {car.spin && <button type="button" className="word" aria-pressed={view === 'spin'} onClick={() => setView('spin')}><b>360°</b><span>Turn it</span></button>}
          </div>}
          <button type="button" className="btn small lights" aria-pressed={day} onClick={() => setDay(!day)}>{day ? 'Dark studio' : 'Light studio'}</button>
        </div>
      </section>

      <div className="wrap block car">
        <div>
          {!photo && view !== 'spin' && <p className="muted">The 3D model shows the body type. The car you rent has its own trim and colour. Drag to turn it.</p>}
          <section><h2>Details</h2>
            <dl>
              <div><dt>Make</dt><dd>{car.make}</dd></div>
              <div><dt>Type</dt><dd>{car.category}</dd></div>
              <div><dt>Seats</dt><dd>{car.seats ?? 'Ask us'}</dd></div>
              {car.transmission && <div><dt>Transmission</dt><dd>{car.transmission}</dd></div>}
              {car.driver && <div><dt>Driver</dt><dd>{car.driver}</dd></div>}
              {car.fuel && <div><dt>Fuel</dt><dd>{car.fuel}</dd></div>}
              {prices.map(([l, n]) => n && <div key={l}><dt>{l}</dt><dd>{pkr(n)}</dd></div>)}
            </dl>
          </section>
          {car.features && car.features.length > 0 && <section><h2>Features</h2><ul className="ticks">{car.features.map((x) => <li key={x}>{x}</li>)}</ul></section>}
          <section><h2>Good for</h2><p className="lead">{SUITS[car.category]}</p></section>
          <section><h2>Rental conditions</h2><ul className="ticks">{CONDITIONS.map((x) => <li key={x}>{x}</li>)}</ul></section>
          <Credit car={car} />
        </div>
        <aside className="panel reserve" id="book">
          <h2>Your dates</h2>
          <When label="Pick-up" date="from" time="fromTime" min={today} />
          <When label="Return" date="to" time="toTime" min={trip.from || today} />
          <Estimate car={car} />
          {isBooked && <p className="notice" role="status">This car is already booked on these dates. Try other dates, or send the request and we will suggest a similar car.</p>}
          <button type="button" className="btn red" onClick={book}>Continue to booking</button>
          <a className="btn" href={chat(askAbout(car))} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
          <p className="muted">Nothing is charged on this site. We confirm the car and the price with you first.</p>
        </aside>
      </div>

      {more.length > 0 && <section className="light"><div className="block wrap"><Reveal className="head"><h2>More in {car.category}</h2></Reveal><Carousel label={`More in ${car.category}`}>{more.map((c) => <CarCard key={c.slug} car={c} booked={booked.has(c.id)} />)}</Carousel></div></section>}
      <div className="buy-bar"><p>{priceLabel(car)}{car.price_day && <span> / day</span>}</p><button type="button" className="btn red" onClick={book}>Book this car</button></div>
    </>
  )
}
