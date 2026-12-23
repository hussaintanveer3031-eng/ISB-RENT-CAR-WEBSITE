import { useCallback, useEffect, useState } from 'react'
import { daysLabel, pkr, supabase, waNumber, whatsapp, whenLabel } from '../lib'

interface Enquiry {
  id: number; name: string; phone: string; email: string | null; service: string | null; pickup_date: string | null; return_date: string | null
  ref: string | null; pickup_time: string | null; return_time: string | null; destination: string | null; passengers: number | null; days: number | null; estimate_pkr: number | null
  pickup_location: string | null; message: string | null; status: string; created_at: string; cars: { name: string } | null
}
const COLUMNS = 'id,ref,name,phone,email,service,pickup_date,pickup_time,return_date,return_time,pickup_location,destination,passengers,days,estimate_pkr,message,status,created_at,cars(name)'
const when = (d: string | null, t: string | null) => (d ? whenLabel(d, (t ?? '10:00').slice(0, 5)) : '')
const STATUS = ['new', 'contacted', 'booked', 'closed']

export default function Bookings({ say }: { say: (note: string) => void }) {
  const [list, setList] = useState<Enquiry[] | null>(null)
  const [only, setOnly] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('enquiries').select(COLUMNS).order('created_at', { ascending: false }).limit(200)
    if (error) say('Could not load the bookings. Refresh the page to try again.')
    else setList(data as unknown as Enquiry[])
  }, [say])
  useEffect(() => { void load() }, [load])
  async function status(id: number, value: string) {
    const { data, error } = await supabase.from('enquiries').update({ status: value }).eq('id', id).select('id')
    if (error || !data.length) return say('Not saved. Check your connection and try again.')
    say('Saved.'); setList((old) => old && old.map((e) => (e.id === id ? { ...e, status: value } : e)))
  }
  if (!list) return <p className="muted">Loading bookings</p>
  const shown = list.filter((e) => !only || e.status === only)
  return (
    <>
      <div className="head"><h1>Bookings</h1><button type="button" className="btn small" onClick={() => void load()}>Refresh</button></div>
      <p className="muted">Each of these also opened WhatsApp for the customer. It reaches your phone once they press send there. Set one to “booked” to mark the car as taken on those dates.</p>
      <div className="chips gap-s" role="group" aria-label="Status">{['', ...STATUS].map((s) => <button key={s} type="button" aria-pressed={only === s} onClick={() => setOnly(s)}>{s ? s[0]!.toUpperCase() + s.slice(1) : 'All'} ({s ? list.filter((e) => e.status === s).length : list.length})</button>)}</div>
      {!shown.length && <p>{list.length ? 'None with this status.' : 'No bookings yet.'}</p>}
      {shown.map((e) => (
        <article className="panel entry" key={e.id}>
          <div>
            <h2 className="h3">{e.name}{e.ref && <small className="muted"> {e.ref}</small>}</h2>
            <p>{[e.cars?.name, e.service, e.passengers && `${e.passengers} passengers`, e.pickup_location, e.destination && `to ${e.destination}`].filter(Boolean).join(' / ')}</p>
            <p>{[[when(e.pickup_date, e.pickup_time), when(e.return_date, e.return_time)].filter(Boolean).join(' to '), e.days && daysLabel(e.days), e.estimate_pkr && `estimate ${pkr(e.estimate_pkr)}`].filter(Boolean).join(' / ')}</p>
            {e.message && <p>{e.message}</p>}
            <p className="muted">{new Date(e.created_at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}</p>
            <div className="row">
              <a className="btn small" href={whatsapp(waNumber(e.phone), `Hello ${e.name}, this is ISB Rent A Car about your request${e.ref ? ` ${e.ref}` : ''}.`)} target="_blank" rel="noreferrer">WhatsApp {e.phone}</a>
              <a className="btn small" href={`tel:${e.phone}`}>Call</a>
              {e.email && <a className="btn small" href={`mailto:${e.email}`}>Email</a>}
            </div>
          </div>
          <label className="field"><span>Status</span><select value={e.status} onChange={(ev) => void status(e.id, ev.target.value)}>{STATUS.map((s) => <option key={s} value={s}>{s[0]!.toUpperCase() + s.slice(1)}</option>)}</select></label>
        </article>
      ))}
    </>
  )
}
