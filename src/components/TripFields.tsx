import { useId, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { nowInPakistan, PLACES, timeLabel, type Trip, type TripErrors, useTrip } from '../lib'

const TIMES = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

/** A date and a time that read as one field. */
export function When({ label, date, time, min, error, onChange }: { label: string; date: 'from' | 'to'; time: 'fromTime' | 'toTime'; min: string; error?: string; onChange?: () => void }) {
  const { trip, setTrip } = useTrip()
  const id = useId()
  const set = (patch: Partial<Trip>) => { setTrip(patch); onChange?.() }
  return (
    <fieldset className="field when">
      <legend>{label}</legend>
      <div>
        <input name={date} type="date" aria-label={`${label} date`} min={min} value={trip[date]} aria-invalid={!!error} aria-describedby={error ? id : undefined}
          onClick={(e) => { try { e.currentTarget.showPicker() } catch { /* the field still works by typing */ } }}
          onChange={(e) => set({ [date]: e.target.value, ...(date === 'from' && trip.to && e.target.value > trip.to ? { to: '' } : {}) })} />
        <select aria-label={`${label} time`} value={trip[time]} onChange={(e) => set({ [time]: e.target.value })}>{TIMES.map((t) => <option key={t} value={t}>{timeLabel(t)}</option>)}</select>
      </div>
      {error && <em id={id}>{error}</em>}
    </fieldset>
  )
}

export function TripFields({ errors = {}, full = false }: { errors?: TripErrors; full?: boolean }) {
  const { trip, setTrip } = useTrip()
  const list = useId(), err = useId()
  const today = nowInPakistan().slice(0, 10)
  const text = (k: 'place' | 'destination' | 'people', label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className={`field f-${k}`}><span>{label}</span>
      <input name={k} value={trip[k]} onChange={(e) => setTrip({ [k]: e.target.value })} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? err + k : undefined} {...props} />
      {errors[k] && <em id={err + k}>{errors[k]}</em>}
    </label>
  )
  return (
    <>
      {text('place', 'Pick-up place', { list, maxLength: 160, placeholder: 'Office, airport or address', autoComplete: 'off' })}
      <datalist id={list}>{PLACES.map((p) => <option key={p} value={p} />)}</datalist>
      {full && text('destination', 'Destination (optional)', { maxLength: 160, placeholder: 'Where are you going?', autoComplete: 'off' })}
      <When label="Pick-up" date="from" time="fromTime" min={today} error={errors.from} />
      <When label="Return" date="to" time="toTime" min={trip.from || today} error={errors.to} />
      {text('people', 'Passengers', { type: 'number', min: 1, max: 60, inputMode: 'numeric', placeholder: full ? 'How many people?' : 'Any' })}
    </>
  )
}

/** The search bar on the home page. What you enter follows you to the fleet, the car and the booking. */
export function TripSearch() {
  const go = useNavigate()
  const submit = (e: FormEvent) => { e.preventDefault(); void go('/fleet', { viewTransition: true }) }
  return (
    <form className="trip-bar" onSubmit={submit} aria-label="Find a car for your trip" noValidate>
      <TripFields />
      <button className="btn red">See cars</button>
    </form>
  )
}
