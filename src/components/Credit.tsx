import sources from '../data/photo-sources.json'
import { BUNDLED, type Car } from '../lib'

interface Source { car: string; view: string; by: string; licence: string; licenceUrl: string; page: string }

/** Names the photographer where the licence of a photo asks for it. Photos from the makers, and ones added on the dashboard, need no line. */
export default function Credit({ car, scene }: { car?: Car; scene?: string }) {
  const name = car && BUNDLED.find((c) => c.slug === car.slug)?.name
  const shipped = car && [car.photo_front, car.photo_side, car.photo_rear].some((p) => p?.startsWith('/'))
  const list = (sources as (Source & { scene?: string })[]).filter((s) => s.licence.startsWith('CC BY') && (scene ? s.scene === scene : shipped && s.car === name))
  const each = [...new Map(list.map((s) => [s.by + s.licence, s])).values()]
  if (!each.length) return null
  return (
    <p className="credit">Photo: {each.map((s, i) => <span key={s.page}>{i > 0 && '; '}<a href={s.page} target="_blank" rel="noreferrer">{s.by}</a>, <a href={s.licenceUrl} target="_blank" rel="noreferrer">{s.licence}</a></span>)}, edited</p>
  )
}
