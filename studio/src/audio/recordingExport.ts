// The files of a recorded take (Recordings > download): one MIDI file of the band as it played and
// the keys of the MIDI keyboard on a track of their own, at the real tempo (the speed changes as
// tempo changes); the WAV and MP3 are that file rendered with the mixer of the take (exportAudio.ts).
//
// Each segment of the band (takeRecorder.ts) gives its events between the position it started at
// and the one the next took over at: the instruments and controllers set before its start are set
// again there, and its notes still sounding at its end are released. The parts muted in the mixer
// are left out of the MIDI file, as in the players' Export. The keys play on the live piano's
// channel (3 in the mixer's count, 2 from 0) with an acoustic piano, how hard each was struck.

import { BASE_BPM } from '../engine/arrange'
import { PPQ } from '../engine/events'
import { readMidi } from '../engine/midiReader'
import { writeRawMidi, type RawEvent } from '../engine/midiWriter'
import type { AudioMix } from './exportAudio'
import type { Take } from './takeRecorder'

export const KEYS_CHANNEL = 2 // the live piano's channel: the band never plays on it
const TICKS_PER_SECOND = (BASE_BPM / 60) * PPQ // positions are seconds at the base tempo

/** A position of the take (seconds at the base tempo) as ticks from its start. */
const tickOf = (position: number, start: number) => Math.max(0, Math.round((position - start) * TICKS_PER_SECOND))

/** Whether the mixer had a channel muted when the take was made. */
const muted = (take: Take, channel: number) => take.mix.volumes[channel] === 0

/** The band's events of the take, segment by segment (see the module comment). */
function bandEvents(take: Take, start: number): { events: RawEvent[]; meters: RawEvent[] } {
  const events: RawEvent[] = []
  const meters: RawEvent[] = []
  take.segments.forEach(({ midi, from, until }, index) => {
    if (until <= from) return
    const read = readMidi(midi)
    // The state before the segment: the last program, controller and pitch bend of each channel, and any system message
    const state = new Map<string, number[]>()
    const sounding = new Map<string, number>() // channel:note -> its note-on
    for (const event of read.events) {
      const [status, first] = event.bytes
      const kind = status & 0xf0
      const channel = status & 0x0f
      if (status < 0xf0 && muted(take, channel)) continue
      if (event.seconds < from) {
        if (kind === 0xc0 || kind === 0xe0) state.set(`${kind}:${channel}`, event.bytes)
        else if (kind === 0xb0) state.set(`${kind}:${channel}:${first}`, event.bytes)
        else if (status === 0xf0) state.set(`sysex:${state.size}`, event.bytes)
        continue
      }
      const isOff = kind === 0x80 || (kind === 0x90 && event.bytes[2] === 0)
      const key = `${channel}:${first}`
      if (event.seconds >= until) continue // after the segment: its notes still sounding are released below
      if (isOff) {
        if (!sounding.has(key)) continue // a note begun before the segment
        sounding.delete(key)
      } else if (kind === 0x90) sounding.set(key, 1)
      events.push({ tick: tickOf(event.seconds, start), order: isOff ? 0 : 1, bytes: event.bytes })
    }
    for (const bytes of state.values()) events.push({ tick: tickOf(from, start), order: 0, bytes })
    for (const key of sounding.keys()) {
      const [channel, note] = key.split(':').map(Number)
      events.push({ tick: tickOf(until, start), order: 0, bytes: [0x80 | channel, note, 0] })
    }
    // The meter of the first segment (its time signatures in the take)
    if (index === 0) {
      for (const meter of read.meters) if (meter.seconds < until) meters.push({ tick: tickOf(Math.max(meter.seconds, from), start), order: 0, bytes: meter.bytes })
    }
  })
  return { events, meters }
}

/** The keys of the take, on the live piano's channel. */
function keyEvents(take: Take, start: number): RawEvent[] {
  const setup: RawEvent[] = [
    { tick: 0, order: 0, bytes: [0xc0 | KEYS_CHANNEL, 0] },
    { tick: 0, order: 0, bytes: [0xb0 | KEYS_CHANNEL, 10, 64] },
    { tick: 0, order: 0, bytes: [0xb0 | KEYS_CHANNEL, 91, 30] },
  ]
  return [...setup, ...take.keys.flatMap((key): RawEvent[] => [
    { tick: tickOf(key.on, start), order: 1, bytes: [0x90 | KEYS_CHANNEL, key.pitch, Math.max(1, Math.min(127, key.velocity))] },
    { tick: Math.max(tickOf(key.on, start) + 1, tickOf(key.off, start)), order: 0, bytes: [0x80 | KEYS_CHANNEL, key.pitch, 0] },
  ])]
}

/** The take as a standard MIDI file: a conductor track with the real tempo, the band, then the keys. */
export function takeMidi(take: Take): Uint8Array {
  const start = take.segments[0]?.from ?? 0
  const { events, meters } = bandEvents(take, start)
  const tempos = take.rates.map(({ at, rate }) => ({ tick: tickOf(at, start), bpm: Math.round(BASE_BPM * rate * 100) / 100 }))
  return writeRawMidi(tempos.length ? tempos : [{ tick: 0, bpm: BASE_BPM }], meters.length ? meters : [{ tick: 0, order: 0, bytes: [0xff, 0x58, 4, 4, 2, 24, 8] }],
    [{ name: 'Band', events }, { name: 'My keys', events: keyEvents(take, start) }])
}

/** The take's mixer for the audio files: as it was, the keys at the normal level. */
export function takeMix(take: Take): AudioMix {
  return { volumes: { ...take.mix.volumes, [KEYS_CHANNEL]: 100 }, master: take.mix.master }
}

/** How long the take lasts in real seconds (its speed changes counted). */
export function takeSeconds(take: Take): number {
  const end = take.segments.at(-1)?.until ?? 0
  let seconds = 0
  take.rates.forEach(({ at, rate }, i) => {
    const next = Math.min(end, take.rates[i + 1]?.at ?? end)
    if (next > at) seconds += (next - at) / rate
  })
  return seconds
}
