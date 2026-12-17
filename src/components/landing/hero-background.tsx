'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'

// The Dark Veil WebGL background (free React Bits component) for the landing hero and the login
// page. The component is loaded only when it will run: wide screens with a fine pointer, no
// prefers-reduced-motion and no Save-Data. Everyone else gets .landing-veil-still (globals.css),
// a still picture in the same colours. Dark Veil itself pauses when off-screen or in a hidden tab.

function subscribeMedia(query: string) {
  return (onChange: () => void) => {
    const mq = window.matchMedia(query)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }
}

export function useMedia(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

const DarkVeil = dynamic(() => import('../react-bits/dark-veil'), { ssr: false })

export function HeroBackground({ fadeBottom = true }: { fadeBottom?: boolean }) {
  const reduced = useReducedMotion()
  const small = useMedia('(max-width: 767px), (pointer: coarse)', true)
  const [saveData, setSaveData] = useState(false)
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount, browser-only API
    setSaveData(Boolean(c?.saveData))
  }, [])
  const live = !reduced && !small && !saveData
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="landing-veil-still absolute inset-0" />
      {live && (
        <div className="absolute inset-0 animate-in duration-1000 fade-in-0">
          <DarkVeil color="#2a9ca1" speed={0.35} glow={0.5} brightness={0.9} quality={0.6} grain={0.04} warp={0.15} />
        </div>
      )}
      {/* Fades the veil into the page colour at the bottom and keeps the text readable. */}
      <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_35%,transparent,rgba(6,8,9,0.55)_70%,#060809)]" />
      {fadeBottom && (
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[#060809]" />
      )}
    </div>
  )
}
