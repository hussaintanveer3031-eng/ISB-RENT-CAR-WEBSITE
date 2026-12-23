import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import EnquiryForm from '../components/EnquiryForm'
import Spin from '../components/Spin'
import { CarCard, Carousel } from '../components/ui'
import { askAbout, pkr, priceLabel, useCars, useTitle } from '../lib'
import type { View } from '../three/CarStage'

const CarStage = lazy(() => import('../three/CarStage'))
const TABS = [['front', 'Front'], ['side', 'Side'], ['rear', 'Rear'], ['three', '3D']] as const

export default function CarPage() {
  const { slug } = useParams()
  const cars = useCars()
  const car = cars?.find((c) => c.slug === slug)
  const [view, setView] = useState<View | 'spin'>('front')
  useTitle(car?.name ?? 'Car')
  const hasSpin = Boolean(car?.spin)
  useEffect(() => setView(hasSpin ? 'spin' : 'front'), [slug, hasSpin])
  if (!cars) return <div className="page" />
  if (!car) return <div className="page wrap"><h1>This car is not in the fleet</h1><p><Link className="btn" to="/fleet">See all cars</Link></p></div>

  const photo = { front: car.photo_front, side: car.photo_side, rear: car.photo_rear, three: null, spin: null }[view]
  const more = cars.filter((c) => c.category === car.category && c.slug !== car.slug)
  const prices = [['Day', car.price_day], ['Week', car.price_week], ['Month', car.price_month]] as const
  return (
    <div className="page wrap">
      <p className="crumb"><Link to="/fleet">Fleet</Link> / {car.category}</p>
      <div className="car">
        <div>
          <div className="stage">
            {view === 'spin' && car.spin ? <Spin key={car.slug} frames={car.spin} name={car.name} /> : photo ? <img key={photo} src={photo} alt={`${car.name}, ${view}`} /> : <Suspense><CarStage shape={car.shape} view={view === 'spin' ? 'three' : view} drag label={`3D model of a ${car.category.toLowerCase()}, ${view === 'three' ? 'drag to turn' : view}`} /></Suspense>}
          </div>
          <div className="chips" role="group" aria-label="View">
            {car.spin && <button type="button" aria-pressed={view === 'spin'} onClick={() => setView('spin')}>360°</button>}
            {TABS.map(([v, l]) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{l}</button>)}
          </div>
          {!photo && view !== 'spin' && <p className="muted">This 3D model shows the body type. The car you rent has its own trim and colour. Drag to turn it.</p>}
        </div>
        <aside>
          <h1>{car.name}</h1>
          <p className="big-price">{priceLabel(car)}{car.price_day && <span> / day</span>}</p>
          <dl>
            <div><dt>Type</dt><dd>{car.category}</dd></div>
            {car.seats && <div><dt>Seats</dt><dd>{car.seats}</dd></div>}
            {(car.price_week || car.price_month) && prices.map(([l, n]) => n && <div key={l}><dt>{l}</dt><dd>{pkr(n)}</dd></div>)}
          </dl>
          <div className="stack">
            <a className="btn red" href={askAbout(car)} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
            <a className="btn" href="#book">Request a booking</a>
          </div>
        </aside>
      </div>
      <section className="block split" id="book">
        <div><h2>Book the {car.name}</h2><p className="muted">Send your dates. We will confirm the car, the price and what is included.</p></div>
        <EnquiryForm key={car.slug} car={car.name} />
      </section>
      {more.length > 0 && <section className="block"><h2>More in {car.category}</h2><Carousel label={`More in ${car.category}`}>{more.map((c) => <CarCard key={c.slug} car={c} />)}</Carousel></section>}
    </div>
  )
}
