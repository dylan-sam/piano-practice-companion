import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CheckFilter } from './CheckFilter'
import { keyPrefersFlats, noteName } from '../music/chords'
import type { Tune } from '../music/songs'
import { getStyle } from '../styles'
import { categoryNames, inCategories } from '../library/playlistExport'
import { defaultHidden, FAVORITES_ID, inDefaultPlaylist, isFavorite, RECENT_ID, removeSong, showPlaylist, songsOf, toggleFavorite, useHiddenSongs, usePlaylists, useShownPlaylist, type Playlist } from '../library/playlists'
import { noteOpened, noteSearch, useRecentSongs } from '../library/recents'
import { isSearchBy, searchTunes, type SearchBy } from '../library/searchBy'
import { SongSearch } from './SongSearch'
import { listProgressions, searchSongs } from '../library/catalog'
import { chartProgressions, hasProgressions, patternFromLabel } from '../library/progressionMatch'
import { BANK_URL, type QuestionBank } from '../exercises/nameProgression'
import { SCORE_LIMIT, versionToOpen, type CatalogProgression, type ScoreGroup } from '../library/scoreSearch'
import { LibraryMenu, SONG_DRAG } from './LibraryMenu'
import { Icon } from './Icon'
import { difficultyOf, difficultyWhy, LEVELS } from '../music/difficulty'
import { byTitle, sortTunes, type SortBy } from '../library/sortTunes'

interface LibraryProps {
  tunes: Tune[]
  selectedId: string
  onSelect: (id: string) => void
  onLoadChoco?: (id: string) => Promise<void> // omitted: no ChoCo catalog search (the Lead Sheet Player)
  onImport?: () => void
  onNew?: () => void
  emptyText?: string // shown when there is no tune at all
  disabled?: boolean // while a chart is being edited
  categories?: boolean // shipped licks or exercises: their categories instead of playlists
  onTunesDeleted?: (ids: string[]) => void // songs deleted from the device (taken out of their last playlist)
  newLabel?: string // the New button's words (Exercises Sightreading: Build)
  panel?: ReactNode // a panel under the buttons (Exercises Sightreading: the exercise builder)
}

const CHOCO_COUNT = '28,000+' // songs of the ChoCo catalog (28,823 in its last build)
const LIMIT = 250 // long playlists are filtered by search rather than scrolled
const SEARCH_BY_KEY = 'eartraining:search-by' // what the search box searches, the same on every screen

/** What the search box searched last (the titles at first). */
function readSearchBy(): SearchBy {
  try {
    const by = localStorage.getItem(SEARCH_BY_KEY)
    return isSearchBy(by) ? by : 'title'
  } catch {
    return 'title'
  }
}
/**
 * What to say when the ChoCo catalog fails: the server not answering (a page instead of data, or
 * no connection) in plain words, any other error as it is.
 */
function catalogMessage(error: unknown): string {
  if (error instanceof SyntaxError || error instanceof TypeError) {
    return 'The ChoCo catalog could not be reached. Open the app with start.bat, which runs its server. The playlists above work without it.'
  }
  return String(error)
}
/** A song's difficulty, as its row shows it on hover: "Difficulty 53 of 100, Intermediate: mostly speed and chords". */
function difficultyTitle(tune: Tune): string {
  const difficulty = difficultyOf(tune.chart)
  return `Difficulty ${difficulty.points} of 100, ${LEVELS[difficulty.level - 1]}: mostly ${difficultyWhy(difficulty)}`
}

/**
 * The tune list: the list shown (the App Playlist: the songs shipped with the app and a search of
 * the ChoCo catalog; Favorites, Recently opened, or one of the person's playlists), the library
 * menu that chooses it and makes, renames and deletes playlists (ui/LibraryMenu.tsx), and a
 * progression filter. Each song has a star (Favorites) and can be dragged onto a playlist. Licks
 * and exercises (`categories`) are listed by category instead.
 */
export function Library({ tunes, selectedId, onSelect, onLoadChoco, onImport, onNew, emptyText, disabled, categories = false, onTunesDeleted, newLabel = 'New', panel }: LibraryProps) {
  const [query, setQuery] = useState('')
  const [scoreGroups, setScoreGroups] = useState<ScoreGroup[]>([])
  const [scoreError, setScoreError] = useState('')
  const [selectedVersions, setSelectedVersions] = useState<Record<string, string>>({})
  const [chosenCategories, setChosenCategories] = useState<string[]>([]) // none: every category
  const [catalog, setCatalog] = useState<CatalogProgression[]>([])
  const [chosen, setChosen] = useState<string[]>([]) // progressions a song must contain
  const [matchAll, setMatchAll] = useState(false) // any of the chosen progressions (or all of them)
  const [sortBy, setSortBy] = useState<SortBy>('list')
  const [searchBy, setSearchBy] = useState<SearchBy>(readSearchBy)
  const playlists = usePlaylists()
  const shownId = useShownPlaylist()
  const hidden = useHiddenSongs() // shipped and ChoCo songs deleted
  const recentIds = useRecentSongs()

  // The list shown: Recently opened, one of the person's playlists (Favorites too, empty before
  // its first song), or the default one (unless it is hidden: then their first)
  const noDefault = defaultHidden(hidden)
  const showRecent = !categories && shownId === RECENT_ID
  const noFavorites = !categories && shownId === FAVORITES_ID && !playlists.some((list) => list.id === FAVORITES_ID)
  const shown: Playlist | null = categories || showRecent || noFavorites ? null
    : playlists.find((list) => list.id === shownId) ?? (noDefault ? playlists[0] ?? null : null)
  const ownList = showRecent || noFavorites || !!shown // a list of the menu other than the App Playlist
  const showsNothing = !categories && !ownList && noDefault // the default playlist hidden, and no playlist of the person's
  const showCatalog = !categories && !ownList && !noDefault && !!onLoadChoco
  const menuId = showRecent ? RECENT_ID : noFavorites ? FAVORITES_ID : shown?.id ?? 'default'

  // A song opened is noted for Recently opened
  useEffect(() => {
    if (!categories && selectedId && tunes.some((tune) => tune.id === selectedId)) noteOpened(selectedId)
  }, [categories, selectedId, tunes])
  const searchesCatalog = showCatalog && searchBy === 'title'
  const shownGroups = useMemo(() => (searchesCatalog ? scoreGroups.filter((group) => !hidden.includes(`choco:${group.id}`)) : []),
    [searchesCatalog, scoreGroups, hidden])

  // The App Playlist's songs on this screen (the shipped ones by title), and those opened last
  const appSongs = useMemo(() => tunes.filter((tune) => tune.source === 'bundled' && inDefaultPlaylist(tune) && !hidden.includes(tune.id)).sort(byTitle),
    [tunes, hidden])
  const recentSongs = useMemo(() => {
    const byId = new Map(tunes.map((tune) => [tune.id, tune]))
    return recentIds.flatMap((id) => (hidden.includes(id) ? [] : byId.get(id) ?? []))
  }, [tunes, recentIds, hidden])

  // The songs of the list before the search and the progressions: a category's licks, a playlist's
  // songs in its order, the songs opened last, or the shipped songs by title
  const listed = useMemo(() => {
    if (categories) return inCategories(tunes, chosenCategories)
    if (showRecent) return recentSongs
    if (shown) return songsOf(shown, tunes)
    if (noDefault || noFavorites) return []
    return appSongs
  }, [categories, tunes, chosenCategories, showRecent, recentSongs, shown, noDefault, noFavorites, appSongs])

  // The progressions of each listed song, found once per list (progressionMatch.ts)
  const patterns = useMemo(() => catalog.flatMap((p) => patternFromLabel(p.id, p.label) ?? []), [catalog])
  // (just after the list is drawn: reading 1,500 songs takes a moment on a phone)
  const [songProgressions, setSongProgressions] = useState<Map<string, Set<string>>>(() => new Map())
  useEffect(() => {
    if (!patterns.length) return
    const timer = window.setTimeout(() => {
      setSongProgressions(new Map(tunes.map((tune) => [tune.id, chartProgressions(tune.chart, patterns)])))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [tunes, patterns])
  const offersProgressions = catalog.length > 0
  const progressionsChosen = useMemo(() => (offersProgressions ? chosen : []), [offersProgressions, chosen])

  // How many songs of the list hold each progression: the catalog's (when it is listed) and the listed songs'
  const progressionCounts = useMemo(() => {
    const counts = new Map(catalog.map((p) => [p.id, showCatalog ? p.unique_song_count : 0]))
    for (const tune of listed) {
      for (const id of songProgressions.get(tune.id) ?? []) counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return counts
  }, [catalog, showCatalog, listed, songProgressions])

  // The listed songs matching the chosen progressions and the search. A text search puts the
  // likeliest song first, unless Sort by asks for another order (or the list is by category)
  const matches = useMemo(() => {
    const kept = listed.filter((t) => hasProgressions(songProgressions.get(t.id) ?? new Set(), progressionsChosen, matchAll))
    const found = searchTunes(kept, searchBy, query)
    if (found.ranked && sortBy === 'list' && !categories) return found.tunes
    const inFound = new Set(found.tunes)
    return sortTunes(found.ranked ? kept.filter((t) => inFound.has(t)) : found.tunes, sortBy, categories)
  }, [listed, query, searchBy, songProgressions, progressionsChosen, matchAll, sortBy, categories])

  /** Change what the search searches, and keep it for the next visit. */
  const changeSearchBy = (by: SearchBy) => {
    setSearchBy(by)
    try { localStorage.setItem(SEARCH_BY_KEY, by) } catch { /* for this visit only */ }
  }

  /** Open a song of the list, the search that found it kept among the recent ones. */
  const open = (id: string) => {
    noteSearch({ by: searchBy, text: query })
    onSelect(id)
  }

  // Open one version of a score
  const openVersion = async (id: string) => {
    noteSearch({ by: searchBy, text: query })
    // Report a failed chart load in the library without losing the search.
    try {
      await onLoadChoco?.(id)
      setScoreError('')
    } catch (error) {
      setScoreError(catalogMessage(error))
    }
  }

  useEffect(() => {
    // Query grouped ChoCo titles with a short pause while the user is typing (a search by title only)
    if (!searchesCatalog) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void searchSongs(query, progressionsChosen, matchAll, controller.signal)
        .then((groups) => { setScoreGroups(groups); setScoreError('') })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) setScoreError(catalogMessage(error))
        })
    }, 180)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query, progressionsChosen, matchAll, searchesCatalog])

  useEffect(() => {
    // Load the progressions offered by the filter once (for the saved and shipped songs too)
    const controller = new AbortController()
    // Without the catalog (offline, no server), the progressions of Name the progression
    const bank = () => fetch(BANK_URL, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<QuestionBank> : null))
      .then((loaded) => loaded?.progressions.map(({ id, label, unique_song_count }) => ({ id, label, unique_song_count })) ?? [])
    void listProgressions(controller.signal)
      .then((list) => (list.length ? list : bank()))
      .catch(bank)
      .then(setCatalog)
      .catch(() => {
        // Without either list the filter is simply not offered
      })
    return () => controller.abort()
  }, [])

  const chosenLabels = catalog.filter((p) => chosen.includes(p.id)).map((p) => p.label.replaceAll(' – ', '–'))
  const categoryOptions = useMemo(() => {
    if (!categories) return []
    const counts = new Map<string, number>()
    for (const tune of tunes) counts.set(tune.playlist ?? '', (counts.get(tune.playlist ?? '') ?? 0) + 1)
    return categoryNames(tunes).map((name) => ({ id: name, label: name, count: counts.get(name) }))
  }, [categories, tunes])

  return (
    <nav className={categories ? 'library' : 'library library-has-menu'} aria-label="Songs" inert={disabled}>
      {!categories && <LibraryMenu tunes={tunes} shownId={menuId} appCount={appSongs.length} appHidden={noDefault}
        recentCount={recentSongs.length} onShow={showPlaylist} onTunesDeleted={onTunesDeleted} />}
      <div className="library-main">
      <div className="library-head">
        <h2 className="visually-hidden">{categories ? 'List' : 'Songs'}</h2>
        <span className="library-actions">
          {onNew && <button className="library-import" onClick={onNew}>
            {newLabel}
          </button>}
          {onImport && <button className="library-import" onClick={onImport}>
            Import
          </button>}
        </span>
      </div>

      {panel}

      {categories && categoryOptions.length > 1 && (
        <CheckFilter name="Categories" options={categoryOptions} chosen={chosenCategories} onChange={setChosenCategories} />
      )}

      {offersProgressions && (
        <CheckFilter
          name="Progressions"
          options={catalog.map((p) => ({ id: p.id, label: p.label, count: progressionCounts.get(p.id) ?? 0 }))}
          chosen={chosen}
          onChange={setChosen}
          before={
            <div className="check-filter-match" role="group" aria-label="Songs must contain">
              <button aria-pressed={matchAll} onClick={() => setMatchAll(true)}>All of them</button>
              <button aria-pressed={!matchAll} onClick={() => setMatchAll(false)}>Any of them</button>
            </div>
          }
          summary={
            <p className="library-more">
              Songs with {chosenLabels.join(matchAll ? ' and ' : ' or ')}. Search within them.
            </p>
          }
        />
      )}

      <select className="select library-sort" aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
        <option value="list">Sort by: {categories ? 'category' : showRecent ? 'last opened' : shown ? 'playlist order' : 'title'}</option>
        <option value="easy">Sort by: easiest first</option>
        <option value="hard">Sort by: hardest first</option>
      </select>

      <SongSearch by={searchBy} onBy={changeSearchBy} query={query} onQuery={setQuery} found={matches.length}
        placeholder={`Search ${matches.length}${searchesCatalog ? ` songs and ${CHOCO_COUNT} ChoCo charts` : categories ? '' : matches.length === 1 ? ' song' : ' songs'}`} />

      <ul className="library-list">
        {matches.slice(0, LIMIT).map((tune, i, list) => {
          // In categories, each starts under a bar with its name
          const group = categories && (i === 0 || list[i - 1].playlist !== tune.playlist) ? tune.playlist : ''
          return (
            <li key={tune.id} className={categories ? undefined : 'tune-row'}>
              {group && <div className="library-group">{group}</div>}
              <button
                className="tune"
                aria-current={tune.id === selectedId ? 'true' : undefined}
                onClick={() => open(tune.id)}
                draggable={!categories}
                onDragStart={categories ? undefined : (e) => {
                  e.dataTransfer.setData(SONG_DRAG, tune.id)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
              >
                <span className="tune-title">{tune.chart.title}</span>
                <span className="tune-meta">
                  <span className="tune-level" title={difficultyTitle(tune)} aria-label={difficultyTitle(tune)}>Lvl: {difficultyOf(tune.chart).points}</span>
                  {tune.chart.composer ? `${tune.chart.composer} · ` : ''}
                  {tune.chart.sourceStyle ?? getStyle(tune.chart.style).name} ·{' '}
                  {noteName(tune.chart.key, keyPrefersFlats(tune.chart.key))}
                  {tune.chart.minor ? '−' : ''}
                </span>
              </button>
              {!categories && <FavoriteStar tune={tune} favorite={isFavorite(playlists, tune)} />}
              {shown && shown.id !== FAVORITES_ID && <button className="tune-remove" aria-label={`Remove ${tune.chart.title} from ${shown.name}`}
                title={`Remove from ${shown.name}`}
                onClick={() => void removeSong(shown, tune).then((gone) => { if (gone.length) onTunesDeleted?.(gone) })}>×</button>}
            </li>
          )
        })}
      </ul>
      {matches.length > LIMIT && (
        <p className="library-more">{matches.length - LIMIT} more. Search to narrow the list.</p>
      )}
      {showCatalog && scoreError && <p className="library-more">{scoreError}</p>}
      {shownGroups.length > 0 && <h3 className="label">ChoCo chord charts <span className="library-count">{CHOCO_COUNT}</span></h3>}
      {shownGroups.length >= SCORE_LIMIT && (
        <p className="library-more">Showing the first {SCORE_LIMIT}. Type a title to narrow the list.</p>
      )}
      <ul className="library-list">
        {shownGroups.map((group) => (
          <li key={group.id} className="score-group">
            <button className="tune" onClick={() => void openVersion(versionToOpen(group, selectedVersions[group.id]))}>
              <span className="tune-title">{group.title}</span>
              <span className="tune-meta">{group.artist ? `${group.artist} · ` : ''}{group.corpus}</span>
            </button>
            {group.versions.length > 1 && (
              <select className="select score-versions" aria-label={`Version of ${group.title}`}
                value={versionToOpen(group, selectedVersions[group.id])} onChange={(event) => {
                  setSelectedVersions((selected) => ({ ...selected, [group.id]: event.target.value }))
                  void openVersion(event.target.value)
                }}>
                {group.versions.map((version) => (
                  <option key={version.id} value={version.id}>{version.corpus} · {version.id}</option>
                ))}
              </select>
            )}
          </li>
        ))}
      </ul>
      {matches.length === 0 && shownGroups.length === 0 && (
        <p className="library-more">{showsNothing
          ? 'No list to show. Make a playlist with +, or bring the App Playlist back with Restore all default songs on the main menu.'
          : noFavorites || (shown?.id === FAVORITES_ID && !shown.songs.length)
          ? 'No favorites yet. Press the star of a song to add it.'
          : showRecent && !recentSongs.length
          ? 'No song opened yet.'
          : shown && !shown.songs.length
          ? 'This playlist is empty. Drag songs onto it in the menu, or open a song and use Edit Song > Manage playlists.'
          : !tunes.length && emptyText ? emptyText : 'No songs match.'}</p>
      )}
      </div>
    </nav>
  )
}

/** The star of a song's row: puts the song in Favorites, or takes it out. */
function FavoriteStar({ tune, favorite }: { tune: Tune; favorite: boolean }) {
  const label = favorite ? `Remove ${tune.chart.title} from Favorites` : `Add ${tune.chart.title} to Favorites`
  return (
    <button className="tune-remove tune-star" aria-pressed={favorite} aria-label={label} title={label}
      onClick={() => void toggleFavorite(tune)}>
      <Icon name="star" />
    </button>
  )
}
