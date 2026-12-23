import icons from '../data/brand-icons.json'
import { useBusiness } from '../lib'

/** Logo shapes from Simple Icons, which are free to use (CC0). */
export const Brand = ({ name, size = 20 }: { name: keyof typeof icons; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={icons[name]} fill="currentColor" /></svg>
)

/** Round logo buttons for WhatsApp and every page filled in on the dashboard. */
export default function Social() {
  const { social, chat } = useBusiness()
  return (
    <ul className="social" aria-label="Social media">
      <li><a className="whatsapp" href={chat('Hello ISB Rent A Car, I have a question.')} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Brand name="whatsapp" /></a></li>
      {social.map(({ key, label, url }) => <li key={key}><a className={key} href={url} target="_blank" rel="noreferrer" aria-label={label}><Brand name={key} /></a></li>)}
    </ul>
  )
}
