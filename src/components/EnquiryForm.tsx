import { useId, useRef, useState, type FormEvent } from 'react'
import { checkPerson, EMPTY_PERSON, enquiryText, type Person, sendRequest, SERVICES, whatsapp } from '../lib'

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name' | 'value'> & { name: string; label: string; value: string; onValue: (v: string) => void; error?: string }
export function Field({ label, onValue, error, ...props }: FieldProps) {
  const id = useId()
  return (
    <label className="field"><span>{label}</span>
      <input {...props} onChange={(e) => onValue(e.target.value)} aria-invalid={!!error} aria-describedby={error ? id : undefined} />
      {error && <em id={id}>{error}</em>}
    </label>
  )
}

/** A short message, for people who are not ready to choose dates and a car. */
export default function EnquiryForm() {
  const [v, setV] = useState<Person>(EMPTY_PERSON)
  const [tried, setTried] = useState(false)
  const errors = tried ? checkPerson(v) : {}
  const [state, setState] = useState<{ at: 'idle' | 'sending' } | { at: 'failed'; error: string } | { at: 'sent'; ref: string }>({ at: 'idle' })
  const [trap, setTrap] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const set = (k: keyof Person) => (value: string) => setV((old) => ({ ...old, [k]: value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const bad = checkPerson(v)
    setTried(true)
    const first = Object.keys(bad)[0]
    if (first) { (form.current?.elements.namedItem(first) as HTMLElement | null)?.focus(); return }
    if (trap) return setState({ at: 'sent', ref: '' })
    setState({ at: 'sending' })
    const r = await sendRequest(v)
    setState('ref' in r ? { at: 'sent', ref: r.ref } : { at: 'failed', error: r.error })
  }

  if (state.at === 'sent')
    return (
      <div className="panel light" role="status">
        <h2>Message sent</h2>
        {state.ref && <p className="ref">Your reference is <b>{state.ref}</b></p>}
        <p>We will contact you on {v.phone}.</p>
        <a className="btn red" href={whatsapp(enquiryText(v, undefined, undefined, state.ref))} target="_blank" rel="noreferrer">Send it on WhatsApp too</a>
      </div>
    )
  return (
    <form ref={form} className="panel light form" onSubmit={submit} noValidate>
      <h2 className="wide">Send a message</h2>
      <Field name="name" label="Name" value={v.name} onValue={set('name')} error={errors.name} autoComplete="name" maxLength={80} />
      <Field name="phone" label="Phone or WhatsApp" value={v.phone} onValue={set('phone')} error={errors.phone} type="tel" autoComplete="tel" maxLength={20} />
      <Field name="email" label="Email (optional)" value={v.email} onValue={set('email')} error={errors.email} type="email" autoComplete="email" maxLength={120} />
      <label className="field"><span>Service (optional)</span>
        <select name="service" value={v.service} onChange={(e) => set('service')(e.target.value)}><option value="">Not sure yet</option>{SERVICES.map(([s]) => <option key={s}>{s}</option>)}</select>
      </label>
      <label className="field wide"><span>Message</span><textarea name="message" rows={5} maxLength={2000} value={v.message} onChange={(e) => set('message')(e.target.value)} /></label>
      <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      <div className="wide row"><button className="btn red" disabled={state.at === 'sending'}>{state.at === 'sending' ? 'Sending' : 'Send message'}</button></div>
      {state.at === 'failed' && <p className="wide error" role="alert">{state.error}</p>}
    </form>
  )
}
