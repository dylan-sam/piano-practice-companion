// The Recordings menu (the Rec button, the bar's first: before Chords, or before Scoring or Practice; the players, the sightreaders and Free Improvisation, with a
// song on the stand): Start recording closes the menu and starts the band from its beginning with
// a take recording (useRecordings.ts); Stop, Pause or the song's end keeps it. Each take is listed
// with Listen (played as an MP3 made from it: Pause and From the start while it plays), Rename,
// Delete and Download (MIDI, MP3 or WAV of the song as it was played: the band and the keys).

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { useRecordings } from '../audio/useRecordings'
import { takeMidi, takeMix } from '../audio/recordingExport'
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

/** A length in seconds as minutes and seconds: 1:05. */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** The files of a take. */
function takeSource(recording: Recording): TrackSource {
  return { midi: () => takeMidi(recording.take), mix: () => takeMix(recording.take), filename: (extension) => `${safeFileName(recording.name)}.${extension}` }
}

/** Listening to takes: one at a time, each made into an MP3 once (kept for the visit), in an <audio> element kept outside the bar. */
function useListening() {
  const audio = useRef<HTMLAudioElement | null>(null) // the <audio> element the menu's button draws
  const urls = useRef(new Map<string, string>())
  const [current, setCurrent] = useState<{ id: string; playing: boolean; making: number | null; error?: string } | null>(null)
  // Let go of the files when the screen closes
  useEffect(() => {
    const made = urls.current
    return () => { for (const url of made.values()) URL.revokeObjectURL(url) }
  }, [])

  /** Play a take (made into an MP3 first), or go on with it where it was paused. */
  const play = async (recording: Recording) => {
    if (current?.id === recording.id && audio.current && !current.making) {
      void audio.current.play()
      setCurrent({ ...current, playing: true })
      return
    }
    audio.current?.pause()
    let url = urls.current.get(recording.id)
    if (!url) {
      setCurrent({ id: recording.id, playing: false, making: 0 })
      try {
        const { renderAudio } = await import('../audio/exportAudio')
        const blob = await renderAudio(takeMidi(recording.take), takeMix(recording.take), 'mp3',
          (progress) => setCurrent((now) => (now?.id === recording.id ? { ...now, making: progress } : now)))
        url = URL.createObjectURL(blob)
        urls.current.set(recording.id, url)
      } catch (error) {
        setCurrent({ id: recording.id, playing: false, making: null, error: error instanceof Error ? error.message : String(error) })
        return
      }
    }
    const element = audio.current
    if (!element) return
    element.src = url
    void element.play()
    setCurrent({ id: recording.id, playing: true, making: null })
  }

  /** Pause the take playing. */
  const pause = () => {
    audio.current?.pause()
    setCurrent((now) => (now ? { ...now, playing: false } : now))
  }

  /** Play the take from its start. */
  const fromStart = () => {
    if (!audio.current) return
    audio.current.currentTime = 0
    void audio.current.play()
    setCurrent((now) => (now ? { ...now, playing: true } : now))
  }

  /** Stop and forget a take's sound (it is deleted). */
  const forget = (id: string) => {
    if (current?.id === id) {
      audio.current?.pause()
      setCurrent(null)
    }
    const url = urls.current.get(id)
    if (url) URL.revokeObjectURL(url)
    urls.current.delete(id)
  }

  /** The take came to its end. */
  const ended = () => setCurrent((now) => (now ? { ...now, playing: false } : now))

  /** Keep the <audio> element drawn (a ref callback). */
  const bind = useCallback((element: HTMLAudioElement | null) => { audio.current = element }, [])

  return { bind, current, play, pause, fromStart, forget, ended }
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
                const heard = listening.current?.id === recording.id ? listening.current : null
                return (
                  <li key={recording.id}>
                    {renaming === recording.id
                      ? <RenameField name={recording.name} onRename={(name) => recordings.rename(recording.id, name)} onDone={() => setRenaming('')} />
                      : <div className="recording-row">
                        <span className="recording-name">
                          <span>{recording.name}</span>
                          <small>{clock(recording.seconds)} · {new Date(recording.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small>
                        </span>
                        {heard?.playing
                          ? <>
                            <button className="tune-remove" aria-label={`Pause ${recording.name}`} title="Pause" onClick={listening.pause}><Icon name="pause" /></button>
                            <button className="tune-remove" aria-label={`Play ${recording.name} from the start`} title="From the start" onClick={listening.fromStart}><Icon name="rewind" /></button>
                          </>
                          : <button className="tune-remove" aria-label={`Listen to ${recording.name}`} title="Listen" disabled={heard?.making !== undefined && heard?.making !== null}
                            onClick={() => void listening.play(recording)}><Icon name="start" /></button>}
                        <button className="tune-remove tune-rename" aria-label={`Rename ${recording.name}`} title="Rename"
                          onClick={() => { setDeleting(''); setRenaming(recording.id) }}><Icon name="pencil" /></button>
                        <button className="tune-remove" aria-label={`Delete ${recording.name}`} title="Delete" aria-expanded={deleting === recording.id}
                          onClick={() => { setRenaming(''); setDeleting(deleting === recording.id ? '' : recording.id) }}><Icon name="trash" /></button>
                        <button className="tune-remove" aria-label={`Download ${recording.name}`} title="Download" aria-expanded={exporting === recording.id}
                          onClick={() => setExporting(exporting === recording.id ? '' : recording.id)}><Icon name="download" /></button>
                      </div>}
                    {heard && heard.making !== null && <progress className="recording-making" max={1} value={heard.making} aria-label={`Making ${recording.name} to listen`} />}
                    {heard?.error && <p className="track-error" role="alert">Could not play it: {heard.error}</p>}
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
