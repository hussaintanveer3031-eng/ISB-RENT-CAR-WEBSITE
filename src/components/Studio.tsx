import type { ReactNode } from 'react'

/** The set every hero car stands on: wall light, the maker's name behind the car, and a lit turntable. */
export default function Studio({ word, children, className = '' }: { word: string; children: ReactNode; className?: string }) {
  return (
    <div className={`set ${className}`}>
      <div className="set-wall" aria-hidden="true"><i /><i /><i /></div>
      <svg className="set-word" key={word} viewBox="0 0 1000 200" aria-hidden="true">
        <text x="500" y="165" textAnchor="middle" textLength={word.length > 5 ? 980 : undefined} lengthAdjust="spacingAndGlyphs">{word.toUpperCase()}</text>
      </svg>
      <div className="set-floor" aria-hidden="true" />
      <div className="set-car">{children}</div>
    </div>
  )
}

/** A cut-out photo with its reflection in the floor. */
export const Stand = ({ src, alt, name }: { src: string; alt: string; name?: string }) => (
  <>
    <img className="mirror" src={src} alt="" aria-hidden="true" />
    <img src={src} alt={alt} width="1800" height="1080" style={name ? { viewTransitionName: name } : undefined} />
  </>
)
