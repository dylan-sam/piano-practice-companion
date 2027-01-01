// The parts of the playlists shared by the library menu (ui/LibraryMenu.tsx: make a playlist,
// delete one with all its songs, only those in no other playlist, or none) and the Manage playlists
// dialog of Edit Song (tick the playlists the song is in, or make one with it).

import { useState } from 'react'
import {
  createPlaylist, songsToDelete, togglePlaylist, usePlaylists, type Playlist, type PlaylistSongs,
} from '../library/playlists'
import type { Tune } from '../music/songs'

/** The box ticking a song in a playlist. */
function Tick({ list, song, onDeleted }: { list: Playlist; song: Tune | null; onDeleted?: (ids: string[]) => void }) {
  return (
    <input type="checkbox" className="playlist-check" disabled={!song} checked={!!song && list.songs.includes(song.id)}
      aria-label={song ? `${song.chart.title} in ${list.name}` : list.name}
      onChange={() => { if (song) void togglePlaylist(list, song).then((gone) => { if (gone.length) onDeleted?.(gone) }) }} />
  )
}

/** Make a playlist, with a song in it when one is given. */
export function NewPlaylist({ song, onMade }: { song: Tune | null; onMade?: (list: Playlist) => void }) {
  const [name, setName] = useState('')
  return (
    <form className="playlist-new" onSubmit={(e) => {
      e.preventDefault()
      setName('') // cleared at once, ready for another name
      void createPlaylist(name, song ? [song] : []).then((list) => onMade?.(list))
    }}>
      <input className="library-search" value={name} placeholder="New playlist name" aria-label="New playlist name"
        onChange={(e) => setName(e.target.value)} />
      <button className="button" type="submit" disabled={!name.trim()}>Create</button>
    </form>
  )
}

/** The person's playlists with a box each for the song (Edit Song's Manage playlists). */
export function PlaylistTicks({ song, onDeleted }: { song: Tune; onDeleted?: (ids: string[]) => void }) {
  const playlists = usePlaylists()
  return (
    <>
      {playlists.length
        ? <ul className="playlist-list playlist-ticks">
          {playlists.map((list) => (
            <li key={list.id}>
              <Tick list={list} song={song} onDeleted={onDeleted} />
              <span className="playlist-name">{list.name}</span>
            </li>
          ))}
        </ul>
        : <p className="dialog-text">You have no playlist yet: make one below.</p>}
      <NewPlaylist song={song} />
    </>
  )
}

/** What to do with a deleted playlist's songs: delete all of them, only those in no other playlist, or none. */
export function DeleteChoices({ list, tunes, onChoose, onCancel }: {
  list: Playlist
  tunes: Tune[]
  onChoose: (songs: PlaylistSongs) => void
  onCancel: () => void
}) {
  const { all, only } = songsToDelete(list.id, tunes)
  const songs = (n: number) => `${n} song${n === 1 ? '' : 's'}`
  return (
    <div className="playlist-delete" role="group" aria-label={`Delete ${list.name}`}>
      <span>Delete {list.name} and:</span>
      <button className="library-remove library-remove-confirm" disabled={!all.length} onClick={() => onChoose('all')}>its {songs(all.length)}</button>
      <button className="library-remove library-remove-confirm" disabled={!only.length} onClick={() => onChoose('only')}>
        the {songs(only.length)} in no other playlist
      </button>
      <button className="library-remove" onClick={() => onChoose('none')}>none of its songs</button>
      <button className="library-import" onClick={onCancel}>Cancel</button>
    </div>
  )
}
