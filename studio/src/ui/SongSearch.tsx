// The search of a song list: Search by (title, composer, style or chords), the search box, the
// searches made last (shown while the box is empty and has the focus), and for chords the chords
// read as symbols with the number of songs found, or examples to try before anything is typed.

import { useState } from 'react'
import { CHORD_EXAMPLES, readChordQuery } from '../library/chordSearch'
import { noteSearch, useRecentSearches } from '../library/recents'
import { SEARCH_BY, type SearchBy } from '../library/searchBy'

/** Say "1 song" or "12 songs". */
const songs = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'song' : 'songs'}`

/**
 * The search. `placeholder` is the box's text for a text search, `found` the number of songs the
 * search keeps (for the chords' count).
 */
export function SongSearch({ by, onBy, query, onQuery, placeholder, found }: {
  by: SearchBy
  onBy: (by: SearchBy) => void
  query: string
  onQuery: (query: string) => void
  placeholder: string
  found: number
}) {
  const recent = useRecentSearches()
  const [focused, setFocused] = useState(false)
  const chords = by === 'chords' ? readChordQuery(query) : null
  const showRecent = focused && !query && recent.length > 0

  return (
    <div className="song-search">
      <select className="select library-sort" aria-label="Search by" value={by} onChange={(e) => onBy(e.target.value as SearchBy)}>
        {SEARCH_BY.map((choice) => <option key={choice.id} value={choice.id}>Search by: {choice.label}</option>)}
      </select>
      <input
        className="library-search"
        type="search"
        placeholder={by === 'chords' ? 'Chords, like ii V I or Dm7 G7' : placeholder}
        aria-label="Search songs"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => { if (e.key === 'Enter') noteSearch({ by, text: query }) }}
      />
      {showRecent && (
        <div className="song-search-recent" role="group" aria-label="Recent searches">
          <span className="song-search-note">Recent searches</span>
          {recent.map((search) => (
            <button key={`${search.by}:${search.text}`} className="song-search-chip"
              // Keep the focus in the box, so the list does not close before the click
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onBy(search.by); onQuery(search.text) }}>
              {search.text}{search.by !== 'title' && <span className="song-search-by"> · {search.by}</span>}
            </button>
          ))}
        </div>
      )}
      {chords && !showRecent && (
        <div className="song-search-chords" aria-live="polite">
          {!query.trim()
            ? <>
              <span className="song-search-note">Chords in any key, as roman numerals or chord symbols. Try</span>
              {CHORD_EXAMPLES.map((example) => (
                <button key={example} className="song-search-chip" onClick={() => onQuery(example)}>{example}</button>
              ))}
            </>
            : <>
              <span className="song-search-read" aria-label="Chords read">
                {chords.chords.map((chord, i) => <span key={i} className="song-search-chord">{chord.label}</span>)}
                {chords.unknown.map((word, i) => <span key={`?${i}`} className="song-search-chord song-search-unknown" title="Not read as a chord">{word}?</span>)}
              </span>
              <span className="song-search-note">{chords.chords.length < 2 ? 'Type two chords or more.' : `${songs(found)} found.`}</span>
            </>}
        </div>
      )}
    </div>
  )
}
