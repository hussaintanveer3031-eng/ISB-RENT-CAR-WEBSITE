import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Field } from '../components/EnquiryForm'
import { asset, type Car, CATEGORIES, supabase, thumb } from '../lib'
import type { Shape } from '../three/car'
import { checkDraft, type Draft, priceWarning, SHAPE_OF, SHAPES, slugFor, toDraft, toRow } from './car'
import { LOW_RES, prepare, type Ready, removeAll, upload } from './photos'

const SLOTS = [['photo_front', 'Front'], ['photo_side', 'Side'], ['photo_rear', 'Rear'], ['photo_cutout', 'Floating on the home page']] as const
type Slot = (typeof SLOTS)[number][0]

export default function CarEditor({ car, cars, onDone }: { car?: Car; cars: Car[]; onDone: (note: string) => void }) {
  const [d, setD] = useState<Draft>(() => toDraft(car, Math.max(0, ...cars.map((c) => c.sort))))
  const [tried, setTried] = useState(false)
  const [photos, setPhotos] = useState<Partial<Record<Slot, Ready | null>>>({})
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [sure, setSure] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const errors = tried ? checkDraft(d) : {}
  const warning = priceWarning(d)
  const set = <K extends keyof Draft>(k: K) => (v: Draft[K]) => setD((old) => ({ ...old, [k]: v }))
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [])

  async function choose(slot: Slot, file: File | undefined) {
    if (!file) return
    setError(''); setBusy('Reading the photo')
    try {
      const ready = await prepare(file)
      if (slot === 'photo_cutout' && !ready.cut) setError('The floating photo needs a see-through background, as a PNG or WebP. Without one, this car does not float on the home page.')
      // A cut-out front photo is right for the home page too.
      else setPhotos((old) => ({ ...old, [slot]: ready, ...(slot === 'photo_front' && ready.cut && !old.photo_cutout ? { photo_cutout: ready } : {}) }))
    } catch { setError('That file could not be read. Use a JPG, PNG or WebP photo.') }
    setBusy('')
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    setTried(true); setError('')
    const bad = Object.keys(checkDraft(d))[0]
    if (bad) { (form.current?.elements.namedItem(bad) as HTMLElement | null)?.focus(); return }
    setBusy('Saving')
    const slug = car?.slug ?? slugFor(d.name, cars.map((c) => c.slug))
    try {
      const row: Record<string, unknown> = toRow(d)
      const sent = new Map<Ready, string>()
      for (const [slot] of SLOTS) {
        const p = photos[slot]
        if (p === undefined) continue
        if (p && !sent.has(p)) { setBusy(`Uploading photo ${sent.size + 1}`); sent.set(p, await upload(slug, slot.slice(6), p)) }
        row[slot] = p && sent.get(p)
      }
      setBusy('Saving')
      // An update that the security rules block comes back as a success with no rows, so ask for the row.
      const { data, error } = car ? await supabase.from('cars').update(row).eq('id', car.id).select('id') : await supabase.from('cars').insert({ ...row, slug }).select('id')
      if (error || data.length !== 1) throw new Error('save')
      onDone(car ? `${d.name.trim()} is saved and live on the site.` : `${d.name.trim()} is added${d.active ? ' and live on the site' : ', hidden from the site'}.`)
    } catch (x) {
      setBusy('')
      setError((x as Error).message === 'upload' ? 'A photo did not upload, so nothing was changed. Check your connection and save again.' : 'Not saved. Check your connection and save again.')
    }
  }
  async function remove() {
    if (!car) return
    setBusy('Deleting')
    const { data, error } = await supabase.from('cars').delete().eq('id', car.id).select('id')
    if (error || !data.length) { setBusy(''); return setError('Not deleted. Check your connection and try again.') }
    await removeAll(car.slug)
    onDone(`${car.name} is deleted.`)
  }

  const text = (k: 'name' | 'make' | 'seats' | 'price_day' | 'price_week' | 'price_month' | 'units' | 'sort' | 'features', label: string, extra: object = {}) =>
    <Field name={k} label={label} value={d[k]} onValue={set(k)} error={errors[k]} autoComplete="off" {...extra} />
  return (
    <form ref={form} className="editor" onSubmit={save} noValidate>
      <div className="head"><h1>{car ? car.name : 'Add a car'}</h1><button type="button" className="btn small" onClick={() => onDone('')}>Back to cars</button></div>
      <section className="panel form">
        <h2 className="wide">Car</h2>
        {text('name', 'Name', { maxLength: 80, placeholder: 'Toyota Corolla Altis' })}
        {text('make', 'Maker', { maxLength: 40, list: 'makes', placeholder: 'Toyota' })}
        <datalist id="makes">{[...new Set(cars.map((c) => c.make))].map((m) => <option key={m} value={m} />)}</datalist>
        <label className="field"><span>Type</span><select value={d.category} onChange={(e) => setD((old) => ({ ...old, category: e.target.value, shape: SHAPE_OF[e.target.value] ?? old.shape }))}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        {text('seats', 'Seats', { inputMode: 'numeric', placeholder: 'Ask us' })}
      </section>
      <section className="panel form thirds">
        <h2 className="wide">Price in rupees</h2>
        {text('price_day', 'Per day', { inputMode: 'numeric', placeholder: 'Price on call' })}
        {text('price_week', 'Per week (optional)', { inputMode: 'numeric' })}
        {text('price_month', 'Per month (optional)', { inputMode: 'numeric' })}
        <p className="wide muted">Leave the daily price empty to show “Price on call”. Trips of 7 or 30 days use the weekly and monthly prices by themselves.</p>
        {warning && <p className="wide notice" role="status">{warning}</p>}
      </section>
      <section className="panel">
        <h2>Photos</h2>
        <p className="muted">Use sharp photos at least {LOW_RES} pixels wide. A see-through background (PNG or WebP) puts the car on the studio floor. Any other photo fills the frame. A view without a photo is not shown to visitors.</p>
        <div className="uploads">
          {SLOTS.map(([slot, label]) => {
            const p = photos[slot], src = p ? p.preview : p === null ? null : car?.[slot] && thumb(car[slot])
            return (
              <div key={slot}>
                <b>{label}</b>
                {src ? <img src={src} alt={`${label} photo`} /> : <i>No photo</i>}
                {p && p.width < LOW_RES && <small className="error">Only {p.width} pixels wide, so it can look soft.</small>}
                <div className="row">
                  <label className="btn small">{src ? 'Replace' : 'Choose photo'}<input className="sr" type="file" accept="image/jpeg,image/png,image/webp" aria-label={`${label} photo`} onChange={(e) => { void choose(slot, e.target.files?.[0]); e.target.value = '' }} /></label>
                  {src && <button type="button" className="link" onClick={() => setPhotos((old) => ({ ...old, [slot]: null }))}>Remove</button>}
                </div>
              </div>
            )
          })}
        </div>
      </section>
      <section className="panel form thirds">
        <h2 className="wide">Details</h2>
        <label className="field"><span>Transmission</span><select value={d.transmission} onChange={(e) => set('transmission')(e.target.value)}><option value="">Not shown</option><option>Automatic</option><option>Manual</option></select></label>
        <label className="field"><span>Fuel</span><select value={d.fuel} onChange={(e) => set('fuel')(e.target.value)}><option value="">Not shown</option>{['Petrol', 'Diesel', 'Hybrid', 'Electric'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="field"><span>Driver</span><select value={d.driver} onChange={(e) => set('driver')(e.target.value)}><option value="">Not shown</option>{['With driver', 'Self-drive', 'With driver or self-drive'].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="field"><span>3D model</span><select value={d.shape} onChange={(e) => set('shape')(e.target.value as Shape)}>{SHAPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <div className="wide">{text('features', 'Features, separated by commas', { placeholder: 'Air conditioning, Bluetooth, Sunroof' })}</div>
        {text('units', 'How many you have', { inputMode: 'numeric' })}
        {text('sort', 'Place in the list (low numbers first)', { inputMode: 'numeric' })}
      </section>
      <section className="panel">
        <h2>On the site</h2>
        <label className="check"><input type="checkbox" checked={d.active} onChange={(e) => set('active')(e.target.checked)} /> Show this car on the site</label>
        <label className="check"><input type="checkbox" checked={d.featured} onChange={(e) => set('featured')(e.target.checked)} /> Feature it on the home page</label>
        {car && <a className="link" href={asset(`fleet/${car.slug}`)} target="_blank" rel="noreferrer">Open its page</a>}
      </section>
      <div className="save-bar">
        <button className="btn red" disabled={!!busy}>{busy || (car ? 'Save changes' : 'Add this car')}</button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => onDone('')}>Cancel</button>
        {car && (sure
          ? <><span>Delete {car.name} for good?</span><button type="button" className="btn small" disabled={!!busy} onClick={() => void remove()}>Yes, delete</button><button type="button" className="btn small" onClick={() => setSure(false)}>Keep it</button></>
          : <button type="button" className="link" disabled={!!busy} onClick={() => setSure(true)}>Delete car</button>)}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </form>
  )
}
