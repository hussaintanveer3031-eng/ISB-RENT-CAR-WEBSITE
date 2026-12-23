import { useState, type FormEvent } from 'react'
import { Field } from '../components/EnquiryForm'
import { Brand } from '../components/Social'
import { type Business, phoneLabel, SOCIAL, supabase, useSite, waNumber } from '../lib'

export default function Details({ say }: { say: (note: string) => void }) {
  const { business, reload } = useSite()
  const [d, setD] = useState<Record<keyof Business, string>>(() => Object.fromEntries(['whatsapp', 'address', ...SOCIAL.map(([k]) => k)].map((k) => [k, k === 'whatsapp' ? phoneLabel(business.whatsapp) : (business[k as keyof Business] ?? '')])) as Record<keyof Business, string>)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const [busy, setBusy] = useState(false)
  const set = (k: keyof Business) => (v: string) => setD((old) => ({ ...old, [k]: v }))
  async function save(e: FormEvent) {
    e.preventDefault()
    const bad: Partial<Record<string, string>> = {}, number = waNumber(d.whatsapp)
    if (!/^[1-9]\d{9,14}$/.test(number)) bad.whatsapp = 'Enter a full number, such as 0312 1234567.'
    if (d.address.trim().length < 5) bad.address = 'Enter the office address.'
    const row: Record<string, string | null> = { whatsapp: number, address: d.address.trim() }
    for (const [k] of SOCIAL) {
      const v = d[k].trim(), url = v && !/^https?:/i.test(v) ? `https://${v}` : v.replace(/^http:/i, 'https:')
      if (url && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(url)) bad[k] = 'Paste the full link to the page.'
      row[k] = url || null
    }
    setErrors(bad)
    if (Object.keys(bad).length) return
    setBusy(true)
    const { data, error } = await supabase.from('settings').update(row).eq('id', true).select('id')
    setBusy(false)
    if (error || !data.length) return say('Not saved. Check your connection and try again.')
    await reload()
    say(`Saved. Bookings now open WhatsApp to ${phoneLabel(number)}.`)
  }
  return (
    <form className="editor" onSubmit={save} noValidate>
      <div className="head"><h1>Number and social pages</h1></div>
      <section className="panel form">
        <Field name="whatsapp" label="Phone and WhatsApp for every booking" value={d.whatsapp} onValue={set('whatsapp')} error={errors.whatsapp} type="tel" />
        <Field name="address" label="Office address" value={d.address} onValue={set('address')} error={errors.address} maxLength={240} />
      </section>
      <section className="panel form">
        <h2 className="wide">Social pages</h2>
        <p className="wide muted">A logo shows on the site for every page you fill in. Empty ones stay hidden.</p>
        {SOCIAL.map(([k, l]) => <div key={k} className="brand-field"><Brand name={k} /><Field name={k} label={l} value={d[k]} onValue={set(k)} error={errors[k]} inputMode="url" maxLength={300} /></div>)}
      </section>
      <div className="save-bar"><button className="btn red" disabled={busy}>{busy ? 'Saving' : 'Save changes'}</button></div>
    </form>
  )
}
