import sources from '../data/photo-sources.json'
import { useTitle } from '../lib'

interface Source { car: string; view: string; by: string; licence: string; licenceUrl: string; page: string }

export default function Credits() {
  useTitle('Photo credits')
  return (
    <div className="page wrap">
      <h1>Photo credits</h1>
      <p className="lead">Backgrounds were removed from the car photos. Some photos were cropped, and their light and colour were adjusted. Edited photos under a Creative Commons ShareAlike licence are shared under that same licence.</p>
      <ul className="lines credits">
        {(sources as Source[]).map((s) => (
          <li key={s.car + s.view}><b>{s.car}, {s.view}</b><span><a href={s.page} target="_blank" rel="noreferrer">{s.by}</a>, {s.licenceUrl ? <a href={s.licenceUrl} target="_blank" rel="noreferrer">{s.licence}</a> : s.licence}</span></li>
        ))}
      </ul>
    </div>
  )
}
