import type { CSSProperties, ReactNode } from 'react'
import { stanceOf } from '../lib'
import Ground, { placed } from './Ground'

/** The set every hero car stands on: wall light and the maker's name behind the car. The ramp comes with the car, because each photo has its own camera angle. */
export default function Studio({ word, children, className = '' }: { word: string; children: ReactNode; className?: string }) {
  return (
    <div className={`set ${className}`}>
      <div className="set-wall" aria-hidden="true"><i /><i /><i /></div>
      <svg className="set-word" key={word} viewBox="0 0 1000 200" aria-hidden="true">
        <text x="500" y="165" textAnchor="middle" textLength={word.length > 5 ? 980 : undefined} lengthAdjust="spacingAndGlyphs">{word.toUpperCase()}</text>
      </svg>
      <div className="set-car">{children}</div>
    </div>
  )
}

/** A cut-out photo, moved so that its tyres stand on the middle of the ramp. */
export function Stand({ src, alt, name, ground = true }: { src: string; alt: string; name?: string; ground?: boolean }) {
  const at = stanceOf(src), put = placed(at)
  const style = at ? { transformOrigin: `${at.x}% ${at.y}%`, transform: `translate(${50 - at.x}%, ${put.y - at.y}%) scale(${put.zoom})` } : undefined
  return (
    <>
      {ground && <Ground stance={at} />}
      <div className="stand" style={style as CSSProperties}>
        <img src={src} alt={alt} width="1800" height="1080" style={name ? { viewTransitionName: name } : undefined} />
      </div>
    </>
  )
}
