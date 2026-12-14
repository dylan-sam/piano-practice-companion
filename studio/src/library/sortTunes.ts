// The order of a song list (Sort by, under Progressions in the song lists): as it comes, or by
// difficulty (music/difficulty.ts).

import type { Tune } from '../music/songs'
import { difficultyOf } from '../music/difficulty'

// Titles in alphabetical order, their numbers in number order ("Blues 2" before "Blues 10")
export const byTitle = (a: Tune, b: Tune) => a.chart.title.localeCompare(b.chart.title, undefined, { numeric: true })

/** How the list is ordered: as it comes (by title, the playlist's order, by category), or by difficulty. */
export type SortBy = 'list' | 'easy' | 'hard'

/**
 * The songs in the order asked: by difficulty (music/difficulty.ts), easiest or hardest first, the
 * titles breaking ties; licks and exercises stay under their category, sorted inside it.
 */
export function sortTunes(tunes: Tune[], sortBy: SortBy, categories: boolean): Tune[] {
  if (sortBy === 'list') return tunes
  const sign = sortBy === 'easy' ? 1 : -1
  const order = categories ? new Map([...new Set(tunes.map((tune) => tune.playlist ?? ''))].map((name, i) => [name, i])) : null
  return [...tunes].sort((a, b) =>
    (order ? order.get(a.playlist ?? '')! - order.get(b.playlist ?? '')! : 0) ||
    sign * (difficultyOf(a.chart).points - difficultyOf(b.chart).points) || byTitle(a, b))
}

