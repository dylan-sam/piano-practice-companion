// The library menu: every list of songs one click away, with its number of songs. The App
// Playlist, Favorites, Recently opened, then the person's playlists, with + to make one. The list
// shown has its pencil and its trash. A song dragged from the list onto Favorites or a playlist is
// added to it. On wide screens it is a column of its own beside the songs, which its arrow
// reduces to a narrow bar of icons at the side; on narrower ones it folds above them, behind a
// button that names the list shown.

import { useState, type ReactNode } from 'react'
import {
  DEFAULT_PLAYLIST_ID, DEFAULT_PLAYLIST_NAME, deletePlaylist, dropSongs, FAVORITES_ID, FAVORITES_NAME, hideDefaultPlaylist,
  RECENT_ID, renamePlaylist, songsOf, usePlaylists, type Playlist, type PlaylistSongs,
} from '../library/playlists'
import type { Tune } from '../music/songs'
import { Icon, type IconName } from './Icon'
import { DeleteChoices, NewPlaylist } from './PlaylistPanel'
import { RenameField } from './RenameField'

/** The type of the songs dragged from the list (their ids, one per line). */
export const SONG_DRAG = 'application/x-eartraining-songs'
const OPEN_KEY = 'eartraining:library-menu-open' // whether the menu is unfolded on narrower screens
const REDUCED_KEY = 'eartraining:library-menu-reduced' // whether the menu is a bar of icons on wide screens

/** Whether a setting of the menu was left on (off at first). */
function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) === 'true' } catch { return false }
}

/** Keep a setting of the menu for the next visit. */
function keepFlag(key: string, on: boolean): void {
  try { localStorage.setItem(key, String(on)) } catch { /* for this visit only */ }
}

/** One list of the menu: its button (a drop target when `onDrop` is given) and, when shown, its own actions. */
function Item({ icon, label, count, current, onClick, onDrop, children }: {
  icon: IconName
  label: string
  count: number
  current: boolean
  onClick: () => void
  onDrop?: (ids: string[]) => void
  children?: ReactNode
}) {
  const [over, setOver] = useState(false)
  return (
    <li className="library-menu-item">
      <button className={over ? 'library-menu-button library-menu-over' : 'library-menu-button'}
        aria-current={current ? 'true' : undefined} onClick={onClick} title={label}
        onDragOver={onDrop && ((e) => {
          if (!e.dataTransfer.types.includes(SONG_DRAG)) return
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
          setOver(true)
        })}
        onDragLeave={onDrop && (() => setOver(false))}
        onDrop={onDrop && ((e) => {
          e.preventDefault()
          setOver(false)
          const ids = e.dataTransfer.getData(SONG_DRAG)
          if (ids) onDrop(ids.split('\n'))
        })}>
        <Icon name={icon} />
        <span className="library-menu-label">{label}</span>
        <span className="library-menu-count">{count.toLocaleString('en-US')}</span>
      </button>
      {children}
    </li>
  )
}

/**
 * The menu. `shownId` is the list shown (DEFAULT_PLAYLIST_ID, RECENT_ID or a playlist's id),
 * `appCount` and `recentCount` the songs of the App Playlist and Recently opened on this screen;
 * `appHidden` when the App Playlist was deleted (hidden).
 */
export function LibraryMenu({ tunes, shownId, appCount, appHidden, recentCount, onShow, onTunesDeleted }: {
  tunes: Tune[]
  shownId: string
  appCount: number
  appHidden: boolean
  recentCount: number
  onShow: (id: string) => void
  onTunesDeleted?: (ids: string[]) => void
}) {
  const playlists = usePlaylists()
  const [open, setOpen] = useState(() => readFlag(OPEN_KEY))
  const [reduced, setReduced] = useState(() => readFlag(REDUCED_KEY))
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState('') // the playlist whose name is being edited
  const [deleting, setDeleting] = useState('') // the playlist whose trash was pressed: what about its songs?
  const favorites = playlists.find((list) => list.id === FAVORITES_ID)
  const own = playlists.filter((list) => list.id !== FAVORITES_ID)
  const shownName = shownId === RECENT_ID ? 'Recently opened' : shownId === DEFAULT_PLAYLIST_ID ? DEFAULT_PLAYLIST_NAME
    : playlists.find((list) => list.id === shownId)?.name ?? DEFAULT_PLAYLIST_NAME

  /** Fold or unfold the menu, and keep it so. */
  const toggle = () => {
    setOpen(!open)
    keepFlag(OPEN_KEY, !open)
  }

  /** Reduce the menu to a bar of icons at the side, or show it whole again (wide screens). */
  const reduce = () => {
    setReduced(!reduced)
    keepFlag(REDUCED_KEY, !reduced)
  }

  /** Show a list, the edits of another one closed. */
  const show = (id: string) => {
    setRenaming('')
    setDeleting('')
    onShow(id)
  }

  /** Delete a playlist, with all its songs, those in no other playlist, or none. */
  const remove = async (list: Playlist, songs: PlaylistSongs) => {
    setDeleting('')
    const gone = await deletePlaylist(list.id, tunes, songs)
    if (gone.length) onTunesDeleted?.(gone)
    if (shownId === list.id) onShow(DEFAULT_PLAYLIST_ID)
  }

  /** Add the songs dropped on a list. */
  const drop = (id: string) => (ids: string[]) => void dropSongs(id, ids, tunes)

  return (
    <section className={reduced ? 'library-menu library-menu-reduced' : 'library-menu'} aria-label="Lists">
      <button className="library-menu-reduce" aria-label={reduced ? 'Show the lists' : 'Reduce the lists'}
        title={reduced ? 'Show the lists' : 'Reduce the lists to the side'} aria-expanded={!reduced} onClick={reduce}>
        <span aria-hidden="true">{reduced ? '»' : '«'}</span>
      </button>
      <button className="library-menu-toggle" aria-expanded={open} aria-label={`Lists: ${shownName}`} onClick={toggle}>
        <Icon name="list" />
        <span className="library-menu-label">{shownName}</span>
        <span className="library-menu-fold" aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      <div className="library-menu-body" hidden={!open}>
        <ul className="library-menu-list">
          {!appHidden && <Item icon="play" label={DEFAULT_PLAYLIST_NAME} count={appCount}
            current={shownId === DEFAULT_PLAYLIST_ID} onClick={() => show(DEFAULT_PLAYLIST_ID)}>
            {shownId === DEFAULT_PLAYLIST_ID && <span className="library-menu-actions">
              <button className="tune-remove" aria-label={`Delete ${DEFAULT_PLAYLIST_NAME}`} title={`Delete ${DEFAULT_PLAYLIST_NAME} (it is only hidden)`}
                onClick={() => { if (window.confirm(`Delete the ${DEFAULT_PLAYLIST_NAME}? Its songs are only hidden. The lessons and exercises still use them, and Restore all default songs (main menu) brings it back.`)) hideDefaultPlaylist() }}>
                <Icon name="trash" />
              </button>
            </span>}
          </Item>}
          <Item icon="star" label={FAVORITES_NAME} count={favorites ? songsOf(favorites, tunes).length : 0}
            current={shownId === FAVORITES_ID} onClick={() => show(FAVORITES_ID)} onDrop={drop(FAVORITES_ID)} />
          <Item icon="clock" label="Recently opened" count={recentCount}
            current={shownId === RECENT_ID} onClick={() => show(RECENT_ID)} />
        </ul>
        <div className="library-menu-head">
          <span>Playlists</span>
          <button className="tune-remove tune-rename" aria-label="New playlist" title="New playlist" aria-expanded={creating}
            onClick={() => setCreating(!creating)}>
            <Icon name="plus" />
          </button>
        </div>
        {creating && <NewPlaylist song={null} onMade={(list) => { setCreating(false); show(list.id) }} />}
        <ul className="library-menu-list">
          {own.map((list) => renaming === list.id
            ? <li key={list.id} className="library-menu-item">
              <RenameField name={list.name} onRename={(name) => renamePlaylist(list.id, name)} onDone={() => setRenaming('')} />
            </li>
            : <Item key={list.id} icon="list" label={list.name} count={songsOf(list, tunes).length}
              current={shownId === list.id} onClick={() => show(list.id)} onDrop={drop(list.id)}>
              {shownId === list.id && <span className="library-menu-actions">
                <button className="tune-remove tune-rename" aria-label={`Rename ${list.name}`} title={`Rename ${list.name}`}
                  onClick={() => { setDeleting(''); setRenaming(list.id) }}>
                  <Icon name="pencil" />
                </button>
                <button className="tune-remove" aria-label={`Delete ${list.name}`} title={`Delete ${list.name}`} aria-expanded={deleting === list.id}
                  onClick={() => setDeleting(deleting === list.id ? '' : list.id)}>
                  <Icon name="trash" />
                </button>
              </span>}
              {deleting === list.id && <DeleteChoices list={list} tunes={tunes} onChoose={(songs) => void remove(list, songs)} onCancel={() => setDeleting('')} />}
            </Item>)}
        </ul>
        {!own.length && !creating && <p className="library-more">Make a playlist with +, then drag songs onto it.</p>}
      </div>
    </section>
  )
}
