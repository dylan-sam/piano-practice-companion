// The app's one MIDI connection (Web MIDI, or the native app's Midi plugin), shared by every
// screen: once a keyboard is connected it stays connected while the player moves between games
// and exercises, keyboards plugged in later are listened to, and each screen subscribes to the
// note messages (onMidiData) instead of owning the inputs. A screen leaving no longer disconnects
// the keyboard the next one uses.

import { Midi, usesNativeMidi } from './nativeMidi'
import { midiNoteChange } from './midiInput'

export interface MidiConnection {
  connected: boolean // MIDI access was granted (a keyboard may still be missing)
  devices: string[] // the keyboards connected now
  error: string
}

/** A window event sent for every key pressed on a connected MIDI keyboard (detail: performance.now()). */
export const MIDI_KEY_EVENT = 'practice:midi-key'

type DataListener = (data: Uint8Array | readonly number[]) => void

let state: MidiConnection = { connected: false, devices: [], error: '' }
let connecting: Promise<void> | null = null
const stateListeners = new Set<() => void>()
const dataListeners = new Set<DataListener>()
const listenedInputs = new WeakSet<MIDIInput>()

/** Change the connection's state and tell the screens. */
function setState(change: Partial<MidiConnection>): void {
  state = { ...state, ...change }
  for (const listener of stateListeners) listener()
}

/** The connection's state now (for useSyncExternalStore). */
export const midiState = (): MidiConnection => state

/** Be told when the connection's state changes; returns how to stop. */
export function subscribeMidiState(listener: () => void): () => void {
  stateListeners.add(listener)
  return () => stateListeners.delete(listener)
}

/** Receive every MIDI message of every keyboard; returns how to stop. */
export function onMidiData(listener: DataListener): () => void {
  dataListeners.add(listener)
  return () => dataListeners.delete(listener)
}

/**
 * A message from a keyboard: to every screen listening, and a key pressed to the delay check. A
 * message also proves a keyboard is there, should its name not have been reported (yet).
 */
function receive(data: Uint8Array | readonly number[]): void {
  if (!state.devices.length) setState({ devices: ['MIDI keyboard'] })
  if (midiNoteChange(data)?.pressed) window.dispatchEvent(new CustomEvent(MIDI_KEY_EVENT, { detail: performance.now() }))
  for (const listener of dataListeners) listener(data)
}

/** Listen to every connected Web MIDI input, each once, and note their names. */
function refreshInputs(access: MIDIAccess): void {
  const inputs = [...access.inputs.values()].filter((input) => input.state === 'connected')
  for (const input of inputs) {
    if (listenedInputs.has(input)) continue
    listenedInputs.add(input)
    input.addEventListener('midimessage', (event) => {
      const { data } = event as MIDIMessageEvent
      if (data) receive(data)
    })
  }
  setState({ devices: inputs.map((input) => input.name ?? 'MIDI keyboard') })
}

/** Ask for MIDI and listen to every keyboard (and those plugged in later): once for the whole app. */
async function openConnection(): Promise<void> {
  if (usesNativeMidi()) {
    await Midi.addListener('message', ({ data }) => receive(data))
    await Midi.addListener('devices', ({ devices }) => setState({ devices }))
    const { devices } = await Midi.start()
    setState({ connected: true, devices, error: '' })
    return
  }
  if (!navigator.requestMIDIAccess) {
    setState({ error: 'Web MIDI is unavailable in this browser. Use a browser with MIDI support or a native app.' })
    return
  }
  const access = await navigator.requestMIDIAccess({ sysex: false })
  access.addEventListener('statechange', () => refreshInputs(access))
  setState({ connected: true, error: '' })
  refreshInputs(access)
}

/** Connect MIDI keyboards, unless already done: Connect on any screen, and the delay check. */
export function connectMidi(): Promise<void> {
  if (state.connected) return Promise.resolve()
  connecting ??= openConnection().catch((cause) => {
    setState({ error: `MIDI access failed: ${String(cause)}` })
  }).finally(() => { connecting = null })
  return connecting
}

/** Whether this device can read MIDI keyboards at all. */
export const midiSupported = (): boolean =>
  usesNativeMidi() || (typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function')
