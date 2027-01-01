// What the search box of the song lists searches (Search by, under Sort by): the titles (with
// their composers), the composers, the styles (as each row shows it) or the chords
// (chordSearch.ts). The text searches are forgiving (textSearch.ts) and put the likeliest song first.

import type { Tune } from '../music/songs'
import { getStyle } from '../styles'
import { hasChords, readChordQuery } from './chordSearch'
import { searchScore } from './textSearch'

/** What the search box searches. */
export type SearchBy = 'title' | 'composer' | 'style' | 'chords'

/** The choices of Search by, in their order. */
export const SEARCH_BY: readonly { id: SearchBy; label: string }[] = [
  { id: 'title', label: 'title' },
  { id: 'composer', label: 'composer' },
  { id: 'style', label: 'style' },
  { id: 'chords', label: 'chords' },
]

/** Whether a stored value is a choice of Search by. */
export const isSearchBy = (value: unknown): value is SearchBy => SEARCH_BY.some((choice) => choice.id === value)

/** The text of a song a text search reads (a title search reads the composer too: "jobim wave"). */
function fieldOf(tune: Tune, by: Exclude<SearchBy, 'chords'>): string {
  if (by === 'composer') return tune.chart.composer ?? ''
  if (by === 'style') return tune.chart.sourceStyle ?? getStyle(tune.chart.style).name
  return `${tune.chart.title} ${tune.chart.composer ?? ''}`
}

/**
 * The songs a search keeps, and whether they are ranked (the likeliest first). A text search keeps
 * the songs it finds, best first. A search by chords keeps those holding the chords in any key, in
 * the list's order, once two chords are read. An empty search keeps them all.
 */
export function searchTunes(tunes: readonly Tune[], by: SearchBy, query: string): { tunes: Tune[]; ranked: boolean } {
  if (!query.trim()) return { tunes: [...tunes], ranked: false }
  if (by === 'chords') {
    const { chords } = readChordQuery(query)
    return { tunes: chords.length < 2 ? [...tunes] : tunes.filter((tune) => hasChords(tune.chart, chords)), ranked: false }
  }
  const scored = tunes.map((tune) => ({ tune, score: searchScore(query, fieldOf(tune, by)) })).filter(({ score }) => score > 0)
  return { tunes: scored.sort((a, b) => b.score - a.score).map(({ tune }) => tune), ranked: true }
}
