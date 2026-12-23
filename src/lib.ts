import { createClient } from '@supabase/supabase-js'
import { createContext, useContext, useEffect } from 'react'
import bundled from './data/cars.json'
import type { Shape } from './three/car'

// The publishable key is meant to be public: row level security decides what it can do.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL ?? 'https://nkyebvtzguyevwlkyqdy.supabase.co',
  import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_tSxddqH7cd19tduW5Ij_hQ_btg8oABB',
)

export const BUSINESS = {
  name: 'ISB Rent A Car',
  whatsapp: '923124891113',
  phoneLabel: '+92 312 4891113',
  address: 'Office 201, 2nd Floor, Chinar Plaza, D, Main PWD Road, PWD Housing Society, Islamabad 45710',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=ISB+Rent+A+Car+PWD+Islamabad',
  social: [
    ['Facebook', 'https://www.facebook.com/isbrentacar.pk'],
    ['Instagram', 'https://www.instagram.com/islamabad_rent_a_car'],
    ['YouTube', 'https://youtube.com/channel/UCU_TywujCjVx2gtF_eY3o2w'],
  ] as const,
}

export const CATEGORIES = ['Hatchback', 'Sedan', 'SUV', 'Pickup', 'Van', 'Coaster', 'Luxury'] as const
export const SERVICES = [
  ['Airport transfers', 'Pick-up and drop-off at Islamabad International Airport, planned around your flight.'],
  ['Weddings and events', 'Sedans and luxury cars for the couple, vans and coasters for the guests.'],
  ['Corporate travel', 'Cars for meetings, visiting guests and staff, by the day or for longer.'],
  ['Northern tours', 'SUVs, vans and coasters for family and group trips out of the city.'],
  ['City to city', 'Travel from Islamabad to Rawalpindi, Lahore, Peshawar and beyond.'],
  ['Daily rental', 'From a small hatchback for errands to a 4x4 for the weekend.'],
] as const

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
  featured: boolean
  active: boolean
  sort: number
}

export const BUNDLED = bundled as Car[]
export const CAR_COLUMNS = 'id,slug,name,make,category,shape,seats,price_day,price_week,price_month,photo_front,photo_side,photo_rear,photo_cutout,spin,featured,active,sort'

/** Live cars from the database. The copy shipped with the site keeps it working if the database is down. */
export async function loadCars(): Promise<Car[]> {
  const query = supabase.from('cars').select(CAR_COLUMNS).eq('active', true).order('sort').abortSignal(AbortSignal.timeout(6000))
  const { data, error } = await query
  if (error || !data) return BUNDLED
  return data as Car[]
}

export const CarsContext = createContext<Car[] | null>(null)
export const useCars = () => useContext(CarsContext)

export const pkr = (n: number) => `Rs\u00a0${n.toLocaleString('en-PK')}`
export const priceLabel = (c: Pick<Car, 'price_day'>) => (c.price_day ? pkr(c.price_day) : 'Price on call')

/** Photos shipped with the site have a small version next to the full one; uploads do not. */
export const thumb = (src: string) => (src.startsWith('/cars/') ? src.replace(/\.webp$/, '-640.webp') : src)

const PAINTS = ['white', 'silver', 'graphite']
/** A render of the car's body type, used wherever a car has no photo yet. */
export const render = (c: Pick<Car, 'shape' | 'sort'>, view: 'three' | 'front' | 'side' | 'rear') =>
  `/models/${c.shape}-${view}-${PAINTS[Math.round(c.sort / 10) % PAINTS.length]}.webp`
/** The floating cars need a transparent background, so an ordinary uploaded photo is not used there. */
export const floating = (c: Car) => (c.photo_cutout ? thumb(c.photo_cutout) : render(c, 'three'))
export const cover = (c: Car) => (c.photo_front ? thumb(c.photo_front) : render(c, 'three'))

export const whatsapp = (text: string) => `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`
export const askAbout = (c: Pick<Car, 'name'>) => whatsapp(`Hello ISB Rent A Car, I would like to rent the ${c.name}. Is it available?`)

export interface Filters { category: string; query: string; sort: string; maxPrice: number }
export function filterCars(cars: Car[], f: Filters) {
  const q = f.query.trim().toLowerCase()
  const out = cars.filter((c) =>
    (!f.category || c.category === f.category) &&
    (!q || `${c.name} ${c.make} ${c.category}`.toLowerCase().includes(q)) &&
    (!f.maxPrice || (c.price_day !== null && c.price_day <= f.maxPrice)))
  // Cars priced on call have no number to compare, so they always go last.
  const by = (dir: 1 | -1) => (a: Car, b: Car) =>
    a.price_day === null ? (b.price_day === null ? a.sort - b.sort : 1) : b.price_day === null ? -1 : dir * (a.price_day - b.price_day) || a.sort - b.sort
  if (f.sort === 'low') return out.sort(by(1))
  if (f.sort === 'high') return out.sort(by(-1))
  return out.sort((a, b) => a.sort - b.sort)
}

export interface EnquiryInput {
  name: string; phone: string; email: string; car: string; service: string
  pickup_date: string; return_date: string; pickup_location: string; message: string
}
export function checkEnquiry(e: EnquiryInput, today: string): Partial<Record<keyof EnquiryInput, string>> {
  const err: Partial<Record<keyof EnquiryInput, string>> = {}
  if (e.name.trim().length < 2) err.name = 'Enter your name.'
  if (!/^\+?[0-9 ()-]{7,20}$/.test(e.phone.trim())) err.phone = 'Enter a phone number, such as 0312 1234567.'
  if (e.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.email.trim())) err.email = 'Enter an email address, such as name@example.com.'
  if (e.pickup_date && e.pickup_date < today) err.pickup_date = 'Choose today or a later date.'
  if (e.return_date && e.pickup_date && e.return_date < e.pickup_date) err.return_date = 'Choose a date after pick-up.'
  return err
}
export function enquiryText(e: EnquiryInput) {
  const line = (label: string, v: string) => (v.trim() ? `\n${label}: ${v.trim()}` : '')
  return `Hello ISB Rent A Car, I would like to book.${line('Name', e.name)}${line('Phone', e.phone)}${line('Car', e.car)}${line('Service', e.service)}${line('Pick-up date', e.pickup_date)}${line('Return date', e.return_date)}${line('Pick-up place', e.pickup_location)}${line('Note', e.message)}`
}

export function useTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} | ISB Rent A Car` : 'ISB Rent A Car | Car rental in Islamabad' }, [title])
}
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
