import { useState } from 'react'
import { asset, supabase } from '../lib'

export interface Person { user_id: string; email: string; added: string; you: boolean }

export default function People({ people, reload, say }: { people: Person[]; reload: () => Promise<void>; say: (note: string) => void }) {
  const [link, setLink] = useState('')
  const [sure, setSure] = useState('')
  async function invite() {
    const { data, error } = await supabase.rpc('create_admin_invite')
    if (error) return say('The link was not made. Try again.')
    say(''); setLink(`${window.location.origin}${asset('admin')}#invite=${data as string}`)
  }
  async function remove(p: Person) {
    const { error } = await supabase.rpc('remove_admin', { target: p.user_id })
    setSure(''); say(error ? 'Not removed. Try again.' : `${p.email} can no longer use the dashboard.`)
    await reload()
  }
  return (
    <>
      <div className="head"><h1>People</h1><button type="button" className="btn red" onClick={() => void invite()}>Invite someone</button></div>
      <p className="muted">Everyone here can change cars, prices, bookings and the WhatsApp number. Only people you invite can sign in.</p>
      {link && (
        <section className="panel gap-s">
          <h2>Send this link to one person</h2>
          <p className="muted">It works once, for 7 days. They choose their own email and password. Someone who forgot their password can use a new link with the same email.</p>
          <label className="field full"><span>Link</span><input readOnly value={link} onFocus={(e) => e.target.select()} /></label>
          <button type="button" className="btn small" onClick={() => void navigator.clipboard.writeText(link).then(() => say('Link copied.'), () => say('Select the link and copy it.'))}>Copy link</button>
        </section>
      )}
      <ul className="desk-list people">
        {people.map((p) => (
          <li key={p.user_id}><div><h2 className="h3">{p.email}</h2><p className="muted">{p.you ? 'You' : `Added ${new Date(p.added).toLocaleDateString('en-GB', { timeZone: 'Asia/Karachi' })}`}</p></div>
            {!p.you && (sure === p.user_id
              ? <div className="row"><button type="button" className="btn small" onClick={() => void remove(p)}>Yes, remove</button><button type="button" className="btn small" onClick={() => setSure('')}>Keep</button></div>
              : <button type="button" className="btn small" onClick={() => setSure(p.user_id)}>Remove</button>)}</li>
        ))}
      </ul>
    </>
  )
}
