// The sound of your own MIDI keyboard through the app (the Mixer's Keyboard strip, and the MIDI
// menu's "Play MIDI keys sound through the app" on the screens with no Mixer, the games). The
// volume is one for the whole app. Whether the keys sound is kept for each screen (mode): each
// screen has its own default (on where the keys only play along, off where they answer and the
// keyboard's own speaker is enough), and keeps the change you make there. Kept in the browser.

import { useEffect, useSyncExternalStore } from 'react'
import { loadJson, saveJson } from '../library/storage'

const KEY = 'eartraining:keyboard'
const OLD_KEY = 'eartraining:keyboard-sound' // one on/off for the whole app, before it was kept by screen

/** Whether the app sounds the keys on the screen open now, and how loud (0 to 127, the velocity scaled to it from 100). */
export interface KeyboardSound { on: boolean; volume: number }

/** What is kept: the volume, and the on/off chosen on each screen that was changed from its default. */
interface Kept { volume: number; modes: Record<string, boolean> }

// Whether a stored value is a volume
const isVolume = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 127
// Whether a stored value is the keyboard sound kept now
const isKept = (v: unknown) => typeof v === 'object' && v !== null && isVolume((v as Kept).volume) &&
  typeof (v as Kept).modes === 'object' && (v as Kept).modes !== null &&
  Object.values((v as Kept).modes).every((on) => typeof on === 'boolean')
// Whether a stored value is the old setting (only its volume is kept)
const isOld = (v: unknown) => typeof v === 'object' && v !== null && isVolume((v as { volume: unknown }).volume)

let kept: Kept = loadJson<Kept>(KEY, { volume: loadJson(OLD_KEY, { volume: 100 }, isOld).volume, modes: {} }, isKept)
let mode = '' // the screen open now
let modeDefault = false // whether the keys sound on it before you change it
let snapshot: KeyboardSound = { on: false, volume: kept.volume }
const listeners = new Set<() => void>()

/** Work out the setting of the screen open now, and tell every Mixer and MIDI menu. */
function changed(): void {
  snapshot = { on: kept.modes[mode] ?? modeDefault, volume: kept.volume }
  for (const listener of listeners) listener()
}

/** The keyboard sound of the screen open now. */
export const keyboardSound = (): KeyboardSound => snapshot

/** Change the volume (kept for the whole app) or whether the keys sound on the screen open now (kept for it). */
export function setKeyboardSound(change: Partial<KeyboardSound>): void {
  const modes = { ...kept.modes }
  if (change.on !== undefined && mode) {
    if (change.on === modeDefault) delete modes[mode]
    else modes[mode] = change.on
  }
  kept = { volume: change.volume ?? kept.volume, modes }
  saveJson(KEY, kept)
  changed()
}

/** Be told when the setting changes; returns how to stop. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The keyboard sound of the screen open now, kept up to date in a component. */
export function useKeyboardSound(): KeyboardSound {
  return useSyncExternalStore(subscribe, keyboardSound, keyboardSound)
}

/**
 * Say that a screen is open (`screen`) and whether the keys sound on it by default
 * (`soundsAtFirst`). Returns how to say it is closed.
 */
export function enterKeyboardMode(screen: string, soundsAtFirst: boolean): () => void {
  mode = screen
  modeDefault = soundsAtFirst
  changed()
  return () => {
    if (mode !== screen) return
    mode = ''
    modeDefault = false
    changed()
  }
}

/**
 * Say which screen is open and whether the keys sound on it by default, while the calling
 * component is shown (enterKeyboardMode). Returns its keyboard sound.
 */
export function useKeyboardMode(screen: string, soundsAtFirst: boolean): KeyboardSound {
  useEffect(() => enterKeyboardMode(screen, soundsAtFirst), [screen, soundsAtFirst])
  const sound = useKeyboardSound()
  // Before the effect has run, the screen's own setting (not the one of the screen left)
  return mode === screen ? sound : { on: kept.modes[screen] ?? soundsAtFirst, volume: kept.volume }
}

/** The velocity a key sounds at in the app, or null when the app does not sound the keys. */
export function keyVelocity(velocity: number, sound: KeyboardSound = snapshot): number | null {
  if (!sound.on || sound.volume === 0) return null
  return Math.max(1, Math.min(127, Math.round(velocity * sound.volume / 100)))
}
