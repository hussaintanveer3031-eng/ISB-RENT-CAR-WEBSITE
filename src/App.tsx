import Lenis from 'lenis'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, ScrollRestoration } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import { lastSite, loadSite, reducedMotion, savedTrip, type Site, SiteContext, storeTrip, type Trip, TripContext } from './lib'
import Book from './pages/Book'
import CarPage from './pages/CarPage'
import Contact from './pages/Contact'
import Fleet from './pages/Fleet'
import Gallery from './pages/Gallery'
import Home from './pages/Home'
import ServicePage from './pages/ServicePage'
import Services from './pages/Services'

const Admin = lazy(() => import('./pages/Admin'))

export default function App() {
  const [site, setSite] = useState<Site>(lastSite)
  const [live, setLive] = useState(false)
  // Keep the old object when nothing changed, so the 3D scenes do not restart.
  const reload = useCallback(async () => { const next = await loadSite(); setSite((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next)); setLive(true) }, [])
  const [trip, setAll] = useState<Trip>(savedTrip)
  const setTrip = useCallback((patch: Partial<Trip>) => setAll((old) => ({ ...old, ...patch })), [])
  useEffect(() => storeTrip(trip), [trip])
  // Load on opening, and again when someone comes back to a tab they left open, so they see today's prices.
  useEffect(() => {
    void reload()
    let at = Date.now()
    const back = () => { if (!document.hidden && Date.now() - at > 60_000) { at = Date.now(); void reload() } }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [reload])
  const shared = useMemo(() => ({ ...site, live, reload }), [site, live, reload])
  useEffect(() => {
    if (reducedMotion()) return
    const lenis = new Lenis({ autoRaf: true, lerp: 0.12, anchors: true })
    return () => lenis.destroy()
  }, [])
  return (
    <SiteContext value={shared}>
      <TripContext value={{ trip, setTrip }}>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">
          <Suspense fallback={<div className="page" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/fleet" element={<Fleet />} />
              <Route path="/fleet/:slug" element={<CarPage />} />
              <Route path="/book" element={<Book />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/:slug" element={<ServicePage />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<div className="page wrap"><h1>Page not found</h1><p><Link className="btn" to="/fleet">See the fleet</Link></p></div>} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <ScrollRestoration getKey={(l) => (l.pathname === '/fleet' || l.key === 'default' ? l.pathname : l.key)} />
      </TripContext>
    </SiteContext>
  )
}
