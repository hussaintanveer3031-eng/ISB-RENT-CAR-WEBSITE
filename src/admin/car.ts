import type { Car } from '../lib'
import type { Shape } from '../three/car'

/** The car as text, the way it sits in the form. */
export interface Draft {
  name: string; make: string; category: string; shape: Shape; seats: string; price_day: string; price_week: string; price_month: string
  transmission: string; fuel: string; driver: string; features: string; units: string; sort: string; featured: boolean; active: boolean
}
export const SHAPE_OF: Record<string, Shape> = { Hatchback: 'hatch', Sedan: 'sedan', SUV: 'suv', Pickup: 'pickup', Van: 'van', Coaster: 'bus', Luxury: 'sedan' }
export const SHAPES: [Shape, string][] = [['hatch', 'Hatchback'], ['sedan', 'Sedan'], ['suv', 'SUV'], ['pickup', 'Pickup'], ['van', 'Van'], ['bus', 'Coaster']]

export const toDraft = (c?: Car, last = 0): Draft => ({
  name: c?.name ?? '', make: c?.make ?? '', category: c?.category ?? 'Sedan', shape: c?.shape ?? 'sedan',
  seats: String(c?.seats ?? ''), price_day: String(c?.price_day ?? ''), price_week: String(c?.price_week ?? ''), price_month: String(c?.price_month ?? ''),
  transmission: c?.transmission ?? '', fuel: c?.fuel ?? '', driver: c?.driver ?? '', features: c?.features?.join(', ') ?? '', units: String(c?.units ?? 1),
  sort: String(c?.sort ?? last + 10), featured: c?.featured ?? false, active: c?.active ?? true,
})

/** Prices can be typed as 15000 or 15,000. */
const num = (v: string) => (v.trim() ? Number(v.replace(/[,\s]/g, '')) : null)
export function checkDraft(d: Draft): Partial<Record<keyof Draft, string>> {
  const err: Partial<Record<keyof Draft, string>> = {}
  const whole = (k: keyof Draft, min: number, max: number, text: string) => { const n = num(d[k] as string); if (n !== null && !(Number.isInteger(n) && n >= min && n <= max)) err[k] = text }
  if (d.name.trim().length < 2) err.name = 'Enter the name of the car.'
  if (!d.make.trim()) err.make = 'Enter the maker, such as Toyota.'
  for (const k of ['price_day', 'price_week', 'price_month'] as const) whole(k, 1, 10_000_000, 'Enter a price in rupees, such as 15000.')
  whole('seats', 1, 60, 'Enter a number from 1 to 60.')
  whole('units', 0, 200, 'Enter a number from 0 to 200.')
  whole('sort', 0, 30_000, 'Enter a number from 0 to 30000.')
  if (!err.price_day && num(d.price_day) === null && (num(d.price_week) || num(d.price_month))) err.price_day = 'Add a daily price, or clear the other two.'
  if (list(d.features).length > 20) err.features = 'Use 20 features or fewer.'
  return err
}
const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean)
export const toRow = (d: Draft) => ({
  name: d.name.trim(), make: d.make.trim(), category: d.category, shape: d.shape, seats: num(d.seats),
  price_day: num(d.price_day), price_week: num(d.price_week), price_month: num(d.price_month),
  transmission: d.transmission || null, fuel: d.fuel || null, driver: d.driver || null, features: list(d.features), units: num(d.units) ?? 1, sort: num(d.sort) ?? 100,
  featured: d.featured, active: d.active,
})

/** Longer rentals use these prices on their own, so a weekly price above seven days is probably a typing slip. */
export function priceWarning(d: Draft) {
  const [day, week, month] = [num(d.price_day), num(d.price_week), num(d.price_month)]
  if (day && week && week > day * 7) return 'The weekly price is more than seven days at the daily price.'
  if (day && month && month > day * 30) return 'The monthly price is more than thirty days at the daily price.'
  return ''
}

/** The last part of the car's web address. It never changes after the car is added, so shared links keep working. */
export function slugFor(name: string, taken: string[]) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).padEnd(2, '-x')
  let slug = base
  for (let n = 2; taken.includes(slug); n++) slug = `${base}-${n}`
  return slug
}
