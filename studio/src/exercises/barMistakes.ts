// Mistakes per bar while sightreading (Chord and Lead Sheet Sightreading): each chord or note
// missed, or note played wrong, counts against its written bar for the whole play-through (every
// chorus). The strip over the sheet (ui/MistakeStrip.tsx) colours the bars by it, and its button
// loops the stretch with the most mistakes. Idea from PianoTeacher's error map per bar
// (https://github.com/raxp122/PianoTeacher, MIT License).

import { useCallback, useState } from 'react'

/** The mistakes of each written bar (by bar index), counted since the play-through started. */
export type BarMistakes = Readonly<Record<number, number>>

// The loop of the hardest bars is at most this many bars long
const MAX_STRETCH = 4

/**
 * The stretch of at most MAX_STRETCH bars with the most mistakes, trimmed to bars with mistakes at
 * both ends, as [first, last] bar indices; null without mistakes. Of stretches with as many
 * mistakes, the first in the song.
 *
 *   { 2: 1, 3: 4, 9: 2 } in 12 bars -> [2, 3]   (5 mistakes, more than any other 4 bars)
 */
export function hardestStretch(mistakes: BarMistakes, barCount: number): [number, number] | null {
  let best: { first: number; total: number } | null = null
  for (let first = 0; first < barCount; first++) {
    let total = 0
    for (let bar = first; bar < Math.min(barCount, first + MAX_STRETCH); bar++) total += mistakes[bar] ?? 0
    if (total > 0 && (!best || total > best.total)) best = { first, total }
  }
  if (!best) return null
  const bars = Array.from({ length: Math.min(MAX_STRETCH, barCount - best.first) }, (_, i) => best!.first + i)
    .filter((bar) => (mistakes[bar] ?? 0) > 0)
  return [bars[0], bars[bars.length - 1]]
}

/** The mistakes counted while reading: add one to a bar, start again for a new play-through. */
export function useBarMistakes() {
  const [mistakes, setMistakes] = useState<BarMistakes>({})
  /** A mistake in a written bar. */
  const add = useCallback((bar: number) => setMistakes((current) => ({ ...current, [bar]: (current[bar] ?? 0) + 1 })), [])
  /** Forget them (a new play-through, another song). */
  const clear = useCallback(() => setMistakes({}), [])
  return { mistakes, add, clear }
}
