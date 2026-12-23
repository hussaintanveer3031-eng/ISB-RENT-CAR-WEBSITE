import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PLACES, Scene } from '../components/Places'
import { Faq, Reveal, Steps } from '../components/ui'
import { SERVICES, useCars, useTitle } from '../lib'

const PICKS = ['toyota-gli-2022', 'mercedes-s500', 'honda-civic', 'toyota-fortuner', 'toyota-grand-cabin-224', 'suzuki-alto']

export default function Services() {
  useTitle('Services', 'Airport transfers, weddings, corporate travel, northern tours, city to city and daily car rental from Islamabad.')
  const cars = useCars()
  const { hash } = useLocation()
  useEffect(() => { if (hash && cars) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'center' }) }, [hash, cars])
  return (
    <>
      <div className="page wrap">
        <h1>Services</h1>
        <p className="lead">Tell us where you are going and how many of you there are. We will suggest the car.</p>
        <div className="services">
          {SERVICES.map(([t, d], i) => {
            const place = PLACES.find((p) => p.service === t)
            const car = cars?.find((c) => c.slug === PICKS[i])
            return (
              <Reveal key={t} className="service-row">
                <article className={`service ${place ? 'scene' : ''}`} id={t}>
                  <div><h2>{t}</h2><p>{d}</p><Link className="btn" to={`/book?service=${encodeURIComponent(t)}`} viewTransition>Book for this</Link></div>
                  {place ? <Scene place={place} sizes="(max-width: 96rem) 94vw, 90rem" /> : car?.photo_front && <Link to={`/fleet/${car.slug}`} aria-label={car.name} viewTransition><img src={car.photo_front} alt={car.name} loading="lazy" width="1800" height="1080" /></Link>}
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
      <section className="light"><div className="block wrap"><Reveal><h2>How booking works</h2></Reveal><Steps /></div></section>
      <section className="block wrap split"><Reveal><h2>Before you book</h2></Reveal><Faq /></section>
    </>
  )
}
