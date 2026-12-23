import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Field } from '../components/EnquiryForm'
import { type Photo, type Review, REVIEW_COLUMNS } from '../components/Proof'
import { Stars } from '../components/ui'
import { supabase, thumb } from '../lib'
import { LOW_RES, prepare, removePhoto, upload } from './photos'

const EMPTY = { name: '', body: '', link: '' }

/** Real reviews, and photos of the office and team. The home page shows each part only once it has something in it. */
export default function Trust({ say }: { say: (note: string) => void }) {
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [d, setD] = useState(EMPTY)
  const [rating, setRating] = useState('')
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({})
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState('')
  const [sure, setSure] = useState('')
  const load = useCallback(async () => {
    const [r, p] = await Promise.all([
      supabase.from('reviews').select(REVIEW_COLUMNS).order('created_at', { ascending: false }),
      supabase.from('gallery').select('id,image,caption').order('sort').order('id'),
    ])
    if (r.error || p.error) return say('Could not load this page. Refresh to try again.')
    setReviews(r.data as Review[]); setPhotos(p.data as Photo[])
  }, [say])
  useEffect(() => { void load() }, [load])
  const set = (k: keyof typeof EMPTY) => (v: string) => setD((old) => ({ ...old, [k]: v }))

  async function add(e: FormEvent) {
    e.preventDefault()
    const row = { name: d.name.trim(), body: d.body.trim(), link: d.link.trim() }, bad: Partial<typeof EMPTY> = {}
    if (row.name.length < 2) bad.name = 'Enter the name of the customer.'
    if (row.body.length < 10) bad.body = 'Paste the words of the review.'
    if (row.link && !/^https:\/\/[^\s/]+\.\S+$/.test(row.link)) bad.link = 'Paste the full link, starting with https.'
    setErrors(bad)
    if (Object.keys(bad).length) return
    setBusy('review')
    const { error } = await supabase.from('reviews').insert({ ...row, link: row.link || null, rating: rating ? Number(rating) : null })
    setBusy('')
    if (error) return say('Not saved. Check your connection and try again.')
    setD(EMPTY); setRating(''); say(`The review from ${row.name} is live on the home page.`)
    void load()
  }
  async function addPhoto(file: File | undefined) {
    if (!file) return
    setBusy('photo')
    try {
      const ready = await prepare(file)
      const { error } = await supabase.from('gallery').insert({ image: await upload('_office', 'photo', ready), caption: caption.trim() })
      if (error) throw error
      setCaption(''); say(ready.width < LOW_RES ? `The photo is live, but it is only ${ready.width} pixels wide and can look soft.` : 'The photo is live on the home page and in the gallery.')
      void load()
    } catch { say('That photo was not added. Use a JPG, PNG or WebP photo and try again.') }
    setBusy('')
  }
  async function remove(table: 'reviews' | 'gallery', id: number, image?: string) {
    const { data, error } = await supabase.from(table).delete().eq('id', id).select('id')
    setSure('')
    if (error || !data.length) return say('Not deleted. Check your connection and try again.')
    if (image) await removePhoto(image)
    say(image ? 'The photo is deleted.' : 'The review is deleted.')
    void load()
  }
  const drop = (key: string, label: string, go: () => void) => sure === key
    ? <div className="row"><button type="button" className="btn small" onClick={go}>Yes, delete</button><button type="button" className="btn small" onClick={() => setSure('')}>Keep</button></div>
    : <button type="button" className="btn small" aria-label={label} onClick={() => setSure(key)}>Delete</button>

  if (!reviews) return <p className="muted">Loading</p>
  return (
    <div className="editor">
      <div className="head"><h1>Reviews and photos</h1></div>
      <form className="panel form" onSubmit={add} noValidate>
        <h2 className="wide">Add a review</h2>
        <p className="wide muted">Use only words that a real customer wrote, such as a Google review. Add its link so visitors can check it. The home page has no reviews section until you add one.</p>
        <Field name="name" label="Customer name" value={d.name} onValue={set('name')} error={errors.name} maxLength={60} autoComplete="off" />
        <label className="field"><span>Stars</span><select value={rating} onChange={(e) => setRating(e.target.value)}><option value="">Not shown</option>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="field wide"><span>Review</span><textarea name="body" rows={4} maxLength={600} value={d.body} onChange={(e) => set('body')(e.target.value)} aria-invalid={!!errors.body} aria-describedby={errors.body && 'body-error'} />{errors.body && <em id="body-error">{errors.body}</em>}</label>
        <div className="wide"><Field name="link" label="Link to the review (optional)" value={d.link} onValue={set('link')} error={errors.link} inputMode="url" maxLength={300} /></div>
        <button className="btn red" disabled={!!busy}>{busy === 'review' ? 'Saving' : 'Add review'}</button>
      </form>
      {reviews.length > 0 && <ul className="desk-list people">{reviews.map((r) => <li key={r.id}><div><h2 className="h3">{r.name}</h2>{r.rating && <Stars n={r.rating} />}<p className="muted">{r.body}</p></div>{drop(`r${r.id}`, `Delete the review from ${r.name}`, () => void remove('reviews', r.id))}</li>)}</ul>}
      <section className="panel form">
        <h2 className="wide">Office and team photos</h2>
        <p className="wide muted">Your office, your team or your cars on the road, at least {LOW_RES} pixels wide. They show on the home page and first in the gallery.</p>
        <Field name="caption" label="Caption for the next photo (optional)" value={caption} onValue={setCaption} maxLength={140} autoComplete="off" />
        <div className="uploads-one"><label className="btn red">{busy === 'photo' ? 'Uploading' : 'Choose photo'}<input className="sr" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Office or team photo" disabled={!!busy} onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = '' }} /></label></div>
      </section>
      {photos.length > 0 && <ul className="desk-list shots-list">{photos.map((p) => <li key={p.id}><img src={thumb(p.image)} alt="" loading="lazy" /><p>{p.caption || 'No caption'}</p>{drop(`p${p.id}`, `Delete the photo ${p.caption}`, () => void remove('gallery', p.id, p.image))}</li>)}</ul>}
    </div>
  )
}
