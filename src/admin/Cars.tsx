import { useCallback, useEffect, useState } from 'react'
import { type Car, CAR_COLUMNS, CATEGORIES, cover, localPhotos, pkr, supabase, useSite } from '../lib'
import CarEditor from './CarEditor'

/** What the client still has to photograph, such as "No side or rear photo". */
function missing(c: Car) {
  const none = ([['photo_front', 'front'], ['photo_side', 'side'], ['photo_rear', 'rear']] as const).filter(([k]) => !c[k]).map(([, l]) => l)
  return none.length ? `No ${none.join(' or ')} photo` : ''
}

export default function Cars({ say }: { say: (note: string) => void }) {
  const { reload } = useSite()
  const [cars, setCars] = useState<Car[] | null>(null)
  const [edit, setEdit] = useState<Car | 'new' | null>(null)
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('cars').select(CAR_COLUMNS).order('sort').order('id')
    if (error) say('Could not load the cars. Refresh the page to try again.')
    else setCars((data as Car[]).map(localPhotos))
  }, [say])
  useEffect(() => { void load() }, [load])

  async function quick(c: Car, patch: Partial<Car>, note: string) {
    const { data, error } = await supabase.from('cars').update(patch).eq('id', c.id).select('id')
    if (error || !data.length) { say('Not saved. Check your connection and try again.'); return void load() }
    say(note)
    setCars((old) => old && old.map((x) => (x.id === c.id ? { ...x, ...patch } : x)))
    void reload()
  }
  function price(c: Car, input: HTMLInputElement) {
    const v = input.value.replace(/[,\s]/g, ''), n = v ? Number(v) : null
    if (n === c.price_day) return
    if (n !== null && !(Number.isInteger(n) && n > 0 && n <= 10_000_000)) { input.value = String(c.price_day ?? ''); return say('Enter a price in rupees, such as 15000.') }
    void quick(c, { price_day: n }, `${c.name} is now ${n ? `${pkr(n)} a day` : 'priced on call'}.`)
  }

  if (!cars) return <p className="muted">Loading cars</p>
  if (edit) return <CarEditor car={edit === 'new' ? undefined : edit} cars={cars} onDone={(note) => { setEdit(null); say(note); if (note) { void load(); void reload() } }} />
  const list = cars.filter((c) => (!type || c.category === type) && `${c.name} ${c.make}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="head"><h1>Cars</h1><button type="button" className="btn red" onClick={() => { say(''); setEdit('new') }}>Add a car</button></div>
      <div className="desk-find">
        <label className="field"><span>Search</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="field"><span>Type</span><select value={type} onChange={(e) => setType(e.target.value)}><option value="">All {cars.length} cars</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      <ul className="desk-list">
        {list.map((c) => (
          <li key={c.id} className={c.active ? '' : 'off'}>
            <img src={cover(c)} alt="" loading="lazy" width="640" height="384" />
            <div><h2 className="h3">{c.name}</h2><p className="muted">{[c.category, !c.active && 'Hidden', c.featured && 'Featured'].filter(Boolean).join(', ')}</p>{missing(c) && <p className="muted">{missing(c)}</p>}</div>
            <label className="field"><span>Rs per day</span><input key={c.price_day} inputMode="numeric" defaultValue={c.price_day ?? ''} placeholder="On call" aria-label={`${c.name}, rupees per day`} onBlur={(e) => price(c, e.target)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
            <label className="check"><input type="checkbox" checked={c.active} aria-label={`Show ${c.name} on the site`} onChange={(e) => void quick(c, { active: e.target.checked }, `${c.name} is ${e.target.checked ? 'back on the site' : 'hidden from the site'}.`)} /> On site</label>
            <button type="button" className="btn small" aria-label={`Edit ${c.name}`} onClick={() => { say(''); setEdit(c) }}>Edit</button>
          </li>
        ))}
      </ul>
      {!list.length && <p>No cars match.</p>}
    </>
  )
}
