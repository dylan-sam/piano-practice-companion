// The delay check (Mixer > Sync): the band's output plays a few clicks, the player plays a key
// (or taps) on each, and the average lateness of the keys behind what the device reports as the
// moment each click is heard is the delay it does not report (Bluetooth speakers and headphones):
// the Sync.

import { midiNoteChange } from './midiInput'
import { Midi, usesNativeMidi } from './nativeMidi'

/** A window event sent for every key pressed on a connected MIDI keyboard (detail: performance.now()). */
export const MIDI_KEY_EVENT = 'practice:midi-key'

/** The clicks of a check: how many, how far apart (seconds), and how many at the start are only to find the beat. */
export const CHECK_CLICKS = 10
export const CHECK_INTERVAL = 60 / 90
export const WARM_UP_CLICKS = 2
// Fewer keys than this on the counted clicks: no result
const MIN_KEYS = 4

/**
 * The Sync from the moments each click was heard and the moments keys were played (both in
 * performance.now() milliseconds): each key goes with the nearest click within half a beat, the
 * first clicks are left out, and the middle value of the keys' lateness (rounded to 10 ms, within
 * ±`range`) is the Sync. Null when too few keys went with a click.
 */
export function syncFromKeys(heard: readonly number[], keys: readonly number[], interval: number, range: number): number | null {
  const half = (interval * 1000) / 2
  const late: number[] = []
  for (const click of heard.slice(WARM_UP_CLICKS)) {
    const near = keys.filter((key) => Math.abs(key - click) < half)
    if (!near.length) continue
    late.push(near.reduce((best, key) => (Math.abs(key - click) < Math.abs(best - click) ? key : best)) - click)
  }
  if (late.length < MIN_KEYS) return null
  late.sort((a, b) => a - b)
  const middle = late.length % 2 ? late[(late.length - 1) / 2] : (late[late.length / 2 - 1] + late[late.length / 2]) / 2
  return Math.max(-range, Math.min(range, Math.round(middle / 10) * 10))
}

/**
 * Listen to the keys of every MIDI keyboard for a check, whether or not the screen has connected
 * one (a screen's own connection also sends MIDI_KEY_EVENT: a key heard twice still goes with the
 * same click). Web MIDI inputs are listened to beside the screen's own handler; the app's Midi
 * plugin gets one more listener, and is left running for the screen. Returns how to stop.
 */
export async function listenToMidiKeys(onKey: (time: number) => void): Promise<() => void> {
  /** A MIDI message: a key pressed is a key played. */
  const onData = (data: Uint8Array | readonly number[] | null) => {
    if (data && midiNoteChange(data)?.pressed) onKey(performance.now())
  }
  try {
    if (usesNativeMidi()) {
      const handle = await Midi.addListener('message', ({ data }) => onData(data))
      await Midi.start()
      return () => void handle.remove()
    }
    if (!navigator.requestMIDIAccess) return () => {}
    const access = await navigator.requestMIDIAccess({ sysex: false })
    const inputs = [...access.inputs.values()]
    const listener = (event: Event) => onData((event as MIDIMessageEvent).data)
    for (const input of inputs) input.addEventListener('midimessage', listener)
    return () => { for (const input of inputs) input.removeEventListener('midimessage', listener) }
  } catch {
    return () => {} // no MIDI here: the Tap button and Space still work
  }
}
