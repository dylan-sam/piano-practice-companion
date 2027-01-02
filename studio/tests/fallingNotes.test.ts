// The falling notes: what falls for each check, the keyboard's range and the grades of hits
import { describe, expect, test } from 'vitest'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { chordChanges, fallingNotes, fittedRange, fallingUnavailable, gradeHit, keyboardRange, whiteKeys, type FallingNote } from '../src/game/falling/fallingNotes'
import type { MelodyOccurrence } from '../src/engine/melody'
import { chordName } from '../src/music/abc'
import { DEFAULT_DISPLAY } from '../src/ui/display'

const melody: MelodyOccurrence[] = [
  { measure: 0, at: 0, start: 4, end: 5, pitch: 72, chorus: 0 },
  { measure: 0, at: 1, start: 5, end: 6, pitch: 74, chorus: 0 },
]
const timeline = buildTimeline(chartFromMeasures({ title: 't', style: 'swing', key: 0, bpm: 120 }, [['D-7'], ['G7'], ['C^7']]), 0, 1)

describe('falling notes', () => {
  test('only checks whose every note is known can fall', () => {
    expect(fallingUnavailable('melody', 'chord')).toBeNull()
    expect(fallingUnavailable('both', 'bass')).toBeNull()
    expect(fallingUnavailable('both', 'chord')).toMatch(/every note/)
    expect(fallingUnavailable('chords', 'chord')).toMatch(/every note/)
  })

  test('the melody falls for the right hand; hands together adds the left an octave below', () => {
    expect(fallingNotes(melody, 'melody', 'chord', timeline, null, 0.5).map((n) => [n.pitch, n.hand])).toEqual([[72, 'right'], [74, 'right']])
    expect(fallingNotes(melody, 'together', 'chord', timeline, null, 0.5).filter((n) => n.hand === 'left').map((n) => n.pitch)).toEqual([60, 62])
  })

  test('a lesson stage adds the left hand over the band: a bass note per chord, held', () => {
    const left = fallingNotes(melody, 'both', 'bass', timeline, null, 0.5).filter((n) => n.hand === 'left')
    expect(left).toHaveLength(3)
    expect(left.map((n) => n.pitch % 12)).toEqual([2, 7, 0])
    expect(left[0].end - left[0].start).toBe(4)
  })

  test('the keyboard spans the notes from C to C, two octaves at least', () => {
    const notes: FallingNote[] = [{ start: 0, end: 1, pitch: 64, hand: 'right' }]
    const [low, high] = keyboardRange(notes)
    expect(low % 12).toBe(0)
    expect(high % 12).toBe(0)
    expect(high - low).toBeGreaterThanOrEqual(24)
    expect(low).toBeLessThanOrEqual(64)
    expect(high).toBeGreaterThan(64)
  })

  test('a wide screen shows more octaves, the notes in the middle', () => {
    const notes: FallingNote[] = [{ start: 0, end: 1, pitch: 60, hand: 'right' }, { start: 1, end: 2, pitch: 72, hand: 'right' }]
    expect(keyboardRange(notes, 4)).toEqual([36, 84]) // C4 to C5 with two octaves under and one over the top C
    expect(keyboardRange(notes, 7)).toEqual([24, 108]) // C1 to C8
    expect(keyboardRange(notes, 1)).toEqual(keyboardRange(notes))
  })

  test('a hit near its note is Perfect, a little later Good', () => {
    const notes = fallingNotes(melody, 'melody', 'chord', timeline, null, 0.5)
    expect(gradeHit(notes, new Set(), 4.05, 72, false)).toEqual({ note: notes[0], grade: 'perfect' })
    expect(gradeHit(notes, new Set(), 4.2, 72, false).grade).toBe('good')
    expect(gradeHit(notes, new Set(), 4.02, 60, true).note).toBe(notes[0])
    expect(gradeHit(notes, new Set([notes[0]]), 4.02, 72, false).note).toBeNull()
  })
})

describe('the keyboard of a phone', () => {
  const note = (pitch: number): FallingNote => ({ start: 0, end: 1, pitch, hand: 'right' })
  test('only the notes, from the white key below the lowest to the one above the highest', () => {
    // E4 to C#6: D4 to D6
    expect(fittedRange([note(64), note(73), note(85)])).toEqual([62, 86])
    expect(whiteKeys(62, 86)).toBe(15)
  })
  test('ten white keys at least, around the notes', () => {
    const [low, high] = fittedRange([note(64), note(65)])
    expect(whiteKeys(low, high)).toBe(10)
    expect(low).toBeLessThan(64)
    expect(high).toBeGreaterThan(65)
  })
})

describe('the chord lines', () => {
  test('a line at each change, none where a chord is held over the next bar', () => {
    const held = buildTimeline(chartFromMeasures({ title: 't', style: 'swing', key: 0, bpm: 120 }, [['D-7'], ['G7'], ['G7'], ['C^7']]), 0, 1)
    const changes = chordChanges(held)
    expect(changes.map((c) => c.at)).toEqual([8, 12, 20, 24])
    expect(changes.map((c) => chordName(c.chord, 0, DEFAULT_DISPLAY))).toEqual(['D-7', 'G7', 'C\u03947', 'D-7'])
  })
  test('the names follow the key and the Display menu', () => {
    const [first] = chordChanges(buildTimeline(chartFromMeasures({ title: 't', style: 'swing', key: 0, bpm: 120 }, [['D-7']]), 3, 1))
    expect(chordName(first.chord, 3, DEFAULT_DISPLAY)).toBe('F-7')
    expect(chordName(first.chord, 3, { ...DEFAULT_DISPLAY, minor: 'm' })).toBe('Fm7')
  })
})
