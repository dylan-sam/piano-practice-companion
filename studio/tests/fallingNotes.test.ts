// The falling notes: what falls for each check, the keyboard's range and the grades of hits
import { describe, expect, test } from 'vitest'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { fallingNotes, fallingUnavailable, gradeHit, keyboardRange, type FallingNote } from '../src/game/falling/fallingNotes'
import type { MelodyOccurrence } from '../src/engine/melody'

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

  test('a hit near its note is Perfect, a little later Good', () => {
    const notes = fallingNotes(melody, 'melody', 'chord', timeline, null, 0.5)
    expect(gradeHit(notes, new Set(), 4.05, 72, false)).toEqual({ note: notes[0], grade: 'perfect' })
    expect(gradeHit(notes, new Set(), 4.2, 72, false).grade).toBe('good')
    expect(gradeHit(notes, new Set(), 4.02, 60, true).note).toBe(notes[0])
    expect(gradeHit(notes, new Set([notes[0]]), 4.02, 72, false).note).toBeNull()
  })
})
