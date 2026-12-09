// The app's one MIDI connection (Web MIDI, or the native app's Midi plugin), shared by every
// screen: once a keyboard is connected it stays connected while the player moves between games
// and exercises, keyboards plugged in later are listened to, and each screen subscribes to the
// note messages (onMidiData) instead of owning the inputs. A screen leaving no longer disconnects
// the keyboard the next one uses. Connect with no keyboard there looks for one for SEARCH_MS, says
// it was not found for NOT_FOUND_MS, then offers Connect again (one plugged in later is still found).
// Disconnect (the MIDI keyboard menu) stops listening until Connect is pressed again.

import type { PluginListenerHandle } from '@capacitor/core'
import { Midi, usesNativeMidi } from './nativeMidi'
import { midiNoteChange } from './midiInput'

export interface MidiConnection {
  connected: boolean // MIDI access was granted and a keyboard is there or being looked for
  devices: string[] // the keyboards connected now
  notFound: boolean // looked for a keyboard and found none (shown for a moment)
  error: string
}

const SEARCH_MS = 10_000
const NOT_FOUND_MS = 4000

/** A window event sent for every key pressed on a connected MIDI keyboard (detail: performance.now()). */
export const MIDI_KEY_EVENT = 'practice:midi-key'

type DataListener = (data: Uint8Array | readonly number[]) => void

let state: MidiConnection = { connected: false, devices: [], notFound: false, error: '' }
let connecting: Promise<void> | null = null
let opened: { access: MIDIAccess | null } | null = null // MIDI listened to (Web MIDI's access, or null in the app)
let searchTimer = 0
let listening = false // between Connect and Disconnect: keyboards' messages are taken
let nativeHandles: PluginListenerHandle[] = [] // the app plugin's listeners, removed on Disconnect
const stateListeners = new Set<() => void>()
const dataListeners = new Set<DataListener>()
const listenedInputs = new WeakSet<MIDIInput>()

/** Change the connection's state and tell the screens. */
function setState(change: Partial<MidiConnection>): void {
  state = { ...state, ...change }
  for (const listener of stateListeners) listener()
}

/** The keyboards connected now: one found ends the search (and is connected even after it gave up). */
function setDevices(devices: string[]): void {
  if (devices.length) {
    window.clearTimeout(searchTimer)
    setState({ devices, connected: true, notFound: false })
  } else setState({ devices })
}

/**
 * Look for a keyboard: Waiting while SEARCH_MS go by, then Keyboard not found for NOT_FOUND_MS,
 * then Connect again. Nothing to look for when one is there.
 */
function search(): void {
  window.clearTimeout(searchTimer)
  setState({ connected: true, notFound: false, error: '' })
  if (state.devices.length) return
  searchTimer = window.setTimeout(() => {
    if (state.devices.length) return
    setState({ notFound: true })
    searchTimer = window.setTimeout(() => setState({ connected: false, notFound: false }), NOT_FOUND_MS)
  }, SEARCH_MS)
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
  if (!listening) return // disconnected: the keyboard is ignored
  if (!state.devices.length) setDevices(['MIDI keyboard'])
  if (midiNoteChange(data)?.pressed) window.dispatchEvent(new CustomEvent(MIDI_KEY_EVENT, { detail: performance.now() }))
  for (const listener of dataListeners) listener(data)
}

/** Listen to every connected Web MIDI input, each once, and note their names. */
function refreshInputs(access: MIDIAccess): void {
  if (!listening) return // disconnected: a keyboard plugged in does not connect itself
  const inputs = [...access.inputs.values()].filter((input) => input.state === 'connected')
  for (const input of inputs) {
    if (listenedInputs.has(input)) continue
    listenedInputs.add(input)
    input.addEventListener('midimessage', (event) => {
      const { data } = event as MIDIMessageEvent
      if (data) receive(data)
    })
  }
  setDevices(inputs.map((input) => input.name ?? 'MIDI keyboard'))
}

/**
 * Ask for MIDI and listen to every keyboard (and those plugged in later): once for the whole app.
 * Asked again after a search gave up, it looks again with the connection already open.
 */
async function openConnection(): Promise<void> {
  listening = true
  if (opened) {
    if (opened.access) refreshInputs(opened.access) // the app's plugin reports its keyboards as they come
    search()
    return
  }
  if (usesNativeMidi()) {
    nativeHandles = [
      await Midi.addListener('message', ({ data }) => receive(data)),
      await Midi.addListener('devices', ({ devices }) => { if (listening) setDevices(devices) }),
    ]
    opened = { access: null }
    setDevices((await Midi.start()).devices)
    search()
    return
  }
  if (!navigator.requestMIDIAccess) {
    setState({ error: 'Web MIDI is unavailable in this browser. Use a browser with MIDI support or a native app.' })
    return
  }
  const access = await navigator.requestMIDIAccess({ sysex: false })
  access.addEventListener('statechange', () => refreshInputs(access))
  opened = { access }
  refreshInputs(access)
  search()
}

/** Connect MIDI keyboards, unless already done: Connect on any screen, and the delay check. */
export function connectMidi(): Promise<void> {
  if (state.connected) return Promise.resolve()
  connecting ??= openConnection().catch((cause) => {
    setState({ error: `MIDI access failed: ${String(cause)}` })
  }).finally(() => { connecting = null })
  return connecting
}

/**
 * Disconnect the MIDI keyboards (the MIDI keyboard menu): their keys are no longer taken until
 * Connect is pressed again. The app's plugin closes the devices; in a browser the inputs stay
 * open but are ignored (Web MIDI cannot give its access back).
 */
export async function disconnectMidi(): Promise<void> {
  window.clearTimeout(searchTimer)
  listening = false
  setState({ connected: false, devices: [], notFound: false, error: '' })
  if (usesNativeMidi() && opened) {
    opened = null
    const handles = nativeHandles
    nativeHandles = []
    await Promise.all(handles.map((handle) => handle.remove().catch(() => {})))
    await Midi.stop().catch(() => {})
  }
}

/** Whether this device can read MIDI keyboards at all. */
export const midiSupported = (): boolean =>
  usesNativeMidi() || (typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function')
