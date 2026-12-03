import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { midiNoteChange } from './midiInput'
import { connectMidi, midiState, midiSupported, onMidiData, subscribeMidiState } from './midiConnection'
import { markActivity } from '../library/practiceLog'

interface MidiKeyboardState {
  supported: boolean
  connected: boolean
  devices: string[]
  notFound: boolean // looked for a keyboard and found none (shown for a moment, then Connect again)
  held: Set<number>
  error: string
  connect: () => Promise<void>
}

/**
 * A screen's MIDI keyboard: the app's one connection (midiConnection.ts), so a keyboard connected
 * on another screen is already connected here, with the notes this screen holds and its note-on and
 * note-off callbacks.
 */
export function useMidiKeyboard(
  onNoteOn: (note: number, held: Set<number>, velocity: number) => void,
  onNoteOff: (note: number) => void,
): MidiKeyboardState {
  const connection = useSyncExternalStore(subscribeMidiState, midiState, midiState)
  const [held, setHeld] = useState(new Set<number>())
  const heldRef = useRef(new Set<number>())
  const callbackRef = useRef({ onNoteOn, onNoteOff })

  useEffect(() => { callbackRef.current = { onNoteOn, onNoteOff } }, [onNoteOn, onNoteOff])

  /** Track held notes from one MIDI message and report note-on and note-off changes. */
  const handleMessage = useCallback((data: Uint8Array | readonly number[]) => {
    const change = midiNoteChange(data)
    if (!change) return
    markActivity() // the practice clock (home screen statistics)
    const next = new Set(heldRef.current)
    if (change.pressed) next.add(change.note)
    else next.delete(change.note)
    heldRef.current = next
    setHeld(next)
    if (change.pressed) callbackRef.current.onNoteOn(change.note, next, change.velocity)
    else callbackRef.current.onNoteOff(change.note)
  }, [])

  // This screen's notes, for as long as it is open
  useEffect(() => onMidiData(handleMessage), [handleMessage])

  // Release every held note when the last keyboard goes away
  const noKeyboard = connection.connected && !connection.devices.length
  useEffect(() => {
    if (!noKeyboard || !heldRef.current.size) return
    for (const note of heldRef.current) callbackRef.current.onNoteOff(note)
    heldRef.current = new Set()
    setHeld(new Set())
  }, [noKeyboard])

  return { supported: midiSupported(), ...connection, held, connect: connectMidi }
}
