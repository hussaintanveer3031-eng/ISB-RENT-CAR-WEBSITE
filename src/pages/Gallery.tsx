import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Credit from '../components/Credit'
import Spin from '../components/Spin'
import Studio from '../components/Studio'
import { Arrow, photosOf } from '../components/ui'
import { cover, supabase, thumb, useCars, useTitle } from '../lib'
import type { Shape } from '../three/car'

const CarStage = lazy(() => import('../three/CarStage'))
const PAINTS = [['White', '#e9eaec'], ['Silver', '#8f959c'], ['Black', '#101215'], ['Red', '#b3121d'], ['Blue', '#12315f']] as const
const SHAPES: [Shape, string][] = [['suv', 'SUV'], ['sedan', 'Sedan'], ['hatch', 'Hatchback'], ['pickup', 'Pickup'], ['van', 'Van'], ['bus', 'Coaster']]
interface Shot { src: string; title: string; slug?: string }

export default function Gallery() {
  useTitle('Car photos', 'Photos of every car in our Islamabad fleet, 360 degree views and 3D models.')
  const cars = useCars()
  const [extra, setExtra] = useState<Shot[]>([])
  const [open, setOpen] = useState<number | null>(null)
  const [turn, setTurn] = useState(0)
  const [shape, setShape] = useState<Shape>('suv')
  const [paint, setPaint] = useState<string>(PAINTS[3][1])
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    void supabase.from('gallery').select('image,caption').order('sort').then(({ data }) => setExtra((data ?? []).map((g) => ({ src: g.image as string, title: g.caption as string }))))
  }, [])
  const shots: Shot[] = [...extra, ...(cars ?? []).flatMap((c) => (photosOf(c).length ? photosOf(c) : [{ src: cover(c), label: 'Front' }]).map((p) => ({ src: p.src, title: p.label === 'Front' ? c.name : `${c.name}, ${p.label.toLowerCase()}`, slug: c.slug })))]
  const turning = (cars ?? []).filter((c) => c.spin)
  const real = turning[turn] ?? turning[0]
  const step = (d: number) => setOpen((i) => (i === null ? i : (i + d + shots.length) % shots.length))
  useEffect(() => { if (open !== null) box.current?.showModal() }, [open !== null])
  const shot = open === null ? undefined : shots[open]
  return (
    <div className="page wrap">
      <h1>Gallery</h1>
      {real?.spin && (
        <section className="turntable" aria-label="360 degree photos">
          <Studio word={real.name.replace(`${real.make} `, '').split(' ')[0]!}><Spin key={real.slug} frames={real.spin} name={real.name} /></Studio>
          <div className="chips" role="group" aria-label="Car">{turning.map((c, i) => <button key={c.slug} type="button" aria-pressed={c === real} onClick={() => setTurn(i)}>{c.name}</button>)}</div>
        </section>
      )}
      <h2 className="gap">Every car</h2>
      <div className="shots">
        {shots.map((s, i) => <button key={s.src + i} type="button" onClick={() => setOpen(i)}><img src={thumb(s.src)} alt="" loading="lazy" /><span>{s.title}</span></button>)}
      </div>
      <section className="studio" aria-label="3D studio">
        <h2>3D studio</h2>
        <p className="muted">Models of each body type. Drag to turn, and try a colour.</p>
        <div className="stage tall"><Suspense><CarStage shape={shape} color={paint} drag label="3D car, drag to turn" /></Suspense></div>
        <div className="studio-bar">
          <div className="chips" role="group" aria-label="Car type">{SHAPES.map(([s, l]) => <button key={s} type="button" aria-pressed={s === shape} onClick={() => setShape(s)}>{l}</button>)}</div>
          <div className="paints" role="group" aria-label="Colour">{PAINTS.map(([n, c]) => <button key={n} type="button" aria-label={n} aria-pressed={c === paint} style={{ background: c }} onClick={() => setPaint(c)} />)}</div>
        </div>
      </section>
      <dialog ref={box} className="lightbox" aria-label="Photo" onClose={() => setOpen(null)} onClick={(e) => e.target === box.current && box.current?.close()}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
        {shot && <>
          <img src={shot.src} alt={shot.title} />
          <div className="light-bar">
            <button type="button" className="round" aria-label="Previous photo" onClick={() => step(-1)}><Arrow flip /></button>
            <div className="light-name">{shot.slug ? <Link to={`/fleet/${shot.slug}`}>{shot.title}</Link> : shot.title}<Credit car={cars?.find((c) => c.slug === shot.slug)} /></div>
            <button type="button" className="round" aria-label="Next photo" onClick={() => step(1)}><Arrow /></button>
            <button type="button" className="btn small" onClick={() => box.current?.close()}>Close</button>
          </div>
        </>}
      </dialog>
    </div>
  )
}
