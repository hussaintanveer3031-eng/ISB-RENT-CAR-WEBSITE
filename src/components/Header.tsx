import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { asset, CATEGORIES, cover, useBusiness, useCars } from '../lib'
import Social from './Social'
import { Chevron } from './ui'

const NAV = [['/services', 'Services'], ['/gallery', 'Gallery'], ['/contact', 'Contact']] as const

export default function Header() {
  const cars = useCars()
  const { chat, phone, tel } = useBusiness()
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)
  const [drop, setDrop] = useState(false)
  const [solid, setSolid] = useState(false)
  const top = useRef<HTMLElement>(null)

  useEffect(() => { setOpen(false); setDrop(false) }, [pathname, search])
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (!open && !drop) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setDrop(false) } }
    const away = (e: PointerEvent) => { if (!top.current?.contains(e.target as Node)) setDrop(false) }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', away)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away) }
  }, [open, drop])
  useEffect(() => {
    document.documentElement.classList.toggle('locked', open)
    return () => document.documentElement.classList.remove('locked')
  }, [open])

  const types = CATEGORIES.flatMap((cat) => {
    const list = cars?.filter((c) => c.category === cat) ?? []
    const pick = list.find((c) => c.featured) ?? list[0]
    return pick ? [{ cat, n: list.length, pick }] : []
  })
  const hover = (on: boolean) => (e: React.PointerEvent) => { if (e.pointerType === 'mouse' && window.innerWidth > 900) setDrop(on) }
  return (
    <header ref={top} className={`header ${solid || open || drop ? 'solid' : ''}`}>
      <Link to="/" className="logo" aria-label="ISB Rent A Car, home" viewTransition><img src={asset('logo.svg')} alt="" width="109" height="72" /></Link>
      <nav id="nav" className={open ? 'open' : ''} aria-label="Main">
        <NavLink to="/" end viewTransition>Home</NavLink>
        <div className={`drop ${drop ? 'on' : ''}`} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
          <NavLink to="/fleet" viewTransition>Fleet</NavLink>
          <button type="button" aria-expanded={drop} aria-controls="types" aria-label="Car types" onClick={() => setDrop(!drop)}><Chevron /></button>
          <div className="drop-panel" id="types">
            <div>
              {types.map(({ cat, n, pick }) => (
                <Link key={cat} to={`/fleet?type=${cat}`} viewTransition>
                  <img src={cover(pick)} alt="" loading="lazy" width="640" height="384" /><b>{cat}</b><span>{n} {n === 1 ? 'car' : 'cars'}</span>
                </Link>
              ))}
              <Link to="/fleet" className="drop-all" viewTransition><b>All {cars?.length} cars</b><span>With daily prices</span></Link>
            </div>
          </div>
        </div>
        {NAV.map(([to, label]) => <NavLink key={to} to={to} viewTransition>{label}</NavLink>)}
        <div className="nav-foot">
          <Social />
          <a className="btn" href={chat('Hello ISB Rent A Car, I would like to book a car.')} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn" href={tel}>Call</a>
        </div>
      </nav>
      <a className="header-tel" href={tel}>{phone}</a>
      <Link className="btn red small" to="/book" viewTransition>Book a car</Link>
      <button type="button" className="menu" aria-expanded={open} aria-controls="nav" aria-label="Menu" onClick={() => { setOpen(!open); setDrop(false) }}><i /><i /></button>
    </header>
  )
}
