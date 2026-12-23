import { useState, type FormEvent } from 'react'
import { BUSINESS, checkEnquiry, enquiryText, type EnquiryInput, SERVICES, supabase, useCars, whatsapp } from '../lib'

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date())

export default function EnquiryForm({ car = '', service = '' }: { car?: string; service?: string }) {
  const cars = useCars() ?? []
  const [v, setV] = useState<EnquiryInput>({ name: '', phone: '', email: '', car, service, pickup_date: '', return_date: '', pickup_location: '', message: '' })
  const [errors, setErrors] = useState<ReturnType<typeof checkEnquiry>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const [trap, setTrap] = useState('')
  const set = (k: keyof EnquiryInput) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value })
  const min = today()

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const bad = checkEnquiry(v, min)
    setErrors(bad)
    const first = Object.keys(bad)[0]
    if (first) { (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus(); return }
    if (trap) { setState('sent'); return }
    setState('sending')
    const { error } = await supabase.from('enquiries').insert({
      name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim() || null,
      car_id: cars.find((c) => c.name === v.car)?.id ?? null, service: v.service || null,
      pickup_date: v.pickup_date || null, return_date: v.return_date || null,
      pickup_location: v.pickup_location.trim() || null, message: v.message.trim() || null,
    })
    setState(error ? 'failed' : 'sent')
  }

  if (state === 'sent')
    return (
      <div className="panel" role="status">
        <h3>Request sent</h3>
        <p>We will contact you on {v.phone} to confirm the car and the price. A booking is final only once we confirm it.</p>
        <a className="btn red" href={whatsapp(enquiryText(v))} target="_blank" rel="noreferrer">Send it on WhatsApp too</a>
      </div>
    )

  const field = (k: keyof EnquiryInput, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}</span>
      <input name={k} value={v[k]} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-err` : undefined} {...props} />
      {errors[k] && <em id={`${k}-err`}>{errors[k]}</em>}
    </label>
  )
  return (
    <form className="panel form" onSubmit={submit} noValidate>
      {field('name', 'Name', { autoComplete: 'name', maxLength: 80 })}
      {field('phone', 'Phone or WhatsApp', { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
      {field('email', 'Email (optional)', { type: 'email', autoComplete: 'email', maxLength: 120 })}
      <label className="field"><span>Car</span>
        <select name="car" value={v.car} onChange={set('car')}>
          <option value="">Help me choose</option>
          {cars.map((c) => <option key={c.slug}>{c.name}</option>)}
        </select>
      </label>
      {field('pickup_date', 'Pick-up date', { type: 'date', min })}
      {field('return_date', 'Return date', { type: 'date', min: v.pickup_date || min })}
      {field('pickup_location', 'Pick-up place', { maxLength: 160 })}
      <label className="field"><span>Service</span>
        <select name="service" value={v.service} onChange={set('service')}>
          <option value="">Not sure yet</option>
          {SERVICES.map(([s]) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label className="field wide"><span>Anything else? (optional)</span><textarea name="message" rows={4} maxLength={2000} value={v.message} onChange={set('message')} /></label>
      <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      <div className="wide row">
        <button className="btn red" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send request'}</button>
        <a className="btn" href={whatsapp(enquiryText(v))} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
      </div>
      {state === 'failed' && <p className="wide error" role="alert">The request did not go through. Try again, or message us on WhatsApp at {BUSINESS.phoneLabel}.</p>}
    </form>
  )
}
