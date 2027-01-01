// The band as OpenStand #239 made it play: the drummer's head on the hi-hat (styles/headDrums.ts)
// and the walking line that breathes (engine/bass.ts breathe). The piano comps as before OpenStand.
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { breathe } from '../src/engine/bass'
import { COUNT_IN_CHANNEL, DRUM_CHANNEL } from '../src/engine/drums'
import { PPQ, toTicks, type NoteEvent } from '../src/engine/events'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { DRUM_NOTES } from '../src/styles/drums'
import { headDrums } from '../src/styles/headDrums'
import { getStyle } from '../src/styles'

const blues = chartFromMeasures({ title: 'B', style: 'swing', key: 0, bpm: 140, time: [4, 4] }, [
  ['C7'], ['F7'], ['C7'], ['C7'], ['F7'], ['F7'], ['C7'], ['A7'], ['D-7'], ['G7'], ['C7', 'A7'], ['D-7', 'G7'],
])

describe('the drummer', () => {
  test('the head is on the hi-hat, the solos on the ride', () => {
    const swing = getStyle('swing')
    expect(headDrums(swing)!.grooves.middle.flatMap((g) => g.hits).some(([, drum]) => drum === 'ride')).toBe(false)
    expect(headDrums(getStyle('straight pop/rock'))).toBeUndefined()
    const { timeline, tracks } = arrange(blues, swing, 0, 2)
    const drums = tracks.find((t) => t.name === 'Drums')!.events
    const second = toTicks(timeline.bars.find((bar) => bar.chorus === 1)!.start)
    const first = toTicks(timeline.bars[0].start)
    const ride = drums.filter((e) => e.note === DRUM_NOTES.ride)
    expect(ride.some((e) => e.tick >= first && e.tick < second - 20)).toBe(false)
    expect(ride.some((e) => e.tick >= second)).toBe(true)
  })

  test('a single chorus stays on the ride', () => {
    const drums = arrange(blues, getStyle('swing'), 0, 1).tracks.find((t) => t.name === 'Drums')!.events
    expect(drums.some((e) => e.note === DRUM_NOTES.ride)).toBe(true)
  })

  test('the count-in has a drum channel of its own, so muting the drums keeps it', () => {
    const { timeline, tracks } = arrange(blues, getStyle('swing'), 0, 1)
    const countIn = tracks.find((t) => t.name === 'Count-in')!
    expect(countIn).toMatchObject({ channel: COUNT_IN_CHANNEL, drums: true })
    expect(countIn.events).toHaveLength(timeline.clicks.length)
    expect(countIn.events.every((e) => e.channel === COUNT_IN_CHANNEL && e.note === DRUM_NOTES.sidestick)).toBe(true)
    const drums = tracks.find((t) => t.name === 'Drums')!.events
    expect(drums.every((e) => e.channel === DRUM_CHANNEL)).toBe(true)
  })
})

describe('the walking bass breathes', () => {
  test('its notes stay as written, its touch and lengths vary', () => {
    const timeline = buildTimeline(blues, 0, 1)
    const line: NoteEvent[] = timeline.slots.flatMap((slot) =>
      Array.from({ length: slot.beats }, (_, b) => ({ tick: toTicks(slot.start + b), channel: 0, note: 36 + b, velocity: 90, duration: toTicks(0.9) })))
    const breathed = breathe(line, timeline.slots, 0.66)
    for (const event of line) expect(breathed.some((e) => e.tick === event.tick && e.note === event.note)).toBe(true)
    expect(new Set(breathed.map((e) => e.velocity)).size).toBeGreaterThan(5)
    // A kick into the next chord is a quiet repeat of the note before it
    for (const extra of breathed.filter((e) => !line.some((l) => l.tick === e.tick))) {
      expect(breathed.some((e) => e.note === extra.note && e.tick < extra.tick && extra.tick - e.tick < PPQ)).toBe(true)
    }
  })
})
