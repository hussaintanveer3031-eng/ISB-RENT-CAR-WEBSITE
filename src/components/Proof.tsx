import { useEffect, useState } from 'react'
import { supabase, thumb } from '../lib'
import { Reveal, Stars } from './ui'

export interface Review { id: number; name: string; body: string; rating: number | null; link: string | null }
export interface Photo { id: number; image: string; caption: string }
export const REVIEW_COLUMNS = 'id,name,body,rating,link'

/** Real reviews and office photos from the dashboard. Shows nothing at all until there are some. */
export default function Proof() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [photos, setPhotos] = useState<Photo[]>([])
  useEffect(() => {
    void supabase.from('reviews').select(REVIEW_COLUMNS).order('created_at', { ascending: false }).limit(6).then(({ data }) => setReviews((data as Review[] | null) ?? []))
    void supabase.from('gallery').select('id,image,caption').order('sort').order('id').limit(6).then(({ data }) => setPhotos((data as Photo[] | null) ?? []))
  }, [])
  if (!reviews.length && !photos.length) return null
  return (
    <section className="block wrap proof">
      {reviews.length > 0 && <>
        <Reveal><h2>What customers say</h2></Reveal>
        <ul className="quotes">{reviews.map((r) => (
          <li key={r.id}>{r.rating && <Stars n={r.rating} />}<blockquote>{r.body}</blockquote><p>{r.link ? <a className="link" href={r.link} target="_blank" rel="noreferrer">{r.name}</a> : r.name}</p></li>
        ))}</ul>
      </>}
      {photos.length > 0 && <>
        <Reveal><h2>Our office and team</h2></Reveal>
        <ul className="office">{photos.map((p) => <li key={p.id}><img src={thumb(p.image)} srcSet={`${thumb(p.image)} 640w, ${p.image} 2400w`} sizes="(max-width: 48rem) 92vw, 32vw" alt={p.caption} loading="lazy" />{p.caption && <span>{p.caption}</span>}</li>)}</ul>
      </>}
    </section>
  )
}
