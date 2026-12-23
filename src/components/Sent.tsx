import type { Ref } from 'react'
import { Brand } from './Social'

/** Shown once WhatsApp has opened. The request only reaches the business there after the visitor presses send. */
export default function Sent({ saved, url, phone, title }: { saved: string; url: string; phone: string; title?: Ref<HTMLHeadingElement> }) {
  const Title = title ? 'h1' : 'h2'
  return (
    <>
      <Title ref={title} tabIndex={-1}>Press send in WhatsApp</Title>
      <p className="lead">WhatsApp has opened with your request written out. Press send there and we will reply to you.</p>
      {saved
        ? <><p className="ref">Your reference is <b>{saved}</b></p><p className="muted">We have a copy of your request too, and can call you on {phone}. The booking is final only once we confirm it.</p></>
        : <p className="notice">We could not keep a copy of your request on this site, so it reaches us only if you press send in WhatsApp.</p>}
      <a className="btn red" href={url} target="_blank" rel="noreferrer"><Brand name="whatsapp" /> Open WhatsApp again</a>
    </>
  )
}
