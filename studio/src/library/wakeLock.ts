// Keep the screen on while the person practises: notes from a MIDI keyboard and the band playing
// are not "activity" for the system, so a phone or tablet on the music stand would go dark in the
// middle of a song. A Screen Wake Lock is held on a practice screen while there was activity in
// the last AWAKE_FOR (practiceLog.ts markActivity), and given back after.
//
// Adapted from PianoTeacher's src/state/wakeLock.ts (https://github.com/raxp122/PianoTeacher),
// MIT License, Copyright (c) 2026 raxp122: take the lock only when wanted, take it again when the
// page comes back into view (the browser gives it back when hidden), and accept a refusal
// (battery saver). In the native app (Android and iOS web views have no Screen Wake Lock) the
// app's Midi plugin keeps the screen on instead (keepAwake / allowSleep).

import { useEffect } from 'react'
import { lastActivityAt, markActivity } from './practiceLog'
import { onMidiData } from '../audio/midiConnection'
import { Midi, usesNativeMidi } from '../audio/nativeMidi'

const AWAKE_FOR = 10 * 60_000 // ms after the last activity the screen stays on
const CHECK_EVERY = 30_000

let lock: WakeLockSentinel | null = null
let requesting = false
let nativeAwake = false // the native app's keep-screen-on flag is set

/** Set or clear the native app's keep-screen-on flag (only when it changes). */
async function updateNative(wanted: boolean): Promise<void> {
  if (wanted === nativeAwake) return
  nativeAwake = wanted
  await (wanted ? Midi.keepAwake() : Midi.allowSleep()).catch(() => { nativeAwake = !wanted })
}

/** Take the lock (or set the native flag) when the screen should stay on, give it back when not. */
export async function update(practising: boolean): Promise<void> {
  const wanted = practising && document.visibilityState === 'visible' && Date.now() - lastActivityAt() < AWAKE_FOR
  if (usesNativeMidi()) return updateNative(wanted)
  if (!('wakeLock' in navigator)) return
  if (wanted && !lock && !requesting) {
    requesting = true
    try {
      lock = await navigator.wakeLock.request('screen')
      lock.addEventListener('release', () => { lock = null })
    } catch {
      lock = null // refused (battery saver, page hidden): asked again at the next check
    } finally {
      requesting = false
    }
  } else if (!wanted && lock) {
    const held = lock
    lock = null
    await held.release().catch(() => {})
  }
}

/** Keep the screen on while a practice screen (`practising`) is open and in use (see the top of the file). */
export function useScreenAwake(practising: boolean): void {
  useEffect(() => {
    if (!practising) return
    const check = () => void update(true)
    // Activity takes it at once (a tap, a key, Play, a MIDI note); the timer gives it back once idle
    const active = () => { markActivity(); check() }
    active()
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', active)
    const stopMidi = onMidiData(active)
    document.addEventListener('visibilitychange', check)
    const timer = window.setInterval(check, CHECK_EVERY)
    return () => {
      window.removeEventListener('pointerdown', active)
      window.removeEventListener('keydown', active)
      stopMidi()
      document.removeEventListener('visibilitychange', check)
      window.clearInterval(timer)
      void update(false)
    }
  }, [practising])
}
