import Lenis from 'lenis'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { BUSINESS, type Car, CarsContext, loadCars, reducedMotion, whatsapp } from './lib'
import CarPage from './pages/CarPage'
import Contact from './pages/Contact'
import Credits from './pages/Credits'
import Fleet from './pages/Fleet'
import Gallery from './pages/Gallery'
import Home from './pages/Home'
import Services from './pages/Services'

const Admin = lazy(() => import('./pages/Admin'))
const NAV = [['/', 'Home'], ['/fleet', 'Fleet'], ['/services', 'Services'], ['/gallery', 'Gallery'], ['/contact', 'Contact']] as const

function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  return (
    <header className="header">
      <Link to="/" className="logo" aria-label="ISB Rent A Car, home"><img src="/logo.svg" alt="" width="109" height="72" /></Link>
      <nav id="nav" className={open ? 'open' : ''} aria-label="Main">
        {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
      </nav>
      <a className="btn red small" href={whatsapp('Hello ISB Rent A Car, I would like to book a car.')} target="_blank" rel="noreferrer">Book now</a>
      <button type="button" className="menu" aria-expanded={open} aria-controls="nav" aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-in">
        <img src="/logo.svg" alt="ISB Rent A Car" width="152" height="100" loading="lazy" />
        <div><h2>Visit</h2><p><a href={BUSINESS.mapUrl} target="_blank" rel="noreferrer">{BUSINESS.address}</a></p></div>
        <div><h2>Talk</h2><p><a href={`tel:+${BUSINESS.whatsapp}`}>{BUSINESS.phoneLabel}</a></p></div>
        <div><h2>Follow</h2>{BUSINESS.social.map(([n, u]) => <p key={n}><a href={u} target="_blank" rel="noreferrer">{n}</a></p>)}</div>
      </div>
      <p className="wrap muted">© {new Date().getFullYear()} ISB Rent A Car, Islamabad. <Link to="/credits">Photo credits</Link></p>
    </footer>
  )
}

export default function App() {
  const [cars, setCars] = useState<Car[] | null>(null)
  const { pathname } = useLocation()
  useEffect(() => { void loadCars().then(setCars) }, [])
  useEffect(() => {
    if (reducedMotion()) return
    const lenis = new Lenis({ autoRaf: true, lerp: 0.12 })
    return () => lenis.destroy()
  }, [])
  useEffect(() => window.scrollTo({ top: 0, behavior: 'instant' }), [pathname])
  return (
    <CarsContext value={cars}>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Suspense fallback={<div className="page" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/fleet" element={<Fleet />} />
            <Route path="/fleet/:slug" element={<CarPage />} />
            <Route path="/services" element={<Services />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<div className="page wrap"><h1>Page not found</h1><p><Link className="btn" to="/fleet">See the fleet</Link></p></div>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </CarsContext>
  )
}
