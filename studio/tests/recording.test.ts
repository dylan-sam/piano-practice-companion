// Recorded takes (Recordings): the recorder fed by the player (takeRecorder.ts), the take's MIDI
// file (recordingExport.ts), and the names of the takes (recordings.ts)
import { describe, expect, it } from 'vitest'
import { TakeRecorder, type Take } from '../src/audio/takeRecorder'
import { KEYS_CHANNEL, takeMidi, takeMix, takeSeconds } from '../src/audio/recordingExport'
import { writeMidi } from '../src/engine/midiWriter'
import { readMidi } from '../src/engine/midiReader'
import { BASE_BPM } from '../src/engine/arrange'
import { PPQ } from '../src/engine/events'
import { takeName, type Recording } from '../src/library/recordings'

/** A band file: a piano note on each beat for 8 beats (4 seconds at the base tempo), on channel 1. */
function band(note = 60): Uint8Array {
  const events = Array.from({ length: 8 }, (_, beat) => ({ tick: beat * PPQ, duration: PPQ - 10, note, velocity: 80 }))
  return writeMidi(BASE_BPM, [{ name: 'Piano', channel: 1, program: 0, events }])
}

const MIX = { volumes: { 0: 100, 1: 90 }, master: 100 }

describe('the take recorder', () => {
  it('records nothing until armed and the band starts, then the band, its speed and the keys', () => {
    const takes: Take[] = []
    const recorder = new TakeRecorder((take) => takes.push(take))
    recorder.keyOn(60, 90, 0.1) // not armed: nothing
    recorder.arm()
    expect(recorder.state).toBe('armed')
    recorder.begin(band(), 0, 1, MIX)
    expect(recorder.state).toBe('recording')
    recorder.keyOn(64, 100, 0.5)
    recorder.keyOff(64, 1)
    recorder.rate(1.5, 2)
    recorder.segment(band(67), 2.5) // a new style while playing
    recorder.keyOn(67, 70, 3) // still held when the band stops
    recorder.end(3.5)
    expect(recorder.state).toBe('idle')
    expect(takes).toHaveLength(1)
    const [take] = takes
    expect(take.segments.map(({ from, until }) => [from, until])).toEqual([[0, 2.5], [2.5, 3.5]])
    expect(take.rates).toEqual([{ at: 0, rate: 1 }, { at: 2, rate: 1.5 }])
    expect(take.keys).toEqual([{ pitch: 64, velocity: 100, on: 0.5, off: 1 }, { pitch: 67, velocity: 70, on: 3, off: 3.5 }])
    expect(take.mix).toEqual(MIX)
  })

  it('keeps no take when the band stopped at once', () => {
    const takes: Take[] = []
    const recorder = new TakeRecorder((take) => takes.push(take))
    recorder.arm()
    recorder.begin(band(), 1, 1, MIX)
    recorder.end(1)
    expect(takes).toHaveLength(0)
  })
})

describe('the take as files', () => {
  const take: Take = {
    segments: [{ midi: band(60), from: 0, until: 2.25 }, { midi: band(67), from: 2.25, until: 4 }],
    rates: [{ at: 0, rate: 1 }, { at: 2, rate: 2 }],
    keys: [{ pitch: 72, velocity: 100, on: 0.5, off: 0.9 }],
    mix: { volumes: { 0: 0, 1: 100 }, master: 110 },
  }

  it('writes the band segment by segment, the keys on their own channel, and the real tempo', () => {
    const read = readMidi(takeMidi(take))
    const ons = read.events.filter((e) => (e.bytes[0] & 0xf0) === 0x90 && e.bytes[2] > 0)
    const band60 = ons.filter((e) => e.bytes[1] === 60)
    const band67 = ons.filter((e) => e.bytes[1] === 67)
    // 2.25 s at the base tempo: beats 0 to 4 of the first file (the fifth starts at 2 s), then beats 5 to 7 of the second
    expect(band60).toHaveLength(5)
    expect(band67).toHaveLength(3)
    const keys = read.events.filter((e) => (e.bytes[0] & 0x0f) === KEYS_CHANNEL && (e.bytes[0] & 0xf0) === 0x90)
    expect(keys.map((e) => e.bytes[1])).toEqual([72])
    expect(keys[0].seconds).toBeCloseTo(0.5, 2)
    // The note of the first file still sounding at 2.25 s is released there
    const offs60 = read.events.filter((e) => (e.bytes[0] & 0xf0) === 0x80 && e.bytes[1] === 60)
    expect(offs60).toHaveLength(5)
    // Twice as fast from 2 s: the second half lasts half as long
    expect(Math.max(...ons.map((e) => e.seconds))).toBeLessThan(3)
  })

  it('leaves out the parts muted in the mixer, plays the keys at the normal level, and says how long it lasts', () => {
    const muted: Take = { ...take, segments: [{ midi: writeMidi(BASE_BPM, [{ name: 'Bass', channel: 0, program: 32, events: [{ tick: 0, duration: 100, note: 40, velocity: 80 }] }]), from: 0, until: 4 }] }
    expect(readMidi(takeMidi(muted)).events.some((e) => (e.bytes[0] & 0x0f) === 0 && (e.bytes[0] & 0xf0) === 0x90)).toBe(false)
    expect(takeMix(take)).toEqual({ volumes: { 0: 0, 1: 100, [KEYS_CHANNEL]: 100 }, master: 110 })
    expect(takeSeconds(take)).toBe(3) // 2 s, then 2 s twice as fast
  })
})

describe('names of takes', () => {
  it('numbers the takes of each song', () => {
    const made = (name: string, song: string) => ({ name, song }) as Recording
    expect(takeName('Avalon', [])).toBe('Avalon, take 1')
    expect(takeName('Avalon', [made('Avalon, take 1', 'Avalon'), made('My best', 'Avalon'), made('Blues, take 4', 'Blues')])).toBe('Avalon, take 2')
  })
})

describe('takes in a backup', () => {
  it('keep their MIDI files as text and read them back', async () => {
    const { recordingToJson, recordingFromJson } = await import('../src/library/recordings')
    const recording: Recording = {
      id: 'take-1', name: 'Avalon, take 1', song: 'Avalon', screen: 'Free Improvisation', createdAt: 1, seconds: 2,
      take: { segments: [{ midi: band(), from: 0, until: 2 }], rates: [{ at: 0, rate: 1 }], keys: [], mix: MIX },
    }
    const text = JSON.parse(JSON.stringify(recordingToJson(recording)))
    expect(typeof text.take.segments[0].midi).toBe('string')
    const back = recordingFromJson(text)!
    expect(Array.from(back.take.segments[0].midi)).toEqual(Array.from(recording.take.segments[0].midi))
    expect(recordingFromJson({ id: 1 })).toBeNull()
  })
})
