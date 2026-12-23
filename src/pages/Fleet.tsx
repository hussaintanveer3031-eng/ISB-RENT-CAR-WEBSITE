import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CarCard } from '../components/ui'
import { CATEGORIES, filterCars, pkr, useCars, useTitle } from '../lib'

export default function Fleet() {
  useTitle('Fleet and prices')
  const cars = useCars()
  const [p, setP] = useSearchParams()
  const f = { category: p.get('type') ?? '', query: p.get('q') ?? '', sort: p.get('sort') ?? '', maxPrice: Number(p.get('max')) || 0 }
  const set = (k: string, v: string) => setP((old) => { const n = new URLSearchParams(old); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true, preventScrollReset: true })
  const list = useMemo(() => (cars ? filterCars(cars, f) : []), [cars, f.category, f.query, f.sort, f.maxPrice])
  return (
    <div className="page wrap">
      <h1>Fleet and prices</h1>
      <p className="lead">Prices are in Pakistani rupees for one day.</p>
      <div className="filters">
        <div className="chips" role="group" aria-label="Car type">
          <button type="button" aria-pressed={!f.category} onClick={() => set('type', '')}>All</button>
          {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={f.category === c} onClick={() => set('type', c)}>{c}</button>)}
        </div>
        <div className="filter-row">
          <label className="field"><span>Search</span><input type="search" value={f.query} onChange={(e) => set('q', e.target.value)} /></label>
          <label className="field"><span>Price per day</span>
            <select value={f.maxPrice || ''} onChange={(e) => set('max', e.target.value)}>
              <option value="">Any</option>
              {[5000, 8000, 12000, 20000, 40000].map((n) => <option key={n} value={n}>Up to {pkr(n)}</option>)}
            </select>
          </label>
          <label className="field"><span>Sort</span>
            <select value={f.sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="">Our order</option><option value="low">Lowest price first</option><option value="high">Highest price first</option>
            </select>
          </label>
        </div>
      </div>
      <p className="muted" role="status">{cars ? `${list.length} ${list.length === 1 ? 'car' : 'cars'}` : 'Loading cars'}</p>
      {cars && list.length === 0
        ? <div className="panel"><h2>No cars match</h2><p>Try a different type or a higher price.</p><button type="button" className="btn" onClick={() => setP({})}>Clear filters</button></div>
        : <div className="grid">{list.map((c) => <CarCard key={c.slug} car={c} />)}{!cars && Array.from({ length: 6 }, (_, i) => <div key={i} className="card ghost" />)}</div>}
    </div>
  )
}
