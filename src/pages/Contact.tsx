import { useSearchParams } from 'react-router-dom'
import EnquiryForm from '../components/EnquiryForm'
import { BUSINESS, useTitle, whatsapp } from '../lib'

export default function Contact() {
  useTitle('Contact')
  const [p] = useSearchParams()
  return (
    <div className="page wrap">
      <h1>Contact</h1>
      <div className="split contact">
        <div>
          <p className="lead">Message us for the fastest answer, or send the form and we will call you.</p>
          <div className="stack">
            <a className="btn red" href={whatsapp('Hello ISB Rent A Car, I have a question.')} target="_blank" rel="noreferrer">WhatsApp {BUSINESS.phoneLabel}</a>
            <a className="btn" href={`tel:+${BUSINESS.whatsapp}`}>Call us</a>
          </div>
          <h2 className="h3">Office</h2>
          <p>{BUSINESS.address}</p>
          <p><a className="link" href={BUSINESS.mapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
        </div>
        <EnquiryForm service={p.get('service') ?? ''} />
      </div>
    </div>
  )
}
