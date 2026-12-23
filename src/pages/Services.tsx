import { Link } from 'react-router-dom'
import { Reveal } from '../components/ui'
import { cover, SERVICES, useCars, useTitle } from '../lib'

const PICKS = ['toyota-gli-2022', 'mercedes-s500', 'honda-civic', 'toyota-fortuner', 'toyota-grand-cabin-224', 'suzuki-alto']

export default function Services() {
  useTitle('Services')
  const cars = useCars()
  return (
    <div className="page wrap">
      <h1>Services</h1>
      <p className="lead">Tell us where you are going and how many of you there are. We will suggest the car.</p>
      <div className="services">
        {SERVICES.map(([t, d], i) => {
          const car = cars?.find((c) => c.slug === PICKS[i])
          return (
            <Reveal key={t} className="service">
              <div><h2>{t}</h2><p>{d}</p><Link className="btn" to={`/contact?service=${encodeURIComponent(t)}`}>Request this</Link></div>
              {car && <Link to={`/fleet/${car.slug}`} aria-label={car.name}><img src={cover(car)} alt={car.name} loading="lazy" /></Link>}
            </Reveal>
          )
        })}
      </div>
      <section className="block">
        <h2>How booking works</h2>
        <ol className="steps">
          <li><b>Send a request</b><span>Choose a car, or tell us your plans, on the form or on WhatsApp.</span></li>
          <li><b>Agree the details</b><span>We confirm the car, the price and what is included.</span></li>
          <li><b>Collect the car</b><span>Meet us at the office, or at the pick-up place we agreed.</span></li>
        </ol>
      </section>
    </div>
  )
}
