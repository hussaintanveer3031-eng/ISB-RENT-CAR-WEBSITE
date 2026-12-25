import { Link } from 'react-router-dom'
import EnquiryForm from '../components/EnquiryForm'
import Social, { Brand } from '../components/Social'
import { Arrow, Reveal } from '../components/ui'
import { useBusiness, useTitle } from '../lib'

export default function Contact() {
  useTitle('Contact and office map', 'Call, WhatsApp or visit ISB Rent A Car on Main PWD Road, PWD Housing Society, Islamabad. See the office on the map.')
  const { address, chat, directions, mapEmbed, mapUrl, phone, tel } = useBusiness()
  return (
    <div className="page wrap">
      <h1>Contact</h1>
      <p className="lead">WhatsApp is the fastest way to reach us. If you know your dates, <Link to="/book" viewTransition>send a booking request</Link> instead.</p>
      <Reveal className="desk-card">
        <aside>
          <h2>Talk to us</h2>
          <a className="way" href={chat('Hello ISB Rent A Car, I have a question.')} target="_blank" rel="noreferrer"><i><Brand name="whatsapp" /></i><span>WhatsApp<b>{phone}</b></span></a>
          <a className="way" href={tel}><i><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 4h4l1.5 5-2.2 1.6a12 12 0 0 0 5.1 5.1L15 13.5l5 1.5v4a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg></i><span>Call<b>{phone}</b></span></a>
          <a className="way" href="#map"><i><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg></i><span>Office<b>{address}</b></span></a>
          <Social />
        </aside>
        <EnquiryForm />
      </Reveal>
      <section className="map" id="map" aria-label="Office map">
        <iframe src={mapEmbed} title="Map of the ISB Rent A Car office" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        <div className="map-card light">
          <h2>Visit our office</h2>
          <p>{address}</p>
          <div className="row"><a className="btn red" href={directions} target="_blank" rel="noreferrer">Get directions <Arrow /></a><a className="btn" href={mapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></div>
        </div>
      </section>
    </div>
  )
}
