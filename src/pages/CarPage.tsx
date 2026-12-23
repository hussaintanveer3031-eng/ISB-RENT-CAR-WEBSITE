import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Estimate from '../components/Estimate'
import Spin from '../components/Spin'
import Studio, { Stand } from '../components/Studio'
import { When } from '../components/TripFields'
import { CarCard, Carousel, Reveal, VIEWS } from '../components/ui'
import { askAbout, isCutout, nowInPakistan, pkr, priceLabel, render, thumb, useBooked, useBusiness, useCars, useTitle, useTrip } from '../lib'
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
  const { chat } = useBusiness()
  const { trip } = useTrip()
  const booked = useBooked(trip)
  const car = cars?.find((c) => c.slug === slug)
  const [view, setView] = useState<View | 'spin'>('front')
  const [day, setDay] = useState(false)
  useTitle(car?.name ?? 'Car', car && `Rent the ${car.name} in Islamabad. ${car.price_day ? `${pkr(car.price_day)} a day.` : 'Price on call.'} Photos, seats and booking.`)
  useEffect(() => setView('front'), [slug])
  if (!cars) return <div className="page" />
  if (!car) return <div className="page wrap"><h1>This car is not in the fleet</h1><p><Link className="btn" to="/fleet">See all cars</Link></p></div>

  const photo = { front: car.photo_front, side: car.photo_side, rear: car.photo_rear, three: null, spin: null }[view]
  const more = cars.filter((c) => c.category === car.category && c.slug !== car.slug)
  const prices = [['Week', car.price_week], ['Month', car.price_month]] as const
  const today = nowInPakistan().slice(0, 10)
  const isBooked = booked.has(car.id)
  const book = () => void go(`/book?car=${car.slug}`, { viewTransition: true })
  return (
    <>
      <section className={`car-hero ${day ? 'day' : ''}`} aria-label={`${car.name}, photos`}>
        <Studio word={car.make}>
          {view === 'spin' && car.spin ? <Spin key={car.slug} frames={car.spin} name={car.name} />
            : photo ? <div className="swap" key={photo}>{isCutout(photo) ? <div className="frame on"><Stand src={photo} alt={`${car.name}, ${view}`} name={view === 'front' ? 'car' : undefined} /></div> : <img className="upload" src={photo} alt={`${car.name}, ${view}`} />}</div>
            : <Suspense><CarStage shape={car.shape} view={view === 'spin' ? 'three' : view} drag label={`3D model of a ${car.category.toLowerCase()}, ${view === 'three' ? 'drag to turn' : view}`} /></Suspense>}
        </Studio>
        <div className="car-title wrap">
          <p className="crumb"><Link to="/fleet" viewTransition>Fleet</Link> / <Link to={`/fleet?type=${car.category}`} viewTransition>{car.category}</Link></p>
          <h1>{car.name}</h1>
          <p className="big-price">{priceLabel(car)}{car.price_day && <span> / day</span>}</p>
        </div>
        <div className="views wrap">
          <div className="thumbs" role="group" aria-label="View">
            {VIEWS.map(([k, l, v]) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}><img src={car[k] ? thumb(car[k]) : render(car, v)} alt="" width="640" height="384" /><span>{l}</span></button>)}
            {car.spin && <button type="button" className="word" aria-pressed={view === 'spin'} onClick={() => setView('spin')}><b>360°</b><span>Turn it</span></button>}
            <button type="button" className="word" aria-pressed={view === 'three'} onClick={() => setView('three')}><b>3D</b><span>Model</span></button>
          </div>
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
              {car.fuel && <div><dt>Fuel</dt><dd>{car.fuel}</dd></div>}
              {prices.map(([l, n]) => n && <div key={l}><dt>{l}</dt><dd>{pkr(n)}</dd></div>)}
            </dl>
          </section>
          {car.features && car.features.length > 0 && <section><h2>Features</h2><ul className="ticks">{car.features.map((x) => <li key={x}>{x}</li>)}</ul></section>}
          <section><h2>Good for</h2><p className="lead">{SUITS[car.category]}</p></section>
          <section><h2>Rental conditions</h2><ul className="ticks">{CONDITIONS.map((x) => <li key={x}>{x}</li>)}</ul></section>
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
