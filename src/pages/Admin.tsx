import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { type Car, CAR_COLUMNS, pkr, supabase, thumb, useTitle } from '../lib'

interface Enquiry {
  id: number; name: string; phone: string; email: string | null; service: string | null; pickup_date: string | null; return_date: string | null
  pickup_location: string | null; message: string | null; status: string; created_at: string; cars: { name: string } | null
}
const STATUS = ['new', 'contacted', 'booked', 'closed']

export default function Admin() {
  useTitle('Admin')
  const [session, setSession] = useState<Session | null | undefined>()
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="page" />
  return <div className="page wrap">{session ? <Desk /> : <Login />}</div>
}

function Login() {
  const [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setError(error ? 'That email and password did not work.' : '')
  }
  return (
    <form className="panel login" onSubmit={submit}>
      <h1>Admin</h1>
      <label className="field"><span>Email</span><input name="email" type="email" autoComplete="username" required /></label>
      <label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="btn red">Sign in</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}

function Desk() {
  const [tab, setTab] = useState<'enquiries' | 'cars'>('enquiries')
  const [cars, setCars] = useState<Car[]>([])
  const [list, setList] = useState<Enquiry[]>([])
  const [note, setNote] = useState('')
  const load = useCallback(async () => {
    const [c, e] = await Promise.all([
      supabase.from('cars').select(CAR_COLUMNS).order('sort'),
      supabase.from('enquiries').select('id,name,phone,email,service,pickup_date,return_date,pickup_location,message,status,created_at,cars(name)').order('created_at', { ascending: false }).limit(200),
    ])
    if (c.error || e.error) return setNote('Could not load. Refresh the page to try again.')
    setCars(c.data as Car[]); setList(e.data as unknown as Enquiry[])
  }, [])
  useEffect(() => { void load() }, [load])

  // An update that security rules block comes back as success with no rows, so ask for the row.
  async function saveCar(id: number, patch: Partial<Car>) {
    const { data, error } = await supabase.from('cars').update(patch).eq('id', id).select('id')
    const ok = !error && data.length === 1
    setNote(ok ? 'Saved.' : 'Not saved. This account may not be an admin yet.')
    if (ok) setCars((old) => old.map((c) => (c.id === id ? { ...c, ...patch } : c)))
    return ok
  }
  async function upload(car: Car, slot: 'photo_front' | 'photo_side' | 'photo_rear', file: File) {
    setNote('Uploading.')
    const path = `${car.slug}/${slot.slice(6)}-${Date.now()}.${file.name.split('.').pop()?.toLowerCase() ?? 'jpg'}`
    const { error } = await supabase.storage.from('photos').upload(path, file, { cacheControl: '31536000', contentType: file.type })
    if (error) return setNote('Upload failed. Use a JPG, PNG or WebP under 15 MB.')
    await saveCar(car.id, { [slot]: supabase.storage.from('photos').getPublicUrl(path).data.publicUrl })
  }
  async function status(id: number, value: string) {
    const { data, error } = await supabase.from('enquiries').update({ status: value }).eq('id', id).select('id')
    if (error || !data.length) return setNote('Not saved.')
    setNote('Saved.'); setList((old) => old.map((e) => (e.id === id ? { ...e, status: value } : e)))
  }
  const price = (c: Car, k: 'price_day' | 'price_week' | 'price_month', label: string) => (
    <label className="field"><span>{label}</span>
      <input type="number" min={1} defaultValue={c[k] ?? ''} placeholder="On call" onBlur={(e) => { const n = e.target.value ? Number(e.target.value) : null; if (n !== c[k]) void saveCar(c.id, { [k]: n }) }} />
    </label>
  )
  return (
    <>
      <div className="head"><h1>Admin</h1><button type="button" className="btn small" onClick={() => void supabase.auth.signOut()}>Sign out</button></div>
      <div className="chips"><button type="button" aria-pressed={tab === 'enquiries'} onClick={() => setTab('enquiries')}>Enquiries</button><button type="button" aria-pressed={tab === 'cars'} onClick={() => setTab('cars')}>Cars and photos</button></div>
      <p className="muted" role="status">{note}</p>
      {tab === 'enquiries' && (list.length === 0 ? <p>No enquiries yet. If this account is new, it also needs to be made an admin.</p> : list.map((e) => (
        <article className="panel entry" key={e.id}>
          <div><h2 className="h3">{e.name}</h2><p><a href={`tel:${e.phone}`}>{e.phone}</a>{e.email && <> / <a href={`mailto:${e.email}`}>{e.email}</a></>}</p>
            <p>{[e.cars?.name, e.service, [e.pickup_date, e.return_date].filter(Boolean).join(' to '), e.pickup_location].filter(Boolean).join(' / ')}</p>{e.message && <p>{e.message}</p>}
            <p className="muted">{new Date(e.created_at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}</p></div>
          <label className="field"><span>Status</span><select value={e.status} onChange={(ev) => void status(e.id, ev.target.value)}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
        </article>
      )))}
      {tab === 'cars' && cars.map((c) => (
        <article className="panel entry" key={c.id}>
          <div><h2 className="h3">{c.name}</h2><p className="muted">{c.category}{c.price_day ? `, ${pkr(c.price_day)} / day` : ', on call'}</p>
            <div className="uploads">{(['photo_front', 'photo_side', 'photo_rear'] as const).map((k) => (
              <label key={k}>{c[k] ? <img src={thumb(c[k])} alt="" loading="lazy" /> : <i>No photo</i>}<span>{k.slice(6)}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(c, k, f) }} /></label>))}</div></div>
          <div className="stack">{price(c, 'price_day', 'Per day (Rs)')}{price(c, 'price_week', 'Per week (Rs)')}{price(c, 'price_month', 'Per month (Rs)')}
            <label className="check"><input type="checkbox" checked={c.active} onChange={(e) => void saveCar(c.id, { active: e.target.checked })} /> Show on site</label>
            <label className="check"><input type="checkbox" checked={c.featured} onChange={(e) => void saveCar(c.id, { featured: e.target.checked })} /> Feature on home</label></div>
        </article>
      ))}
    </>
  )
}
