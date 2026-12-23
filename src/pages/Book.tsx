import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Estimate from '../components/Estimate'
import { Field } from '../components/EnquiryForm'
import { TripFields } from '../components/TripFields'
import { specsOf } from '../components/ui'
import {
  BUSINESS, CATEGORIES, checkPerson, checkTrip, cover, daysLabel, EMPTY_PERSON, enquiryText, fits, nowInPakistan, type Person, pkr, priceLabel, quote, sendRequest,
  SERVICES, tripDays, useBooked, useCars, useTitle, useTrip, whatsapp, whenLabel,
} from '../lib'

const STEPS = ['Your trip', 'Your car', 'Your details'] as const

export default function Book() {
  useTitle('Book a car', 'Send a booking request: pick-up place, dates, times, passengers and car, with a price estimate in rupees.')
  const cars = useCars()
  const { trip } = useTrip()
  const booked = useBooked(trip)
  const [p, setP] = useSearchParams()
  const [person, setPerson] = useState<Person>({ ...EMPTY_PERSON, service: p.get('service') ?? '' })
  const [tried, setTried] = useState(0)
  const [trap, setTrap] = useState('')
  const [type, setType] = useState('')
  const [state, setState] = useState<{ at: 'idle' | 'sending' } | { at: 'failed'; error: string } | { at: 'sent'; ref: string }>({ at: 'idle' })
  const form = useRef<HTMLFormElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  const car = cars?.find((c) => c.slug === p.get('car'))
  const people = Number(trip.people) || 0
  const tripReady = Object.keys(checkTrip(trip, nowInPakistan())).length === 0
  // Once someone has tried to continue, messages clear as they fix each field.
  const step = tripReady ? Math.min(3, Math.max(1, Number(p.get('step')) || 1)) : 1
  const tripErrors = tried ? checkTrip(trip, nowInPakistan()) : {}
  const errors = tried === 3 ? checkPerson(person) : {}
  const list = useMemo(() => (cars ?? []).filter((c) => (!type || c.category === type) && (fits(c, people) || c === car)), [cars, type, people, car])

  // Move focus to the new step, so keyboard and screen reader users land in the right place.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    title.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [step, state.at === 'sent'])

  const to = (n: number, patch: Record<string, string> = {}, replace = false) => setP((old) => {
    const q = new URLSearchParams(old)
    for (const [k, v] of Object.entries({ ...patch, step: String(n) })) if (v) q.set(k, v); else q.delete(k)
    return q
  }, { replace, preventScrollReset: true })
  const focusBad = (bad: object) => { const k = Object.keys(bad)[0]; if (k) (form.current?.elements.namedItem(k) as HTMLElement | null)?.focus(); return Boolean(k) }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const badTrip = checkTrip(trip, nowInPakistan())
    setTried(step)
    if (Object.keys(badTrip).length) { if (step === 1) focusBad(badTrip); else to(1); return }
    if (step === 1) return to(car ? 3 : 2)
    if (step === 2) return to(3)
    const bad = checkPerson(person)
    if (focusBad(bad)) return
    if (trap) return setState({ at: 'sent', ref: '' })
    setState({ at: 'sending' })
    const r = await sendRequest(person, trip, car)
    setState('ref' in r ? { at: 'sent', ref: r.ref } : { at: 'failed', error: r.error })
  }
  const set = (k: keyof Person) => (v: string) => setPerson((old) => ({ ...old, [k]: v }))

  const summary = (
    <aside className="panel summary" aria-label="Your booking">
      {car ? <div className="summary-car"><img src={cover(car)} alt={car.name} width="640" height="384" /><h2>{car.name}</h2><p className="muted">{specsOf(car)}, {priceLabel(car)}{car.price_day && ' a day'}</p></div> : <h2>Your booking</h2>}
      <dl>
        {trip.place && <div><dt>Pick-up place</dt><dd>{trip.place}</dd></div>}
        {trip.destination && <div><dt>Destination</dt><dd>{trip.destination}</dd></div>}
        {trip.from && <div><dt>Pick-up</dt><dd>{whenLabel(trip.from, trip.fromTime)}</dd></div>}
        {trip.to && <div><dt>Return</dt><dd>{whenLabel(trip.to, trip.toTime)}</dd></div>}
        {people > 0 && <div><dt>Passengers</dt><dd>{people}</dd></div>}
      </dl>
      <Estimate car={car} />
      {car && booked.has(car.id) && <p className="notice" role="status">This car is already booked on these dates. Choose another car, or send the request and we will suggest one.</p>}
      {car && !fits(car, people) && <p className="notice">This car has {car.seats ?? 'fewer'} seats, which is not enough for {people} people.</p>}
    </aside>
  )

  if (state.at === 'sent')
    return (
      <div className="page wrap">
        <div className="book">
          <div className="stack loose" role="status">
            <h1 ref={title} tabIndex={-1}>Request sent</h1>
            {state.ref && <p className="ref">Your reference is <b>{state.ref}</b></p>}
            <p className="lead">We will contact you on {person.phone} to confirm the car and the price. The booking is final only once we confirm it.</p>
            <div className="row">
              <a className="btn red" href={whatsapp(enquiryText(person, trip, car, state.ref))} target="_blank" rel="noreferrer">Send it on WhatsApp too</a>
              <Link className="btn" to="/fleet" viewTransition>Back to the fleet</Link>
            </div>
          </div>
          {summary}
        </div>
      </div>
    )

  return (
    <div className="page wrap">
      <h1>Book a car</h1>
      <ol className="progress">
        {STEPS.map((s, i) => <li key={s} className={i + 1 <= step ? 'on' : ''}><button type="button" aria-current={i + 1 === step ? 'step' : undefined} disabled={i + 1 > step && !tripReady} onClick={() => to(i + 1)}>{s}</button></li>)}
      </ol>
      <div className="book">
        <form ref={form} className="book-main" onSubmit={submit} noValidate>
          <h2 ref={title} tabIndex={-1} key={step}>{['Where and when?', 'Which car?', 'Who is booking?'][step - 1]}</h2>
          {step === 1 && <div className="form"><TripFields full errors={tripErrors} /></div>}
          {step === 2 && <>
            <div className="chips" role="group" aria-label="Car type">
              <button type="button" aria-pressed={!type} onClick={() => setType('')}>All</button>
              {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={type === c} onClick={() => setType(c)}>{c}</button>)}
            </div>
            <p className="muted">{people > 0 && `Showing cars that seat ${people} or more. `}Totals are for {daysLabel(tripDays(trip))}.</p>
            <div className="picks">
              <label className="pick"><input type="radio" name="car" checked={!car} onChange={() => to(2, { car: '' }, true)} /><span className="pick-any">Help me choose</span><b>Not sure yet</b><small>We will suggest a car</small></label>
              {list.map((c) => {
                const q = quote(c, tripDays(trip))
                return (
                  <label key={c.slug} className="pick"><input type="radio" name="car" checked={c === car} onChange={() => to(2, { car: c.slug }, true)} />
                    <img src={cover(c)} alt="" loading="lazy" width="640" height="384" /><b>{c.name}</b><small>{specsOf(c)}</small>
                    <span className="pick-price">{q ? pkr(q.total) : 'Price on call'}</span>{booked.has(c.id) && <small className="badge">Booked on your dates</small>}</label>
                )
              })}
            </div>
          </>}
          {step === 3 && <div className="form">
            <Field name="name" label="Name" value={person.name} onValue={set('name')} error={errors.name} autoComplete="name" maxLength={80} />
            <Field name="phone" label="Phone or WhatsApp" value={person.phone} onValue={set('phone')} error={errors.phone} type="tel" autoComplete="tel" maxLength={20} />
            <Field name="email" label="Email (optional)" value={person.email} onValue={set('email')} error={errors.email} type="email" autoComplete="email" maxLength={120} />
            <label className="field"><span>What is it for? (optional)</span>
              <select name="service" value={person.service} onChange={(e) => set('service')(e.target.value)}><option value="">Not sure yet</option>{SERVICES.map(([s]) => <option key={s}>{s}</option>)}</select>
            </label>
            <label className="field wide"><span>Anything else? (optional)</span><textarea name="message" rows={4} maxLength={2000} value={person.message} onChange={(e) => set('message')(e.target.value)} /></label>
            <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
          </div>}
          <div className="row book-go">
            <button className="btn red" disabled={state.at === 'sending'}>{step < 3 ? 'Continue' : state.at === 'sending' ? 'Sending' : 'Send request'}</button>
            {step > 1 && <button type="button" className="btn" onClick={() => to(step - 1)}>Back</button>}
          </div>
          {state.at === 'failed' && <p className="error" role="alert">{state.error}</p>}
          <p className="muted">Nothing is charged on this site. Prefer to talk? Call <a href={`tel:+${BUSINESS.whatsapp}`}>{BUSINESS.phoneLabel}</a>.</p>
        </form>
        {summary}
      </div>
    </div>
  )
}
