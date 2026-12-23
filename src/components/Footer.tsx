import { Link } from 'react-router-dom'
import { asset, BUSINESS, CATEGORIES, whatsapp } from '../lib'

const PAGES = [['/fleet', 'Fleet and prices'], ['/services', 'Services'], ['/gallery', 'Gallery'], ['/book', 'Book a car'], ['/contact', 'Contact']] as const

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-in">
        <div><img src={asset('logo.svg')} alt="ISB Rent A Car" width="152" height="100" loading="lazy" /></div>
        <nav aria-label="Pages"><h2>Site</h2>{PAGES.map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</nav>
        <nav aria-label="Car types"><h2>Cars</h2>{CATEGORIES.map((c) => <Link key={c} to={`/fleet?type=${c}`}>{c}</Link>)}</nav>
        <div><h2>Office</h2>
          <a href={BUSINESS.mapUrl} target="_blank" rel="noreferrer">{BUSINESS.address}</a>
          <a href={`tel:+${BUSINESS.whatsapp}`}>{BUSINESS.phoneLabel}</a>
          <a href={whatsapp('Hello ISB Rent A Car, I have a question.')} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>
        <nav aria-label="Social media"><h2>Follow</h2>{BUSINESS.social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</nav>
      </div>
      <p className="wrap muted">© {new Date().getFullYear()} ISB Rent A Car, Islamabad. <Link to="/credits">Photo credits</Link></p>
    </footer>
  )
}
