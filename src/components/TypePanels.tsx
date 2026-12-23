import { useState } from 'react'
import { Link } from 'react-router-dom'
import { type Car, CATEGORIES, pkr, thumb } from '../lib'

/** Tall panels, one per car type. The one you point at opens up. */
export default function TypePanels({ cars }: { cars: Car[] }) {
  const types = CATEGORIES.flatMap((cat) => {
    const list = cars.filter((c) => c.category === cat)
    const pick = list.find((c) => c.featured && c.photo_front) ?? list.find((c) => c.photo_front)
    const from = Math.min(...list.flatMap((c) => c.price_day ?? []))
    return pick ? [{ cat, n: list.length, src: thumb(pick.photo_front!), from }] : []
  })
  const [open, setOpen] = useState<string>('SUV')
  return (
    <div className="panels">
      {types.map(({ cat, n, src, from }) => (
        <Link key={cat} to={`/fleet?type=${cat}`} className={cat === open ? 'on' : ''} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(cat)} onFocus={() => setOpen(cat)} viewTransition>
          <img src={src} alt="" loading="lazy" width="640" height="384" />
          <span><b>{cat}</b><small>{n} {n === 1 ? 'car' : 'cars'}{Number.isFinite(from) && `, from ${pkr(from)} a day`}</small></span>
        </Link>
      ))}
    </div>
  )
}
