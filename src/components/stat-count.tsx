'use client'

import { useSyncExternalStore } from 'react'
import CountUp from './react-bits/CountUp'

const REDUCED = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(REDUCED)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

// Queue stat number. The server HTML (and anyone who prefers reduced motion) gets the final
// number straight away; otherwise it counts up once with the React Bits CountUp component.
export function StatCount({ value }: { value: number }) {
  const animate = useSyncExternalStore(
    subscribe,
    () => !window.matchMedia(REDUCED).matches,
    () => false,
  )
  if (!animate || value === 0) return <span className="tabular-nums">{value}</span>
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden>
        <CountUp to={value} duration={0.9} />
      </span>
    </>
  )
}
