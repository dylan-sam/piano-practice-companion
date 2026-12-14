// The Recordings menu's state for a screen (ui/Recordings.tsx): its take recorder fixed on the
// screen's player, the recordings kept (recordings.ts), the time of the take in progress, and
// whether the device runs low on room.

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { addRecording, deleteRecording, keepStorage, listRecordings, renameRecording, storageRoom, type Recording } from '../library/recordings'
import { reportError } from '../errorReports'
import type { Player } from './player'
import { TakeRecorder, type Take, type TakeState } from './takeRecorder'

/**
 * The recorder of a screen: `song` names its takes, `screen` says where they were made; Start
 * recording arms the recorder, then `startBand` starts the band from its beginning.
 */
export function useRecordings(playerRef: RefObject<Player | null>, song: string, screen: string, startBand: () => void) {
  const [recordings, setRecordings] = useState<Recording[]>([])
  const [state, setState] = useState<TakeState>('idle')
  const [elapsed, setElapsed] = useState(0) // seconds of the take in progress
  const [lowStorage, setLowStorage] = useState(false)
  const songRef = useRef(song)
  useEffect(() => { songRef.current = song }, [song])

  /** Read the recordings and the room left again. */
  const refresh = useCallback(async () => {
    setRecordings(await listRecordings())
    setLowStorage(!!(await storageRoom())?.low)
  }, [])

  /** Keep a finished take (asking the browser to keep the app's data), then list it. */
  const keep = useCallback(async (take: Take) => {
    try {
      const { takeSeconds } = await import('./recordingExport')
      await addRecording(take, songRef.current || 'Untitled', screen, takeSeconds(take))
      void keepStorage()
      await refresh()
    } catch (error) {
      reportError(error, 'recording')
    }
  }, [screen, refresh])

  const recorderRef = useRef<TakeRecorder | null>(null)
  recorderRef.current ??= new TakeRecorder((take) => void keep(take), () => setState(recorderRef.current!.state))
  // The player is made once the screen is ready: the recorder is fixed on it each time
  useEffect(() => {
    if (playerRef.current) playerRef.current.recorder = recorderRef.current
  })
  useEffect(() => {
    void listRecordings().then(setRecordings)
    void storageRoom().then((room) => setLowStorage(!!room?.low))
  }, [])

  // The time of the take in progress
  useEffect(() => {
    if (state !== 'recording') return
    const timer = window.setInterval(() => setElapsed((performance.now() - recorderRef.current!.startedAt) / 1000), 500)
    return () => window.clearInterval(timer)
  }, [state])

  /** Start recording: the band starts from its beginning, and the take with it. */
  const start = useCallback(() => {
    recorderRef.current!.arm()
    startBand()
  }, [startBand])

  /** Stop recording now (the band goes on), keeping the take. */
  const stop = useCallback(() => {
    recorderRef.current!.cancel(playerRef.current?.position ?? 0)
  }, [playerRef])

  /** Rename a take. */
  const rename = useCallback(async (id: string, name: string) => {
    await renameRecording(id, name)
    await refresh()
  }, [refresh])

  /** Delete a take. */
  const remove = useCallback(async (id: string) => {
    await deleteRecording(id)
    await refresh()
  }, [refresh])

  return { recordings, state, elapsed: state === 'recording' ? elapsed : 0, lowStorage, start, stop, rename, remove }
}
