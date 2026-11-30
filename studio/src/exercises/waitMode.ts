// Wait mode (Practice menu of the sightreading screens): the band stops at each note or chord due
// until it is played on the MIDI keyboard, then goes on, as in PianoBooster. One setting for every
// screen, kept on this device. The judges say what is due (MelodyJudge.waitingFor,
// ChordJudge.waitingFor); `keepWaiting` stops or starts the band to match.

import { useSyncExternalStore } from 'react'
import type { Player } from '../audio/player'
import { loadJson, saveJson } from '../library/storage'

const KEY = 'eartraining:wait-mode'
const listeners = new Set<() => void>()
let on = loadJson(KEY, false, (value) => typeof value === 'boolean')

/** Whether wait mode is on (read when needed, e.g. on every frame). */
export const waitModeOn = (): boolean => on

/** Turn wait mode on or off, and keep it. */
export function setWaitMode(next: boolean): void {
  on = next
  saveJson(KEY, next)
  for (const listener of listeners) listener()
}

/** Follow a store change (useSyncExternalStore). */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Wait mode, and the function that changes it, for a component. */
export function useWaitMode(): [boolean, (next: boolean) => void] {
  return [useSyncExternalStore(subscribe, waitModeOn), setWaitMode]
}

/**
 * Stop the band while something is due and not played yet, and let it go on once nothing is
 * (`due`: whether a note or chord due by the beat heard is still to be played). Without wait mode
 * or a keyboard, a band left waiting goes on. Returns whether the band waits.
 */
export function keepWaiting(player: Player | null, due: boolean, keyboard: boolean): boolean {
  if (!player) return false
  if (on && keyboard && due) player.hold()
  else player.goOn()
  return player.isWaiting
}
