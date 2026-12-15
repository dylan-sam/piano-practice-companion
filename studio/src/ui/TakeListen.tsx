// The buttons of a recorded take being listened to (useTakeListening.ts): Listen, or Pause and From
// the start while it plays, and the progress of its MP3 being made.

import type { Recording } from '../library/recordings'
import { Icon } from './Icon'
import type { useListening } from './useTakeListening'

/** The Listen button of a take, or Pause and From the start while it plays. */
export function TakeListen({ recording, listening }: { recording: Recording; listening: ReturnType<typeof useListening> }) {
  const heard = listening.current?.id === recording.id ? listening.current : null
  return heard?.playing
    ? <>
      <button className="tune-remove" aria-label={`Pause ${recording.name}`} title="Pause" onClick={listening.pause}><Icon name="pause" /></button>
      <button className="tune-remove" aria-label={`Play ${recording.name} from the start`} title="From the start" onClick={listening.fromStart}><Icon name="rewind" /></button>
    </>
    : <button className="tune-remove" aria-label={`Listen to ${recording.name}`} title="Listen" disabled={heard?.making !== undefined && heard?.making !== null}
      onClick={() => void listening.play(recording)}><Icon name="start" /></button>
}

/** The progress of a take's MP3 being made, or why it could not be played (nothing otherwise). */
export function TakeListenState({ recording, listening }: { recording: Recording; listening: ReturnType<typeof useListening> }) {
  const heard = listening.current?.id === recording.id ? listening.current : null
  return <>
    {heard && heard.making !== null && <progress className="recording-making" max={1} value={heard.making} aria-label={`Making ${recording.name} to listen`} />}
    {heard?.error && <p className="track-error" role="alert">Could not play it: {heard.error}</p>}
  </>
}
