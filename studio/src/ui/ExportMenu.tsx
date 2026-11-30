// The Export menu of the players: "Export song as..." (a Piano Practice Companion link, a .json
// file, an iReal Pro link, MusicXML) and "Export playlist as..." (a playlist, the App Playlist
// included, as a list of links, a .json file, a list of iReal Pro links or a .zip of MusicXML
// scores). Each opens its formats in place of the two buttons, with a Back button. Links of one
// song are copied; everything else is downloaded. Import reads every one of these back.

import { useState, type ReactNode } from 'react'
import { playlistFile, songFile, songLink, type ExportFile, type SongFormat } from '../library/songExport'
import { DEFAULT_PLAYLIST_ID, DEFAULT_PLAYLIST_NAME, inDefaultPlaylist, songsOf, usePlaylists } from '../library/playlists'
import type { Chart } from '../music/chart'
import type { Tune } from '../music/songs'
import { useCopy, type CopyState } from './useCopy'
import { downloadBlob } from './useTrackDownload'

/** A format of a menu: its name and what it gives. */
interface FormatOption { format: SongFormat; name: string; desc: string }

// The formats of one song, in the menu's order
const SONG_FORMATS: FormatOption[] = [
  { format: 'link', name: 'Piano Practice Companion link', desc: 'Copied, to paste in a message: opens this song in the app (Import > PPC link export). Nothing is uploaded.' },
  { format: 'json', name: 'Piano Practice Companion .json file', desc: 'A file with the whole song, melody included (Import > PPC .json export).' },
  { format: 'ireal', name: 'iReal Pro link', desc: 'Copied: an irealb:// link that opens the chords in iReal Pro.' },
  { format: 'musicxml', name: 'MusicXML', desc: 'A score file for MuseScore, Finale, Sibelius or Dorico: the melody and the chord symbols.' },
]

// The formats of a playlist, in the menu's order
const PLAYLIST_FORMATS: FormatOption[] = [
  { format: 'link', name: 'List of Piano Practice Companion links (.txt)', desc: 'A text file, one link per song.' },
  { format: 'json', name: 'Piano Practice Companion .json file', desc: 'One file with every song of the playlist, under its name.' },
  { format: 'ireal', name: 'List of iReal Pro links (.txt)', desc: 'A text file, one irealb:// link per song.' },
  { format: 'musicxml', name: 'Archive of MusicXML files (.zip)', desc: 'One MusicXML score per song, in a .zip file.' },
]

/** Save a made file on the device. */
const save = (file: ExportFile) => downloadBlob(new Blob([file.data as BlobPart], { type: file.type }), file.name)

/** The word on a copy button: its name, or how the copy went. */
const copyWord = (name: string, state: CopyState) => (state === 'copied' ? 'Link copied' : state === 'failed' ? 'Copy failed' : name)

/** A format's button. */
function FormatButton({ option, name, busy, onClick }: { option: FormatOption; name?: string; busy?: boolean; onClick: () => void }) {
  return (
    <button className="share-option" disabled={busy} onClick={onClick}>
      <span className="share-name">{name ?? option.name}</span>
      <span className="share-desc">{option.desc}</span>
    </button>
  )
}

/** The formats of the song shown. */
function SongFormats({ chart, onDone }: { chart: Chart; onDone: () => void }) {
  const [linkState, copyLink] = useCopy()
  const [irealState, copyIreal] = useCopy()
  return (
    <>
      {SONG_FORMATS.map((option) => {
        const { format } = option
        if (format === 'link' || format === 'ireal') {
          const [state, copy] = format === 'link' ? [linkState, copyLink] : [irealState, copyIreal]
          return <FormatButton key={format} option={option} name={copyWord(option.name, state)} onClick={() => void copy(() => songLink(chart, format))} />
        }
        return <FormatButton key={format} option={option} onClick={() => { save(songFile(chart, format)); onDone() }} />
      })}
    </>
  )
}

/** The playlist to export (the App Playlist first) and its formats. */
function PlaylistFormats({ tunes, onDone }: { tunes: readonly Tune[]; onDone: () => void }) {
  const playlists = usePlaylists()
  const [chosen, setChosen] = useState(DEFAULT_PLAYLIST_ID)
  const [busy, setBusy] = useState(false)
  const lists = [{ id: DEFAULT_PLAYLIST_ID, name: DEFAULT_PLAYLIST_NAME, songs: tunes.filter(inDefaultPlaylist) },
    ...playlists.map((list) => ({ id: list.id, name: list.name, songs: songsOf(list, tunes) }))]
  const list = lists.find((item) => item.id === chosen) ?? lists[0]

  /** Make the playlist's file in a format and save it. */
  const download = async (format: SongFormat) => {
    setBusy(true)
    try {
      save(await playlistFile(list.name, list.songs.map((tune) => tune.chart), format))
      onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <label className="control export-choice">
        <span className="label">Playlist</span>
        <select className="select" value={list.id} onChange={(e) => setChosen(e.target.value)}>
          {lists.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.songs.length})</option>)}
        </select>
      </label>
      {PLAYLIST_FORMATS.map((option) => (
        <FormatButton key={option.format} option={option} busy={busy || !list.songs.length} onClick={() => void download(option.format)} />
      ))}
    </>
  )
}

/** The menu: the two Export buttons (and the screen's other downloads, `children`), or the formats of the one chosen. */
export function ExportMenu({ chart, tunes, onDone, children }: { chart: Chart; tunes: readonly Tune[]; onDone: () => void; children?: ReactNode }) {
  const [view, setView] = useState<'menu' | 'song' | 'playlist'>('menu')
  if (view === 'menu') {
    return (
      <div className="export-menu">
        <button className="share-option" aria-haspopup="true" onClick={() => setView('song')}>
          <span className="share-name">Export song as...</span>
          <span className="share-desc">{chart.title}: a link, a .json file, an iReal Pro link or MusicXML.</span>
        </button>
        <button className="share-option" aria-haspopup="true" onClick={() => setView('playlist')}>
          <span className="share-name">Export playlist as...</span>
          <span className="share-desc">A whole playlist, the App Playlist too: links, a .json file or MusicXML files.</span>
        </button>
        {children}
      </div>
    )
  }
  return (
    <div className="export-menu" role="group" aria-label={view === 'song' ? 'Export song as' : 'Export playlist as'}>
      <div className="export-head">
        <button className="button export-back" onClick={() => setView('menu')}>Back</button>
        <span className="share-group">{view === 'song' ? `Export ${chart.title} as...` : 'Export playlist as...'}</span>
      </div>
      {view === 'song' ? <SongFormats chart={chart} onDone={onDone} /> : <PlaylistFormats tunes={tunes} onDone={onDone} />}
    </div>
  )
}
