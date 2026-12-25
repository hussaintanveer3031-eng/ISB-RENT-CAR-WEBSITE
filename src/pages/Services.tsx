import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Credit from '../components/Credit'
import { CarTiles, ServicePicture, useSuggested } from '../components/Service'
import { Arrow, Faq, Reveal, Steps } from '../components/ui'
import { type Service, SERVICES, useBusiness, useTitle } from '../lib'

export default function Services() {
  useTitle('Car rental services in Islamabad', 'Cars in Islamabad for wedding events, corporate meetings, farewells, airport transfers, northern tours, trips to other cities and daily rental.')
  const { chat } = useBusiness()
  const { hash } = useLocation()
  const [on, setOn] = useState(SERVICES[0]!.slug)
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [hash])
  // The bar shows which service is in the middle of the screen.
  useEffect(() => {
    const io = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) setOn(e.target.id) }, { rootMargin: '-45% 0px -50% 0px' })
    document.querySelectorAll('.service').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  // On a phone the bar is wider than the screen, so keep the current one in sight.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.jump [aria-current]'), bar = el?.parentElement
    if (el && bar) bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
  }, [on])
  return (
    <>
      <div className="page wrap">
        <h1>Services</h1>
        <p className="lead">Tell us where you are going and how many of you there are. We will suggest the car.</p>
        <nav className="jump" aria-label="On this page"><div>{SERVICES.map((s) => <a key={s.slug} href={`#${s.slug}`} aria-current={s.slug === on || undefined}>{s.name}</a>)}</div></nav>
        <div className="services">{SERVICES.map((s) => <Reveal key={s.slug} className="service-row"><Row service={s} /></Reveal>)}</div>
      </div>
      <section className="light"><div className="block wrap"><Reveal><h2>How booking works</h2></Reveal><Steps /></div></section>
      <section className="block wrap split">
        <Reveal><h2>Before you book</h2><p className="lead">Not sure which car you need? Send us the plan and we will pick one with you.</p>
          <a className="btn gap-s" href={chat('Hello ISB Rent A Car, please help me choose a car.')} target="_blank" rel="noreferrer">Ask on WhatsApp</a></Reveal>
        <Faq />
      </section>
    </>
  )
}

function Row({ service: s }: { service: Service }) {
  const cars = useSuggested(s)
  return (
    <article className={`service ${s.scene ? 'scene' : ''}`} id={s.slug}>
      <div className="service-top">
        <div className="service-copy">
          <h2><Link to={`/services/${s.slug}`} viewTransition>{s.name}</Link></h2>
          <p>{s.short}</p>
          <ul className="ticks">{s.good.map((g) => <li key={g}>{g}</li>)}</ul>
          <div className="row">
            <Link className="btn red" to={`/book?service=${encodeURIComponent(s.name)}`} aria-label={`Book a car: ${s.name}`} viewTransition>Book a car</Link>
            <Link className="btn" to={`/services/${s.slug}`} aria-label={`More about ${s.name}`} viewTransition>More <Arrow /></Link>
          </div>
        </div>
        <ServicePicture service={s} sizes="(max-width: 96rem) 94vw, 90rem" />
        {s.scene && <Credit scene={s.scene} />}
      </div>
      <CarTiles cars={cars} />
    </article>
  )
}
