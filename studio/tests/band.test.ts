// The band as OpenStand #201 and #239 made it play: comping in phrases (engine/phrases.ts), the
// jazz pianist's line (engine/pianist.ts), the drummer's head on the hi-hat (styles/headDrums.ts)
// and the walking line that breathes (engine/bass.ts breathe).
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { breathe } from '../src/engine/bass'
import { generateComp } from '../src/engine/comp'
import { PPQ, toTicks, type NoteEvent } from '../src/engine/events'
import { planPhrases } from '../src/engine/phrases'
import { handPositions, voiceLine } from '../src/engine/pianist'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { DRUM_NOTES } from '../src/styles/drums'
import { headDrums } from '../src/styles/headDrums'
import { getStyle } from '../src/styles'
import { SWING_PHRASES } from '../src/styles/phrases'

const blues = chartFromMeasures({ title: 'B', style: 'swing', key: 0, bpm: 140, time: [4, 4] }, [
  ['C7'], ['F7'], ['C7'], ['C7'], ['F7'], ['F7'], ['C7'], ['A7'], ['D-7'], ['G7'], ['C7', 'A7'], ['D-7', 'G7'],
])

/** The comp's notes grouped into the chords struck (notes within 6 ticks of each other). */
function strokes(events: NoteEvent[]): NoteEvent[][] {
  const out: NoteEvent[][] = []
  for (const event of [...events].sort((a, b) => a.tick - b.tick)) {
    const last = out.at(-1)
    if (last && event.tick - last[0].tick <= 6) last.push(event)
    else out.push([event])
  }
  return out
}

describe('comping in phrases', () => {
  test('swing plays a phrase bar by bar, every hit inside its chord or pushed into the next one', () => {
    const timeline = buildTimeline(blues, 0, 2)
    const swing = getStyle('swing')
    const plan = planPhrases(timeline.slots, () => swing.comp)
    const played = timeline.slots.filter((slot) => slot.measure >= 0)
    expect(played.every((slot) => plan.has(slot))).toBe(true)
    for (const [slot, hits] of plan) {
      for (const [at, dur] of hits) {
        expect(at).toBeGreaterThanOrEqual(-0.5)
        expect(at + dur).toBeLessThanOrEqual(slot.beats)
      }
    }
    // Bars with one chord take their hits from the swing phrases
    const bars = SWING_PHRASES.flat().map((bar) => JSON.stringify(bar.map(([at]) => at)))
    const single = played.filter((slot) => slot.beats === 4 && !plan.get(slot)!.some(([at]) => at < 0))
    const known = single.filter((slot) => bars.includes(JSON.stringify(plan.get(slot)!.map(([at]) => at))))
    expect(known.length).toBeGreaterThan(single.length / 2)
  })

  test('a style without phrases keeps its rhythms', () => {
    const timeline = buildTimeline(blues, 0, 1)
    const rock = getStyle('straight pop/rock')
    expect(planPhrases(timeline.slots, () => rock.comp).size).toBe(0)
  })
})

describe('the jazz pianist', () => {
  test('every hand position stays above the bass, with no minor ninth', () => {
    for (const symbol of ['C^7', 'D-7', 'G7', 'G7b9', 'Bh7', 'Eb7alt', 'F-6', 'A7#11']) {
      const positions = handPositions(parseChord(symbol)!)
      expect(positions.length, symbol).toBeGreaterThan(0)
      for (const notes of positions) {
        expect(notes[0]).toBeGreaterThanOrEqual(52)
        expect(notes.at(-1)).toBeLessThanOrEqual(76)
        for (const a of notes) for (const b of notes) expect(b - a, symbol).not.toBe(13)
      }
    }
  })

  test('the line moves by small steps from chord to chord', () => {
    const chords = ['D-7', 'G7', 'C^7', 'A7', 'D-7', 'G7', 'C^7', 'C^7'].map((s) => parseChord(s)!)
    const line = voiceLine(chords.map((chord, i) => ({ at: i * 2, chord, phrase: 0 })))
    expect(line).toHaveLength(chords.length)
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i].at(-1)! - line[i - 1].at(-1)!)).toBeLessThanOrEqual(7)
  })

  test('swing comping is voiced as a line, sitting a touch behind the beat', () => {
    const timeline = buildTimeline(blues, 0, 2)
    const swing = getStyle('swing')
    const comp = generateComp(timeline.slots, swing.comp, swing.swing, timeline.countIn)
    const played = strokes(comp.filter((e) => e.tick < toTicks(timeline.slots.at(-1)!.start)))
    expect(played.length).toBeGreaterThan(10)
    // On average the hands are behind the beat, never ahead of their place by more than the swing
    const late = played.map((stroke) => stroke[0].tick % (PPQ / 2))
    expect(late.reduce((a, b) => a + b, 0) / late.length).toBeGreaterThan(0)
    for (const stroke of played) expect(Math.min(...stroke.map((e) => e.note))).toBeGreaterThanOrEqual(52)
  })
})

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
