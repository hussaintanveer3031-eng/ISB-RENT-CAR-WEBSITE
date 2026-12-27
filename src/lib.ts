import { createClient } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import business from './data/business.json'
import bundled from './data/cars.json'
import services from './data/services.json'
import site from './data/site.json'
import stances from './data/stance.json'
import type { Shape } from './three/car'

// The publishable key is meant to be public: row level security decides what it can do.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL ?? 'https://nkyebvtzguyevwlkyqdy.supabase.co',
  import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_tSxddqH7cd19tduW5Ij_hQ_btg8oABB',
)

export const SOCIAL = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['x', 'X (Twitter)'], ['snapchat', 'Snapchat'], ['linkedin', 'LinkedIn']] as const
/** One row in the database, edited on the dashboard. The number is digits only, with the country code. */
export interface Business extends Record<(typeof SOCIAL)[number][0], string | null> { whatsapp: string; address: string }
/** Used until the live details arrive, and if the database is down. */
export const BUSINESS: Business = business
export const BUSINESS_COLUMNS = `whatsapp,address,${SOCIAL.map(([k]) => k).join(',')}`

/** A number as people type it here (0312 1234567) in the form WhatsApp needs (923121234567). */
export const waNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '92')
export const phoneLabel = (n: string) => (/^92\d{10}$/.test(n) ? `+92 ${n.slice(2, 5)} ${n.slice(5)}` : `+${n}`)
export const whatsapp = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`

export const CATEGORIES = ['Hatchback', 'Sedan', 'SUV', 'Pickup', 'Van', 'Coaster', 'Luxury'] as const
export interface Service {
  slug: string; name: string; short: string; title: string; description: string
  intro: string[]; good: string[]; tell: string[]; cars: string[]; faq: string[][]; scene?: string
}
export const SERVICES = services as Service[]

export interface Car {
  id: number
  slug: string
  name: string
  make: string
  category: string
  shape: Shape
  seats: number | null
  price_day: number | null
  price_week: number | null
  price_month: number | null
  photo_front: string | null
  photo_side: string | null
  photo_rear: string | null
  photo_cutout?: string | null
  spin?: string[] | null
  transmission?: string | null
  fuel?: string | null
  features?: string[]
  driver?: string | null
  units?: number
  featured: boolean
  active: boolean
  sort: number
}

/** Files shipped with the site. The base is "/" on its own domain and "/repo-name/" on GitHub Pages. */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '')
const own = (src: string | null | undefined) => (src?.startsWith('/') ? asset(src) : (src ?? null))
/** The database keeps shipped photos as "/cars/...", so point them at wherever the site is hosted. */
/** Cars photographed all the way round have a set of pictures under /turn, at two sizes, each with the shadow under the car (`baked`). Any other set is used as it is. */
const turns = new Map<string, { list: string[]; start: number; stance: Stance | null; baked: boolean; stop: number; angles?: number[] }>()
export function turnOf(frames: string[]) {
  const key = frames.join()
  let t = turns.get(key)
  if (!t) {
    const slug = /\/cars\/([a-z0-9-]+)-spin-01\.webp$/.exec(frames[0] ?? '')?.[1]
    const { innerWidth: w, innerHeight: h, devicePixelRatio: d } = window
    // The large set, unless the car is drawn with fewer pixels than the small one has, or the connection is slow.
    const net = (navigator as { connection?: { saveData?: boolean; downlink?: number } }).connection
    const slow = net?.saveData || (net?.downlink ?? 10) < 2.5
    const large = !slow && Math.min(w <= 760 ? w * 0.92 : w * 0.66, h * 1.08) * d > 1050
    // 288 pictures for a large screen, 144 for a small one. Every 24th (or 12th) is a real photo, and the rest only carry the movement between two of them.
    const n = large ? 288 : 144
    t = slug ? { list: Array.from({ length: n }, (_, i) => asset(`/turn/${slug}${large ? '' : '-s'}/${String(i).padStart(3, '0')}.webp`)), start: n / 12, stance: stanceOf(`/cars/${slug}-turn.webp`), baked: true, stop: n / 12, angles: TURNS[slug] }
      : { list: frames, start: 3 % frames.length, stance: null, baked: false, stop: 1 }
    turns.set(key, t)
  }
  return t
}

/** Where a car stands in its photo, worked out from its tyres. Angles in degrees, metres for the car, percent of the picture for the rest. */
export interface Stance { turn: number; tilt: number; dist: number; scale: number; x: number; y: number; car: number[]; fixed?: boolean }
const { cars: SIZES, photos: STANCES, turns: TURNS } = stances as unknown as { cars: Record<string, number[]>; photos: Record<string, [number, number, number, number, number, number]>; turns: Record<string, number[]> }
export function stanceOf(src: string): Stance | null {
  const [, name = '', slug = ''] = /\/cars\/(([a-z0-9-]+)-[a-z]+)\.webp$/.exec(src) ?? []
  const p = STANCES[name], car = SIZES[name] ?? SIZES[slug]
  return p && car ? { turn: p[0], tilt: p[1], dist: p[2], scale: p[3], x: p[4], y: p[5], car, ...(name.endsWith('-turn') && { fixed: true }) } : null
}
export const localPhotos = (c: Car): Car => ({ ...c, photo_front: own(c.photo_front), photo_side: own(c.photo_side), photo_rear: own(c.photo_rear), photo_cutout: own(c.photo_cutout), spin: c.spin?.map(asset) ?? null })
/** Shipped photos are transparent cut-outs, and so are uploads the dashboard marked "-cut-". Other uploads are ordinary pictures. */
export const isCutout = (src: string | null | undefined): src is string => Boolean(src && (src.startsWith('/') || /-cut-\d+\.\w+$/.test(src)))

export const BUNDLED = (bundled as Car[]).map(localPhotos)
export const CAR_COLUMNS = 'id,slug,name,make,category,shape,seats,price_day,price_week,price_month,photo_front,photo_side,photo_rear,photo_cutout,spin,transmission,fuel,features,driver,units,featured,active,sort'

export interface Site { cars: Car[]; business: Business }
const SITE_KEY = 'isb-site'
/** What this visitor saw last time, or the copy shipped with the site. The page opens with it and never waits for the database. */
export const lastSite = (): Site => {
  try { return { cars: BUNDLED, business: BUSINESS, ...(JSON.parse(localStorage.getItem(SITE_KEY) ?? '{}') as Partial<Site>) } } catch { return { cars: BUNDLED, business: BUSINESS } }
}
/** Live cars and business details. If the database is down, the last ones this visitor saw, or the copy shipped with the site. */
export async function loadSite(): Promise<Site> {
  const signal = AbortSignal.timeout(6000)
  const [c, b] = await Promise.all([
    supabase.from('cars').select(CAR_COLUMNS).eq('active', true).order('sort').order('id').abortSignal(signal),
    supabase.from('settings').select(BUSINESS_COLUMNS).abortSignal(signal).maybeSingle(),
  ])
  const last = lastSite()
  const site = { cars: c.data ? (c.data as Car[]).map(localPhotos) : last.cars, business: (b.data as Business | null) ?? last.business }
  if (c.data) try { localStorage.setItem(SITE_KEY, JSON.stringify(site)) } catch { /* private mode */ }
  return site
}

export const SiteContext = createContext<{ cars: Car[] | null; business: Business; live: boolean; reload: () => Promise<void> }>({ cars: null, business: BUSINESS, live: false, reload: async () => {} })
export const useSite = () => useContext(SiteContext)
export const useCars = () => useSite().cars
export function useBusiness() {
  const { business: b } = useSite()
  return {
    ...b, phone: phoneLabel(b.whatsapp), tel: `tel:+${b.whatsapp}`,
    directions: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.address)}`,
    mapEmbed: `https://www.google.com/maps?q=${encodeURIComponent(b.address)}&hl=en&z=16&output=embed`,
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`ISB Rent A Car, ${b.address}`)}`,
    chat: (text: string) => whatsapp(b.whatsapp, text),
    social: SOCIAL.flatMap(([key, label]) => (b[key] ? [{ key, label, url: b[key] }] : [])),
  }
}

export const pkr = (n: number) => `Rs\u00a0${n.toLocaleString('en-PK')}`
export const priceLabel = (c: Pick<Car, 'price_day'>) => (c.price_day ? pkr(c.price_day) : 'Price on call')

const UPLOADED = '/storage/v1/object/public/photos/'
/** Every photo, shipped or uploaded from the dashboard, has a small version next to the full one. */
export const thumb = (src: string) => (src.startsWith('/') || src.includes(UPLOADED) ? src.replace(/\.(webp|jpg|png)$/, '-640.$1') : src)

const PAINTS = ['white', 'silver', 'graphite']
/** A render of the car's body type, used wherever a car has no photo yet. */
export const render = (c: Pick<Car, 'shape' | 'sort'>, view: 'three' | 'front' | 'side' | 'rear') =>
  asset(`models/${c.shape}-${view}-${PAINTS[Math.round(c.sort / 10) % PAINTS.length]}.webp`)
/** The floating cars need a transparent background, so an ordinary uploaded photo is not used there. */
export const floating = (c: Car) => (c.photo_cutout ? thumb(c.photo_cutout) : render(c, 'three'))
export const cover = (c: Car) => (c.photo_front ? thumb(c.photo_front) : render(c, 'three'))

/** Some photo sets show the car in different paints, so turning it round would change its colour. New uploads clear this. */
const MIXED = ['toyota-yaris', 'toyota-hiace-200', 'range-rover-evoque']
export const samePaint = (c: Car) => !(MIXED.includes(c.slug) && c.photo_side?.startsWith('/'))

export const askAbout = (c: Pick<Car, 'name'>) => `Hello ISB Rent A Car, I would like to rent the ${c.name}. Is it available?`

/** Van and coaster seating varies by layout, so an unknown number there does not rule the vehicle out. */
export const fits = (c: Pick<Car, 'seats' | 'category'>, people: number) =>
  !people || (c.seats === null ? c.category === 'Van' || c.category === 'Coaster' || people <= 4 : c.seats >= people)

export interface Filters { category: string; make: string; query: string; sort: string; maxPrice: number; people: number }
export function filterCars(cars: Car[], f: Filters) {
  const q = f.query.trim().toLowerCase()
  const out = cars.filter((c) =>
    (!f.category || c.category === f.category) &&
    (!f.make || c.make === f.make) && fits(c, f.people) &&
    (!q || `${c.name} ${c.make} ${c.category}`.toLowerCase().includes(q)) &&
    (!f.maxPrice || (c.price_day !== null && c.price_day <= f.maxPrice)))
  // Cars priced on call have no number to compare, so they always go last.
  const by = (dir: 1 | -1) => (a: Car, b: Car) =>
    a.price_day === null ? (b.price_day === null ? a.sort - b.sort : 1) : b.price_day === null ? -1 : dir * (a.price_day - b.price_day) || a.sort - b.sort
  if (f.sort === 'low') return out.sort(by(1))
  if (f.sort === 'high') return out.sort(by(-1))
  return out.sort((a, b) => a.sort - b.sort)
}

// ---- Trip, price and booking ----

export interface Trip { place: string; destination: string; from: string; fromTime: string; to: string; toTime: string; people: string }
export const EMPTY_TRIP: Trip = { place: '', destination: '', from: '', fromTime: '10:00', to: '', toTime: '10:00', people: '' }
export const PLACES = ['ISB office, PWD Road', 'Islamabad International Airport', 'My address in Islamabad', 'My address in Rawalpindi'] as const

/** Date and time in Pakistan, as YYYY-MM-DDTHH:MM, whatever the visitor's own time zone is. */
export const nowInPakistan = (d = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi', dateStyle: 'short', timeStyle: 'short' }).format(d).replace(' ', 'T')

/** Rental days: 24 hours each, and a part day counts as a full one. The database uses the same rule. */
export function tripDays(t: Trip) {
  if (!t.from || !t.to) return 0
  const hours = (Date.parse(`${t.to}T${t.toTime}Z`) - Date.parse(`${t.from}T${t.fromTime}Z`)) / 36e5
  return hours > 0 ? Math.ceil(hours / 24) : 0
}

export interface Quote { days: number; lines: { label: string; amount: number }[]; total: number }
export function quote(c: Pick<Car, 'price_day' | 'price_week' | 'price_month'>, days: number): Quote | null {
  if (!days || c.price_day === null) return null
  const lines: Quote['lines'] = []
  let left = days
  for (const [size, rate, word] of [[30, c.price_month, 'month'], [7, c.price_week, 'week'], [1, c.price_day, 'day']] as const) {
    if (!rate) continue
    const n = Math.floor(left / size)
    left %= size
    if (n) lines.push({ label: `${n} ${word}${n > 1 ? 's' : ''} at ${pkr(rate)}`, amount: n * rate })
  }
  return { days, lines, total: lines.reduce((sum, l) => sum + l.amount, 0) }
}

export type TripErrors = Partial<Record<keyof Trip, string>>
export function checkTrip(t: Trip, now: string): TripErrors {
  const err: TripErrors = {}
  if (t.place.trim().length < 3) err.place = 'Enter where you want to collect the car.'
  if (!t.from) err.from = 'Choose a pick-up date.'
  else if (`${t.from}T${t.fromTime}` < now) err.from = 'Choose a pick-up time that has not passed.'
  if (!t.to) err.to = 'Choose a return date.'
  else if (t.from && !tripDays(t)) err.to = 'Return must be after pick-up.'
  else if (tripDays(t) > 365) err.to = 'Choose dates less than a year apart.'
  if (!/^\d{1,2}$/.test(t.people) || Number(t.people) < 1 || Number(t.people) > 60) err.people = 'Enter a number from 1 to 60.'
  return err
}

const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
export const timeLabel = (t: string) => `${Number(t.slice(0, 2)) % 12 || 12}:${t.slice(3)} ${Number(t.slice(0, 2)) < 12 ? 'am' : 'pm'}`
export const whenLabel = (date: string, time: string) => (date ? `${dayName.format(new Date(`${date}T00:00Z`))}, ${timeLabel(time)}` : '')
export const daysLabel = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

export interface Person { name: string; phone: string; email: string; service: string; message: string }
export const EMPTY_PERSON: Person = { name: '', phone: '', email: '', service: '', message: '' }
export function checkPerson(e: Person): Partial<Record<keyof Person, string>> {
  const err: Partial<Record<keyof Person, string>> = {}
  if (e.name.trim().length < 2) err.name = 'Enter your name.'
  if (!/^\+?[0-9 ()-]{7,20}$/.test(e.phone.trim())) err.phone = 'Enter a phone number, such as 0312 1234567.'
  if (e.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.email.trim())) err.email = 'Enter an email address, such as name@example.com.'
  return err
}

const REF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Short enough to read out on the phone. Look-alike letters and digits are left out. */
export const makeRef = () => `ISB-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => REF[n % 32]).join('')}`

export function enquiryText(person: Person, trip: Trip = EMPTY_TRIP, car?: Pick<Car, 'name' | 'price_day' | 'price_week' | 'price_month'>, ref = '') {
  const q = car && quote(car, tripDays(trip))
  const line = (label: string, v: string) => (v.trim() ? `\n${label}: ${v.trim()}` : '')
  return `Hello ISB Rent A Car, I would like to book.${line('Reference', ref)}${line('Name', person.name)}${line('Phone', person.phone)}${line('Car', car?.name ?? '')}${line('Pick-up', [whenLabel(trip.from, trip.fromTime), trip.place].filter(Boolean).join(', '))}${line('Return', whenLabel(trip.to, trip.toTime))}${line('Destination', trip.destination)}${line('Passengers', trip.people)}${line('Estimate on the site', q ? `${pkr(q.total)} for ${daysLabel(q.days)}`.replace('\u00a0', ' ') : '')}${line('Service', person.service)}${line('Note', person.message)}`
}

/** Saves the request and returns its reference, or nothing if it could not be saved. */
export async function saveRequest(person: Person, trip: Trip = EMPTY_TRIP, car?: Car): Promise<string> {
  const ref = makeRef()
  const dates = Boolean(trip.from && trip.to)
  const { error } = await supabase.from('enquiries').insert({
    ref, name: person.name.trim(), phone: person.phone.trim(), email: person.email.trim() || null,
    service: person.service || null, message: person.message.trim() || null, car_id: car?.id ?? null,
    pickup_location: trip.place.trim() || null, destination: trip.destination.trim() || null,
    pickup_date: trip.from || null, pickup_time: dates ? trip.fromTime : null,
    return_date: trip.to || null, return_time: dates ? trip.toTime : null, passengers: Number(trip.people) || null,
  }).abortSignal(AbortSignal.timeout(6000))
  return error ? '' : ref
}

/** Opens WhatsApp in a new tab. If the browser blocks that, it opens in this one, so a booking always gets there. */
export function openChat(url: string) {
  const tab = window.open(url, '_blank')
  if (tab) tab.opener = null
  else window.location.assign(url)
}

/** Every request goes the same way: saved for the dashboard, then written out in WhatsApp to the business. */
export function useRequest() {
  const { chat } = useBusiness()
  const [state, setState] = useState<{ at: 'idle' | 'sending' } | { at: 'sent'; ref: string; url: string }>({ at: 'idle' })
  async function send(person: Person, trip?: Trip, car?: Car) {
    setState({ at: 'sending' })
    const ref = await saveRequest(person, trip, car)
    const url = chat(enquiryText(person, trip, car, ref))
    openChat(url)
    setState({ at: 'sent', ref, url })
  }
  /** Filled in by a bot: look finished, but save and open nothing. */
  const pretend = () => setState({ at: 'sent', ref: '', url: chat('') })
  return { state, send, pretend }
}

const TRIP_KEY = 'isb-trip'
export function savedTrip(): Trip {
  try {
    const t = { ...EMPTY_TRIP, ...(JSON.parse(sessionStorage.getItem(TRIP_KEY) ?? '{}') as Partial<Trip>) }
    return t.from && t.from < nowInPakistan().slice(0, 10) ? { ...t, from: '', to: '' } : t
  } catch { return EMPTY_TRIP }
}
export const storeTrip = (t: Trip) => { try { sessionStorage.setItem(TRIP_KEY, JSON.stringify(t)) } catch { /* private mode */ } }
export const TripContext = createContext<{ trip: Trip; setTrip: (t: Partial<Trip>) => void }>({ trip: EMPTY_TRIP, setTrip: () => {} })
export const useTrip = () => useContext(TripContext)

/** Ids of cars whose confirmed bookings overlap the trip. Empty until dates are chosen, or if the check fails. */
export function useBooked(trip: Trip): Set<number> {
  const [ids, setIds] = useState<Set<number>>(new Set())
  const { from, fromTime, to, toTime } = trip
  const valid = tripDays(trip) > 0
  useEffect(() => {
    if (!valid) { setIds(new Set()); return }
    let live = true
    void supabase.rpc('booked_cars', { from_time: `${from}T${fromTime}`, to_time: `${to}T${toTime}` }).then(({ data }) => {
      if (live) setIds(new Set(((data ?? []) as { car_id: number }[]).map((r) => r.car_id)))
    })
    return () => { live = false }
  }, [valid, from, fromTime, to, toTime])
  return ids
}

export const SITE: string = site.url
const HOME_TITLE: string = site.title
const DESCRIPTION: string = site.description
export function useTitle(title: string, description = DESCRIPTION) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = title ? `${title} | ISB Rent A Car` : HOME_TITLE
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    // The page that was opened first carries its own address. Keep it right as people move around.
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (link) link.href = `${SITE}${pathname === '/' ? '/' : pathname.replace(/\/$/, '')}`
  }, [title, description, pathname])
}
/** Facts for search engines and AI assistants, such as today's price of a car. Removed again when the page closes. */
export function useFacts(data: object | null) {
  const json = data && JSON.stringify({ '@context': 'https://schema.org', ...data })
  useEffect(() => {
    if (!json) return
    const tag = document.head.appendChild(Object.assign(document.createElement('script'), { type: 'application/ld+json', textContent: json }))
    return () => tag.remove()
  }, [json])
}
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
