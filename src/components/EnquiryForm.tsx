import { useId, useRef, useState, type FormEvent } from 'react'
import { checkPerson, EMPTY_PERSON, type Person, SERVICES, useRequest } from '../lib'
import Sent from './Sent'
import { Brand } from './Social'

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
  const { state, send, pretend } = useRequest()
  const [trap, setTrap] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const set = (k: keyof Person) => (value: string) => setV((old) => ({ ...old, [k]: value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const bad = checkPerson(v)
    setTried(true)
    const first = Object.keys(bad)[0]
    if (first) { (form.current?.elements.namedItem(first) as HTMLElement | null)?.focus(); return }
    if (trap) return pretend()
    await send(v)
  }

  if (state.at === 'sent') return <div className="light message" role="status"><Sent saved={state.ref} url={state.url} phone={v.phone} /></div>
  return (
    <form ref={form} className="light message form" onSubmit={submit} noValidate>
      <div className="wide"><h2>Send a message</h2><p className="muted">It opens in WhatsApp, ready to send. We reply to the number you give.</p></div>
      <fieldset className="wide asks"><legend>What do you need?</legend>
        {[...SERVICES.map((s) => s.name), 'Something else'].map((s) => <label key={s}><input type="radio" name="service" value={s} checked={v.service === s} onChange={() => set('service')(s)} />{s}</label>)}
      </fieldset>
      <Field name="name" label="Name" value={v.name} onValue={set('name')} error={errors.name} autoComplete="name" maxLength={80} />
      <Field name="phone" label="Phone or WhatsApp" value={v.phone} onValue={set('phone')} error={errors.phone} type="tel" autoComplete="tel" maxLength={20} />
      <div className="wide"><Field name="email" label="Email (optional)" value={v.email} onValue={set('email')} error={errors.email} type="email" autoComplete="email" maxLength={120} /></div>
      <label className="field wide"><span>Message</span><textarea name="message" rows={4} maxLength={2000} value={v.message} onChange={(e) => set('message')(e.target.value)} /></label>
      <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
      <div className="wide row"><button className="btn red" disabled={state.at === 'sending'}><Brand name="whatsapp" />{state.at === 'sending' ? 'Opening WhatsApp' : 'Send on WhatsApp'}</button><span className="muted">No account or payment needed.</span></div>
    </form>
  )
}
