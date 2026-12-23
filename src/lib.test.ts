import { describe, expect, it } from 'vitest'
import { BUNDLED, checkEnquiry, cover, type EnquiryInput, enquiryText, filterCars, priceLabel, thumb } from './lib'
import { existsSync } from 'node:fs'
import { render } from './lib'

const all = { category: '', query: '', sort: '', maxPrice: 0 }
const form: EnquiryInput = { name: 'Ali', phone: '0312 1234567', email: '', car: '', service: '', pickup_date: '', return_date: '', pickup_location: '', message: '' }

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

describe('enquiry', () => {
  it('accepts a minimal request', () => expect(checkEnquiry(form, '2026-12-23')).toEqual({}))
  it('rejects bad fields', () => {
    const e = checkEnquiry({ ...form, name: ' ', phone: 'abc', email: 'x', pickup_date: '2026-12-24', return_date: '2026-12-23' }, '2026-12-23')
    expect(Object.keys(e).sort()).toEqual(['email', 'name', 'phone', 'return_date'])
    expect(checkEnquiry({ ...form, pickup_date: '2026-12-22' }, '2026-12-23').pickup_date).toBeTruthy()
  })
  it('leaves empty lines out of the WhatsApp text', () => {
    const t = enquiryText({ ...form, car: 'Audi A3' })
    expect(t).toContain('Car: Audi A3')
    expect(t).not.toContain('Return date')
  })
})
