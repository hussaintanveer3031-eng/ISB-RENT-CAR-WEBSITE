import type { CSSProperties, FocusEvent } from 'react'
import { Link } from 'react-router-dom'
import { asset } from '../lib'
import { Arrow } from './ui'

interface Place { key: string; service: string; title: string; text: string; alt: string; focus?: string }
export const PLACES: Place[] = [
  { key: 'city', service: 'Daily rental', title: 'Around Islamabad', text: 'A hatchback for errands, or something grander for the evening.', alt: 'Faisal Mosque and the Margalla Hills, Islamabad' },
  { key: 'airport', service: 'Airport transfers', title: 'Airport transfers', text: 'Picked up or dropped off, planned around your flight.', alt: 'Islamabad International Airport at night', focus: '50% 100%' },
  { key: 'north', service: 'Northern tours', title: 'Up to the north', text: 'SUVs, vans and coasters for the mountain roads.', alt: 'A highway through the mountains of northern Pakistan' },
]
const at = (key: string, w: number) => asset(`places/${key}-${w}.webp`)

export function Scene({ place, sizes }: { place: Place; sizes: string }) {
  return <img src={at(place.key, 1200)} srcSet={`${at(place.key, 1200)} 1200w, ${at(place.key, 2400)} 2400w`} sizes={sizes} alt={place.alt} loading="lazy" style={{ objectPosition: place.focus } as CSSProperties} />
}

/** A scene that another has slid over is still "on screen" to the browser, so scroll back to it for keyboard users. */
function show(e: FocusEvent<HTMLElement>) {
  const el = e.currentTarget, box = el.parentElement!
  if (!e.target.matches(':focus-visible')) return
  const top = box.getBoundingClientRect().top + window.scrollY + [...box.children].indexOf(el) * el.offsetHeight
  if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' })
}

/** Full-screen scenes that slide over each other. Each one starts a booking for that kind of trip. */
export default function Places() {
  return (
    <section className="places" aria-label="Where people take our cars">
      {PLACES.map((p) => (
        <article key={p.key} className="place" onFocus={show}>
          <Scene place={p} sizes="(max-aspect-ratio: 3/2) 150svh, 100vw" />
          <div className="wrap"><h2>{p.title}</h2><p>{p.text}</p><Link className="btn" to={`/book?service=${encodeURIComponent(p.service)}`} viewTransition>Book this trip <Arrow /></Link></div>
        </article>
      ))}
    </section>
  )
}
