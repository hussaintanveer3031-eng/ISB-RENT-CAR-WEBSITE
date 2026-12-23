import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Bookings from '../admin/Bookings'
import Cars from '../admin/Cars'
import Details from '../admin/Details'
import People, { type Person } from '../admin/People'
import Trust from '../admin/Trust'
import { supabase, useTitle } from '../lib'

export default function Admin() {
  useTitle('Dashboard')
  const { hash } = useLocation()
  const code = /^#invite=([0-9a-f]+)$/.exec(hash)?.[1]
  const [session, setSession] = useState<Session | null | undefined>()
  useEffect(() => {
    const tag = document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }))
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
    return () => { data.subscription.unsubscribe(); tag.remove() }
  }, [])
  if (session === undefined) return <div className="page" />
  return <div className="page wrap desk">{code ? <Join code={code} /> : session ? <Desk key={session.user.id} /> : <Login />}</div>
}

const signIn = (email: string, password: string) => supabase.auth.signInWithPassword({ email, password })

function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    const { error } = await signIn(String(f.get('email')), String(f.get('password')))
    setBusy(false)
    if (error) setError(error.code === 'invalid_credentials' ? 'That email and password did not work.' : 'Could not sign in. Wait a minute and try again.')
  }
  return (
    <form className="panel login" onSubmit={submit}>
      <h1>Dashboard</h1>
      <label className="field"><span>Email</span><input name="email" type="email" autoComplete="username" required /></label>
      <label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="btn red" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted">Forgot your password? Ask another admin for a new invite link.</p>
    </form>
  )
}

/** Opened from a one-time link: choose an email and password, and go straight in. */
function Join({ code }: { code: string }) {
  const go = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget), email = String(f.get('email')).trim(), password = String(f.get('password'))
    setBusy(true); setError('')
    const { error } = await supabase.functions.invoke('admin-signup', { body: { code, email, password } })
    if (error) {
      const said = (await (error.context as Response | undefined)?.json?.().catch(() => null)) as { error?: string } | null
      setBusy(false)
      return setError(said?.error ?? 'Could not reach the server. Check your connection and try again.')
    }
    const done = await signIn(email, password)
    // Drop the used code from the address. If signing in failed, this lands on the sign-in form.
    void go('/admin', { replace: true })
    if (done.error) setBusy(false)
  }
  return (
    <form className="panel login" onSubmit={submit}>
      <h1>Set up your dashboard</h1>
      <p className="muted">Choose the email and password you will sign in with. This link works once.</p>
      <label className="field"><span>Email</span><input name="email" type="email" autoComplete="username" required maxLength={120} /></label>
      <label className="field"><span>Password, 10 characters or more</span><input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={72} /></label>
      <button className="btn red" disabled={busy}>{busy ? 'Setting up' : 'Create my account'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}

const TABS = [['bookings', 'Bookings'], ['cars', 'Cars'], ['trust', 'Reviews and photos'], ['details', 'Number and social'], ['people', 'People']] as const

function Desk() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('cars')
  const [people, setPeople] = useState<Person[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [note, setNote] = useState('')
  // The database returns nobody to an account that is not an admin.
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('list_admins')
    setFailed(!!error); setPeople((data as Person[] | null) ?? [])
  }, [])
  useEffect(() => { void load() }, [load])
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 6000); return () => clearTimeout(t) }, [note])
  const out = <button type="button" className="btn small" onClick={() => void supabase.auth.signOut()}>Sign out</button>
  if (!people) return null
  if (!people.length) return <div className="panel login"><h1>Dashboard</h1><p>{failed ? 'Could not load the dashboard. Refresh the page to try again.' : 'This account cannot use the dashboard. Ask an admin for an invite link.'}</p>{out}</div>
  return (
    <>
      <div className="desk-bar"><nav className="chips" aria-label="Dashboard">{TABS.map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => { setTab(k); setNote('') }}>{l}</button>)}</nav>{out}</div>
      {tab === 'bookings' && <Bookings say={setNote} />}
      {tab === 'cars' && <Cars say={setNote} />}
      {tab === 'trust' && <Trust say={setNote} />}
      {tab === 'details' && <Details say={setNote} />}
      {tab === 'people' && <People people={people} reload={load} say={setNote} />}
      <p className={`toast ${note ? 'on' : ''}`} role="status">{note}</p>
    </>
  )
}
