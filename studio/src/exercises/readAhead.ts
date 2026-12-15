// Read ahead (Practice menu of the sightreading screens): a card covers the music already reached,
// up to the next beat, two beats, the end of the bar or the end of the next bar, so the eyes have to
// stay ahead of the hands,
// as in Etude's read-ahead drill. Off by default; one setting for every screen, kept on this device.
// LeadSheet and Chart draw the cover (readAheadEnd says how far it reaches).

import { useSyncExternalStore } from 'react'
import { loadJson, saveJson } from '../library/storage'

export type ReadAhead = 'off' | 'beat' | 'beats' | 'bar' | 'bars'

/** The choices, as the Practice menu shows them. */
export const READ_AHEAD: [ReadAhead, string][] = [['off', 'Off'], ['beat', '1 beat'], ['beats', '2 beats'], ['bar', 'The bar'], ['bars', '2 bars']]

const KEY = 'eartraining:read-ahead'
const listeners = new Set<() => void>()
const isReadAhead = (value: unknown): value is ReadAhead => READ_AHEAD.some(([id]) => id === value)
let current: ReadAhead = loadJson<ReadAhead>(KEY, 'off', isReadAhead)

/** The setting now. */
export const readAhead = (): ReadAhead => current

/** Change the setting, and keep it. */
export function setReadAhead(next: ReadAhead): void {
  current = next
  saveJson(KEY, next)
  for (const listener of listeners) listener()
}

/** Follow a change (useSyncExternalStore). */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The setting, and the function that changes it, for a component. */
export function useReadAhead(): [ReadAhead, (next: ReadAhead) => void] {
  return [useSyncExternalStore(subscribe, readAhead, readAhead), setReadAhead]
}

/**
 * How far the cover reaches, in beats from the start of the bar playing (`beat`: the beat heard in
 * it): to the end of this beat or the next one, to the bar line, or to the end of the next bar.
 * Past `barBeats` it reaches into the next bar. Null when the setting is off.
 */
export function readAheadEnd(setting: ReadAhead, beat: number, barBeats: number): number | null {
  if (setting === 'off') return null
  if (setting === 'bar') return barBeats
  if (setting === 'bars') return 2 * barBeats
  return Math.floor(beat + 1e-6) + (setting === 'beat' ? 1 : 2)
}
