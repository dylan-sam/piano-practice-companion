// The sound of your own MIDI keyboard through the app (the Mixer's Keyboard strip). Off by default:
// a MIDI keyboard makes its own sound, and the app sounding the keys too doubles every note (and
// lags behind it). Turned on, the keys play on the app's acoustic piano at the chosen volume. One
// setting for the whole app, kept in the browser: it belongs to the keyboard, not to a screen.

import { useSyncExternalStore } from 'react'
import { loadJson, saveJson } from '../library/storage'

const KEY = 'eartraining:keyboard-sound'

/** Whether the app sounds the keys, and how loud (0 to 127, the velocity scaled to it from 100). */
export interface KeyboardSound { on: boolean; volume: number }

const DEFAULT: KeyboardSound = { on: false, volume: 100 }
// Whether a stored value is a keyboard sound setting
const isSound = (v: unknown) => typeof v === 'object' && v !== null && typeof (v as KeyboardSound).on === 'boolean' &&
  typeof (v as KeyboardSound).volume === 'number' && (v as KeyboardSound).volume >= 0 && (v as KeyboardSound).volume <= 127

let current: KeyboardSound = loadJson(KEY, DEFAULT, isSound)
const listeners = new Set<() => void>()

/** The keyboard sound setting now. */
export const keyboardSound = (): KeyboardSound => current

/** Change the keyboard sound setting (kept, and every Mixer told). */
export function setKeyboardSound(change: Partial<KeyboardSound>): void {
  current = { ...current, ...change }
  saveJson(KEY, current)
  for (const listener of listeners) listener()
}

/** Be told when the setting changes; returns how to stop. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The keyboard sound setting, kept up to date in a component. */
export function useKeyboardSound(): KeyboardSound {
  return useSyncExternalStore(subscribe, keyboardSound, keyboardSound)
}

/** The velocity a key sounds at in the app, or null when the app does not sound the keys. */
export function keyVelocity(velocity: number, sound: KeyboardSound = current): number | null {
  if (!sound.on || sound.volume === 0) return null
  return Math.max(1, Math.min(127, Math.round(velocity * sound.volume / 100)))
}
