import { Link } from 'react-router-dom'
import EnquiryForm from '../components/EnquiryForm'
import { Reveal } from '../components/ui'
import { BUSINESS, useTitle, whatsapp } from '../lib'

export default function Contact() {
  useTitle('Contact', 'Call, WhatsApp or visit ISB Rent A Car on Main PWD Road, Islamabad.')
  return (
    <div className="page wrap">
      <div className="split contact">
        <div>
          <h1>Contact</h1>
          <p className="lead">WhatsApp is the fastest way to reach us. If you know your dates, <Link to="/book" viewTransition>send a booking request</Link> instead.</p>
          <div className="row">
            <a className="btn red" href={whatsapp('Hello ISB Rent A Car, I have a question.')} target="_blank" rel="noreferrer">WhatsApp</a>
            <a className="btn" href={`tel:+${BUSINESS.whatsapp}`}>Call {BUSINESS.phoneLabel}</a>
          </div>
          <dl>
            <div><dt>Office</dt><dd>{BUSINESS.address}<br /><a className="link" href={BUSINESS.mapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></dd></div>
            <div><dt>Follow</dt><dd>{BUSINESS.social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</dd></div>
          </dl>
        </div>
        <Reveal><EnquiryForm /></Reveal>
      </div>
    </div>
  )
}
