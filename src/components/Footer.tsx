import { Link } from 'react-router-dom'
import { asset, CATEGORIES, SERVICES, useBusiness } from '../lib'
import Social from './Social'

const PAGES = [['/fleet', 'Fleet and prices'], ['/services', 'Services'], ['/gallery', 'Gallery'], ['/book', 'Book a car'], ['/contact', 'Contact']] as const

export default function Footer() {
  const { address, mapUrl, phone, tel } = useBusiness()
  return (
    <footer className="footer">
      <div className="wrap footer-in">
        <div><img src={asset('logo.svg')} alt="ISB Rent A Car" width="152" height="100" loading="lazy" /><Social /></div>
        <nav aria-label="Pages"><h2>Site</h2>{PAGES.map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</nav>
        <nav aria-label="Services"><h2>Services</h2>{SERVICES.map((s) => <Link key={s.slug} to={`/services/${s.slug}`}>{s.name}</Link>)}</nav>
        <nav aria-label="Car types"><h2>Cars</h2>{CATEGORIES.map((c) => <Link key={c} to={`/fleet?type=${c}`}>{c}</Link>)}</nav>
        <div><h2>Office</h2>
          <a href={mapUrl} target="_blank" rel="noreferrer">{address}</a>
          <a href={tel}>{phone}</a>
        </div>
      </div>
      <p className="wrap muted">© {new Date().getFullYear()} ISB Rent A Car, Islamabad.</p>
    </footer>
  )
}
