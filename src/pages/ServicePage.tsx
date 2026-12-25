import { Link, useParams } from 'react-router-dom'
import Credit from '../components/Credit'
import { ServicePicture, useSuggested } from '../components/Service'
import { Arrow, CarCard, Faq, Reveal, Steps } from '../components/ui'
import { type Service, SERVICES, useBooked, useBusiness, useTitle, useTrip } from '../lib'

export default function ServicePage() {
  const { slug } = useParams()
  const s = SERVICES.find((x) => x.slug === slug)
  return s ? <Page key={s.slug} s={s} /> : <div className="page wrap"><h1>Page not found</h1><p><Link className="btn" to="/services">See our services</Link></p></div>
}

function Page({ s }: { s: Service }) {
  useTitle(s.title, s.description)
  const { chat, phone, tel } = useBusiness()
  const { trip } = useTrip()
  const booked = useBooked(trip)
  const cars = useSuggested(s)
  return (
    <>
      <section className={`service-hero ${s.scene ? 'scene' : ''}`}>
        <ServicePicture service={s} sizes="100vw" eager />
        <div className="wrap">
          <p className="crumb"><Link to="/services" viewTransition>Services</Link> / {s.name}</p>
          <h1>{s.title}</h1>
          <p className="lead">{s.short}</p>
          <div className="row">
            <Link className="btn red" to={`/book?service=${encodeURIComponent(s.name)}`} viewTransition>Book a car</Link>
            <a className="btn" href={chat(`Hello ISB Rent A Car, I need a car. Service: ${s.name}.`)} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
          </div>
        </div>
        {s.scene && <Credit scene={s.scene} />}
      </section>
      <section className="block wrap split">
        <Reveal className="stack loose">{s.intro.map((t) => <p key={t} className="lead">{t}</p>)}</Reveal>
        <div className="two">
          <div><h2 className="h3">Good for</h2><ul className="ticks">{s.good.map((t) => <li key={t}>{t}</li>)}</ul></div>
          <div><h2 className="h3">Tell us</h2><ul className="ticks">{s.tell.map((t) => <li key={t}>{t}</li>)}</ul></div>
        </div>
      </section>
      <section className="light"><div className="block wrap">
        <Reveal className="head"><h2>Cars we suggest</h2><Link className="link" to="/fleet" viewTransition>All cars <Arrow /></Link></Reveal>
        <div className="grid four">{cars.map((c) => <CarCard key={c.slug} car={c} booked={booked.has(c.id)} />)}</div>
      </div></section>
      <section className="block wrap"><Reveal><h2>How booking works</h2></Reveal><Steps /></section>
      <section className="block wrap split"><Reveal><h2>Questions</h2><p className="lead">Call us on <a href={tel}>{phone}</a> for anything else.</p></Reveal><Faq list={s.faq} /></section>
      <nav className="wrap others" aria-label="Other services">{SERVICES.filter((x) => x !== s).map((x) => <Link key={x.slug} to={`/services/${x.slug}`} viewTransition>{x.name}</Link>)}</nav>
    </>
  )
}
