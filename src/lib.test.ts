import { describe, expect, it } from 'vitest'
import { checkDraft, priceWarning, slugFor, toDraft, toRow } from './admin/car'
import { BUNDLED, checkPerson, checkTrip, cover, EMPTY_PERSON, enquiryText, filterCars, fits, makeRef, nowInPakistan, priceLabel, quote, thumb, type Trip, tripDays, waNumber, phoneLabel, isCutout } from './lib'
import { existsSync } from 'node:fs'
import { render } from './lib'

const all = { category: '', make: '', query: '', sort: '', maxPrice: 0, people: 0 }
const person = { ...EMPTY_PERSON, name: 'Ali', phone: '0312 1234567' }
const trip: Trip = { place: 'Airport', destination: '', from: '2026-12-24', fromTime: '10:00', to: '2026-12-27', toTime: '10:00', people: '4' }

describe('fleet', () => {
  it('has 35 cars with unique slugs', () => {
    expect(BUNDLED).toHaveLength(35)
    expect(new Set(BUNDLED.map((c) => c.slug)).size).toBe(35)
  })
  it('has an image file for every car and view', () => {
    for (const c of BUNDLED) for (const v of ['three', 'front', 'side', 'rear'] as const) expect(existsSync(`public${render(c, v)}`), render(c, v)).toBe(true)
  })
  it('filters by type, words and price', () => {
    expect(filterCars(BUNDLED, { ...all, category: 'Pickup' })).toHaveLength(2)
    expect(filterCars(BUNDLED, { ...all, query: ' civic ' }).map((c) => c.slug)).toEqual(['honda-civic-2018', 'honda-civic'])
    expect(filterCars(BUNDLED, { ...all, maxPrice: 5000 }).every((c) => c.price_day! <= 5000)).toBe(true)
  })
  it('keeps cars priced on call last in both sort directions', () => {
    for (const sort of ['low', 'high']) {
      const l = filterCars(BUNDLED, { ...all, sort })
      expect(l.slice(-7).every((c) => c.price_day === null)).toBe(true)
    }
    expect(filterCars(BUNDLED, { ...all, sort: 'low' })[0]!.price_day).toBe(4000)
    expect(filterCars(BUNDLED, { ...all, sort: 'high' })[0]!.price_day).toBe(60000)
  })
  it('labels prices and picks images', () => {
    expect(priceLabel({ price_day: 25000 })).toBe('Rs\u00a025,000')
    expect(priceLabel({ price_day: null })).toBe('Price on call')
    expect(thumb('/cars/a.webp')).toBe('/cars/a-640.webp')
    expect(thumb('https://x.co/a.webp')).toBe('https://x.co/a.webp')
    expect(cover({ ...BUNDLED[0]!, photo_front: null })).toMatch(/^\/models\/hatch-three-/)
  })
})

describe('trip', () => {
  it('counts 24 hour days, and a part day as a full one', () => {
    expect(tripDays(trip)).toBe(3)
    expect(tripDays({ ...trip, toTime: '10:30' })).toBe(4)
    expect(tripDays({ ...trip, to: '2026-12-24', toTime: '18:00' })).toBe(1)
    expect(tripDays({ ...trip, to: '2026-12-24' })).toBe(0)
    expect(tripDays({ ...trip, to: '' })).toBe(0)
  })
  it('adds up daily, weekly and monthly rates', () => {
    expect(quote({ price_day: 1000, price_week: null, price_month: null }, 9)!.total).toBe(9000)
    const q = quote({ price_day: 1000, price_week: 6000, price_month: 20000 }, 39)!
    expect(q.lines.map((l) => l.amount)).toEqual([20000, 6000, 2000])
    expect(q.total).toBe(28000)
    expect(quote({ price_day: null, price_week: null, price_month: null }, 3)).toBeNull()
  })
  it('accepts a good trip and rejects a bad one', () => {
    expect(checkTrip(trip, '2026-12-23T09:00')).toEqual({})
    expect(checkTrip(trip, '2026-12-24T10:01').from).toBeTruthy()
    expect(Object.keys(checkTrip({ ...trip, place: '', to: '2026-12-23', people: '0' }, '2026-12-23T09:00')).sort()).toEqual(['people', 'place', 'to'])
  })
  it('knows which cars fit the group', () => {
    expect(fits({ seats: 5, category: 'Sedan' }, 5)).toBe(true)
    expect(fits({ seats: 5, category: 'Sedan' }, 6)).toBe(false)
    expect(fits({ seats: null, category: 'Van' }, 12)).toBe(true)
    expect(filterCars(BUNDLED, { ...all, people: 7, make: 'Honda' }).map((c) => c.slug)).toEqual(['honda-brv', 'honda-brv-7-seater'])
  })
  it('uses Pakistan time', () => expect(nowInPakistan(new Date('2026-12-23T20:30:00Z'))).toBe('2026-12-24T01:30'))
})

describe('request', () => {
  it('accepts a minimal person and rejects bad fields', () => {
    expect(checkPerson(person)).toEqual({})
    expect(Object.keys(checkPerson({ ...person, name: ' ', phone: 'abc', email: 'x' })).sort()).toEqual(['email', 'name', 'phone'])
  })
  it('writes a WhatsApp message without empty lines', () => {
    const t = enquiryText(person, trip, { name: 'Audi A3', price_day: 20000, price_week: null, price_month: null }, 'ISB-ABCDEF')
    expect(t).toContain(`Estimate on the site: Rs ${(20000 * tripDays(trip)).toLocaleString('en-PK')} for ${tripDays(trip)} day`)
    expect(t).toContain('Car: Audi A3')
    expect(t).toContain('Pick-up: Thu 24 Dec, 10:00 am, Airport')
    expect(t).not.toContain('Destination')
  })
  it('makes references the database accepts', () => {
    for (let i = 0; i < 200; i++) expect(makeRef()).toMatch(/^ISB-[A-HJ-NP-Z2-9]{6}$/)
  })
})

describe('dashboard', () => {
  it('turns numbers as people type them into WhatsApp numbers', () => {
    for (const n of ['0312 4891113', '+92 312 4891113', '0092-312-4891113', '923124891113']) expect(waNumber(n)).toBe('923124891113')
    expect(phoneLabel('923124891113')).toBe('+92 312 4891113')
    expect(phoneLabel('14155550100')).toBe('+14155550100')
  })
  it('reads a filled-in car', () => {
    const d = { ...toDraft(), name: ' Toyota Aqua ', make: 'Toyota', price_day: '9,500', seats: '5', features: 'Bluetooth, , Sunroof' }
    expect(checkDraft(d)).toEqual({})
    expect(toRow(d)).toMatchObject({ name: 'Toyota Aqua', price_day: 9500, price_week: null, seats: 5, features: ['Bluetooth', 'Sunroof'], units: 1, active: true })
  })
  it('gives back every car unchanged when nothing was edited', () => {
    for (const c of BUNDLED) { expect(checkDraft(toDraft(c)), c.name).toEqual({}); expect(toRow(toDraft(c)), c.name).toMatchObject({ name: c.name, price_day: c.price_day, seats: c.seats, shape: c.shape, sort: c.sort }) }
  })
  it('stops prices that are not whole rupees and points out slips', () => {
    for (const price_day of ['-5', '0', '12.5', 'abc']) expect(checkDraft({ ...toDraft(), name: 'Aqua', make: 'Toyota', price_day }).price_day, price_day).toBeTruthy()
    expect(checkDraft({ ...toDraft(), name: 'Aqua', make: 'Toyota', price_week: '50000' }).price_day).toBeTruthy()
    expect(priceWarning({ ...toDraft(), price_day: '1000', price_week: '7001' })).not.toBe('')
    expect(priceWarning({ ...toDraft(), price_day: '1000', price_week: '6000', price_month: '20000' })).toBe('')
  })
  it('keeps how a car is hired out', () => {
    expect(toRow(toDraft()).driver).toBeNull()
    expect(toRow({ ...toDraft(), driver: 'Self-drive' }).driver).toBe('Self-drive')
  })
  it('makes a new web address for each car', () => {
    expect(slugFor('Toyota Aqua (2022)', [])).toBe('toyota-aqua-2022')
    expect(slugFor('Honda Civic', ['honda-civic', 'honda-civic-2'])).toBe('honda-civic-3')
    expect(slugFor('آلٹو', [])).toMatch(/^[a-z0-9-]{2,60}$/)
  })
  it('knows cut-outs from ordinary uploads', () => {
    const at = 'https://x.supabase.co/storage/v1/object/public/photos/aqua/'
    expect(isCutout(`${at}front-cut-1700000000000.webp`)).toBe(true)
    expect(isCutout(`${at}front-1700000000000.webp`)).toBe(false)
    expect(thumb(`${at}front-1700000000000.jpg`)).toBe(`${at}front-1700000000000-640.jpg`)
  })
})
