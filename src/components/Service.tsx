import { Link } from 'react-router-dom'
import { asset, type Car, cover, isCutout, priceLabel, type Service, useCars } from '../lib'

const ALT: Record<string, string> = { city: 'Faisal Mosque, Islamabad', airport: 'Islamabad International Airport at night', north: 'A highway through the mountains of northern Pakistan' }
const at = (key: string, w: number) => asset(`places/${key}-${w}.webp`)

/** The cars suggested for a service. Ones taken off the site on the dashboard drop out by themselves. */
export function useSuggested(s: Service): Car[] {
  const cars = useCars()
  return s.cars.flatMap((slug) => cars?.find((c) => c.slug === slug) ?? [])
}

/** The picture for a service: a wide scene, or its first three cars together in the studio. */
export function ServicePicture({ service, sizes, eager = false }: { service: Service; sizes: string; eager?: boolean }) {
  const cars = useSuggested(service).filter((c) => isCutout(c.photo_front)).slice(0, 3)
  const load = eager ? 'eager' : 'lazy'
  if (service.scene) return <img className="scene-photo" src={at(service.scene, 1200)} srcSet={`${at(service.scene, 1200)} 1200w, ${at(service.scene, 2400)} 2400w`} sizes={sizes} alt={ALT[service.scene]} loading={load} />
  return (
    <div className="lineup" role="img" aria-label={cars.map((c) => c.name).join(', ')}>
      {cars.map((c, i) => <img key={c.slug} src={i ? cover(c) : c.photo_front!} alt="" loading={load} width="1800" height="1080" />)}
    </div>
  )
}

export const CarTiles = ({ cars }: { cars: Car[] }) => (
  <ul className="tiles">
    {cars.map((c) => <li key={c.slug}><Link to={`/fleet/${c.slug}`} viewTransition><img src={cover(c)} alt="" loading="lazy" width="640" height="384" /><span><b>{c.name}</b>{priceLabel(c)}{c.price_day ? ' / day' : ''}</span></Link></li>)}
  </ul>
)
