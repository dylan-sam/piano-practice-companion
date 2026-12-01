// Whether the screen is a phone held upright: the falling notes and the Runner need it sideways.

import { useEffect, useState } from 'react'

const QUERY = '(orientation: portrait) and (max-width: 600px)'

/** Whether the screen is a phone held upright, updated when it turns. */
export function usePortraitPhone(): boolean {
  const [portrait, setPortrait] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(QUERY).matches)
  useEffect(() => {
    const media = window.matchMedia?.(QUERY)
    if (!media) return
    const change = () => setPortrait(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return portrait
}
