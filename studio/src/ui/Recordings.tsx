// The Recordings menu (the Rec button, the bar's first: before Chords, or before Scoring or Practice; the players, the sightreaders and Free Improvisation, with a
// song on the stand): Start recording closes the menu and starts the band from its beginning with
// a take recording (useRecordings.ts); Stop, Pause or the song's end keeps it. Each take is listed
// with Listen (played as an MP3 made from it: Pause and From the start while it plays), Rename,
// Delete and Download (MIDI, MP3 or WAV of the song as it was played: the band and the keys).

import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { useRecordings } from '../audio/useRecordings'
import { takeMidi, takeMix } from '../audio/recordingExport'
import { clock, useListening } from './useTakeListening'
import { TakeListen, TakeListenState } from './TakeListen'
import { safeFileName } from '../engine/exportTrack'
import type { Recording } from '../library/recordings'
import { Icon } from './Icon'
import { Popover } from './Popover'
import { RenameField } from './RenameField'
import { TrackDownloads, type TrackTexts } from './TrackDownload'
import { useTrackDownload, type TrackSource } from './useTrackDownload'

const TAKE_TEXTS: TrackTexts = {
  heading: 'This take, as it was played',
  midi: 'The band and your keys (a track of their own) at the tempo they were played, to open in a music program.',
  note: 'The band as it played, your keys on the piano, with the mixer as it was.',
}

/** The files of a take. */
function takeSource(recording: Recording): TrackSource {
  return { midi: () => takeMidi(recording.take), mix: () => takeMix(recording.take), filename: (extension) => `${safeFileName(recording.name)}.${extension}` }
}

/** The Recordings button and its menu. `canRecord`: a song is on the stand and the band is ready. */
export function Recordings({ recordings, canRecord }: { recordings: ReturnType<typeof useRecordings>; canRecord: boolean }) {
  const { state, elapsed, lowStorage, start, stop } = recordings
  const download = useTrackDownload() // kept here, so a render goes on while the menu is closed
  const listening = useListening()
  const { bind, ended } = listening
  const [renaming, setRenaming] = useState('')
  const [deleting, setDeleting] = useState('')
  const [exporting, setExporting] = useState('')
  const recordingNow = state === 'recording'

  return (
    <>
    {createPortal(<audio ref={bind} onEnded={ended} hidden />, document.body)}
    <Popover id="recordings" className="recordings" active={state !== 'idle'}
      title="Recordings"
      label={<><span aria-hidden="true">Rec</span><span className={recordingNow ? 'record-dot record-dot-on' : 'record-dot'} aria-hidden="true" /><span className="visually-hidden">Recordings</span>{recordingNow ? ` ${clock(elapsed)}` : ''}</>}>
      {(close) => (
        <div className="recordings-panel">
          {state === 'idle'
            ? <button className="button button-primary" disabled={!canRecord} onClick={() => { close(); start() }}>
              <Icon name="record" />Start recording
            </button>
            : <div className="recordings-now" role="status">
              <span>{state === 'armed' ? 'Recording starts with the band…' : `Recording: ${clock(elapsed)}`}</span>
              <button className="button" onClick={stop}>Stop recording</button>
            </div>}
          <p className="recordings-hint">The band starts from the beginning with your keys recorded. Stop, Pause or the end of the song keeps the take.</p>
          {lowStorage && <p className="recordings-low" role="alert">This device is running low on storage room: download the takes you want to keep, and delete some, so new ones can be kept.</p>}
          {recordings.recordings.length === 0
            ? <p className="recordings-hint">No recording yet.</p>
            : <ul className="recordings-list">
              {recordings.recordings.map((recording) => {
                return (
                  <li key={recording.id}>
                    {renaming === recording.id
                      ? <RenameField name={recording.name} onRename={(name) => recordings.rename(recording.id, name)} onDone={() => setRenaming('')} />
                      : <div className="recording-row">
                        <span className="recording-name">
                          <span>{recording.name}</span>
                          <small>{clock(recording.seconds)} · {new Date(recording.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small>
                        </span>
                        <TakeListen recording={recording} listening={listening} />
                        <button className="tune-remove tune-rename" aria-label={`Rename ${recording.name}`} title="Rename"
                          onClick={() => { setDeleting(''); setRenaming(recording.id) }}><Icon name="pencil" /></button>
                        <button className="tune-remove" aria-label={`Delete ${recording.name}`} title="Delete" aria-expanded={deleting === recording.id}
                          onClick={() => { setRenaming(''); setDeleting(deleting === recording.id ? '' : recording.id) }}><Icon name="trash" /></button>
                        <button className="tune-remove" aria-label={`Download ${recording.name}`} title="Download" aria-expanded={exporting === recording.id}
                          onClick={() => setExporting(exporting === recording.id ? '' : recording.id)}><Icon name="download" /></button>
                      </div>}
                    <TakeListenState recording={recording} listening={listening} />
                    {deleting === recording.id && <div className="recording-delete">
                      <span>Delete {recording.name}? This cannot be undone.</span>
                      <button className="button" onClick={() => { listening.forget(recording.id); setDeleting(''); void recordings.remove(recording.id) }}>Delete</button>
                      <button className="button" onClick={() => setDeleting('')}>Cancel</button>
                    </div>}
                    {exporting === recording.id && <div className="share-panel recording-export">
                      <TrackDownloads download={download} source={takeSource(recording)} texts={TAKE_TEXTS} />
                    </div>}
                  </li>
                )
              })}
            </ul>}
        </div>
      )}
    </Popover>
    </>
  )
}
