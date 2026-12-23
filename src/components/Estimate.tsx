import { type Car, daysLabel, pkr, quote, tripDays, useTrip } from '../lib'

/** The price for the chosen dates, line by line, from the car's real rates. */
export default function Estimate({ car }: { car?: Car }) {
  const { trip } = useTrip()
  const days = tripDays(trip)
  const q = car && quote(car, days)
  if (!car) return <p className="muted">{days ? `${daysLabel(days)}. ` : ''}Choose a car to see the price.</p>
  if (car.price_day === null) return <p className="muted">{days ? `${daysLabel(days)}. ` : ''}This car is priced on call. We will quote for your trip.</p>
  if (!q) return <p className="muted">Add both dates to see the total.</p>
  return (
    <dl className="estimate" aria-live="polite">
      {q.lines.map((l) => <div key={l.label}><dt>{l.label}</dt><dd>{pkr(l.amount)}</dd></div>)}
      <div className="total"><dt>Estimate for {daysLabel(q.days)}</dt><dd>{pkr(q.total)}</dd></div>
    </dl>
  )
}
