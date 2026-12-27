import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { type Car, cover, isCutout, pkr, priceLabel, reducedMotion, samePaint, stanceOf } from '../lib'
import Ground from './Ground'
import Spin from './Spin'
import Studio, { Stand } from './Studio'
import { Arrow, specsOf, VIEWS } from './ui'

/** Pinned while you scroll: the lights come up, then the car turns from front to side to rear. */
export default function Showroom({ cars }: { cars: Car[] }) {
  // Only cars with a real photo from every side, starting with one that has a full turntable set.
  const list = useMemo(() => cars.filter((c) => VIEWS.every(([k]) => isCutout(c[k])) && samePaint(c)).sort((a, b) => Number(!!b.spin) - Number(!!a.spin) || Number(b.featured) - Number(a.featured) || a.sort - b.sort), [cars])
  const [slug, setSlug] = useState('')
  const car = list.find((c) => c.slug === slug) ?? list[0]
  const box = useRef<HTMLElement>(null)
  const [turn, setTurn] = useState(0)
  const [near, setNear] = useState(false)
  const still = useMemo(reducedMotion, [])

  // The full-size photos wait until the section is about one screen away.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '200% 0px' })
    if (box.current) io.observe(box.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (still) return
    let raf = 0
    const on = () => {
      raf ||= requestAnimationFrame(() => {
        raf = 0
        const el = box.current
        if (!el) return
        const b = el.getBoundingClientRect(), p = -b.top / Math.max(1, b.height - window.innerHeight)
        // Lights come up as the section rises into view and are full by the time it fills the screen.
        const lit = Math.min(1, Math.max(0, (p + 0.32) / 0.32))
        el.style.setProperty('--lit', String(lit))
        el.classList.toggle('dim', lit < 1)
        setTurn(Math.min(1, Math.max(0, (p - 0.08) / 0.8)))
      })
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [still])

  if (!car) return null
  const frames = VIEWS.map(([k]) => car[k]!)
  const at = Math.round(turn * (frames.length - 1))
  const side = Math.round(turn * 2)
  const go = (i: number) => {
    if (still) return setTurn(i / 2)
    const el = box.current!, room = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: el.offsetTop + room * (0.08 + 0.4 * i + (i === 2 ? 0.02 : 0)), behavior: 'smooth' })
  }
  return (
    <section className={`showroom ${still ? 'still' : ''}`} ref={box} aria-label="Showroom">
      <div className="pin">
        <Studio word={car.make}>
          <div className="swap" key={car.slug} role="img" aria-label={`${car.name}, ${VIEWS[side]![1].toLowerCase()}`}>
            {near && (car.spin ? <Spin frames={car.spin} name={car.name} to={turn} />
              : <>
                <Ground stance={stanceOf(frames[at]!)} />
                {frames.map((src, i) => <div key={src} className={`frame ${i === at ? 'on' : ''}`}><Stand src={src} alt="" ground={false} /></div>)}
              </>)}
          </div>
        </Studio>
        <div className="showroom-copy wrap">
          <div key={car.slug} className="rise">
            <h2>{car.name}</h2>
            <p className="muted">{specsOf(car)}</p>
            <p className="big-price">{priceLabel(car)}{car.price_day && <span> / day</span>}</p>
            <div className="row">
              <Link className="btn red" to={`/book?car=${car.slug}`} viewTransition>Book this car</Link>
              <Link className="btn" to={`/fleet/${car.slug}`} viewTransition>View car <Arrow /></Link>
            </div>
          </div>
          <div className="sides" role="group" aria-label="View">
            {VIEWS.map(([, l], i) => <button key={l} type="button" aria-pressed={i === side} onClick={() => go(i)}>{l}</button>)}
          </div>
        </div>
        <div className="strip" role="group" aria-label="Choose a car">
          {list.map((c) => (
            <button key={c.slug} type="button" aria-pressed={c === car} onClick={() => setSlug(c.slug)}>
              <img src={cover(c)} alt="" loading="lazy" width="640" height="384" /><span>{c.name}</span><small>{c.price_day ? pkr(c.price_day) : 'On call'}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
