// Lesson scales only: the notes a lesson song's scale map suggests over each chord

import { describe, expect, it } from 'vitest'
import { parseChord } from '../src/music/chords'
import { ideaApplies, ideaNotes, keyScaleNotes, mapSuggestion } from '../src/exercises/suggestedNotes'
import { scaleMapFor } from '../src/lessons/scaleMaps'
import { writeLine } from '../src/exercises/improvisation'
import { buildTimeline } from '../src/engine/timeline'
import type { Chart } from '../src/music/chart'

const chord = (symbol: string) => parseChord(symbol)!
const sorted = (notes: Set<number> | null) => (notes ? [...notes].sort((a, b) => a - b) : null)

describe('ideaNotes', () => {
  it('reads a scale on a note of the key, and a second scale after "or"', () => {
    expect(sorted(ideaNotes('{0} major pentatonic', 5, chord('F')))).toEqual([0, 2, 5, 7, 9]) // F G A C D
    expect(sorted(ideaNotes('{2} minor pentatonic or blues scale', 0, chord('D-7')))).toEqual([0, 2, 5, 7, 8, 9]) // D F G A C + Ab
    expect(sorted(ideaNotes('{9} harmonic minor (= {4} Mixolydian b9 b13)', 0, chord('E7')))).toEqual([0, 2, 4, 5, 8, 9, 11])
  })

  it('reads chord tones, the chord\'s own Mixolydian, and nothing for "long notes"', () => {
    expect(sorted(ideaNotes('{7}7 chord tones ({7} {11} {2} {5})', 5, chord('C7')))).toEqual([0, 4, 7, 10])
    expect(sorted(ideaNotes('Mixolydian of each', 0, chord('A7')))).toEqual([1, 2, 4, 6, 7, 9, 11])
    expect(ideaNotes('Mixolydian of each', 0, chord('D-7'))).toBeNull()
    expect(ideaNotes('long notes', 0, chord('C'))).toBeNull()
  })
})

describe('ideaApplies', () => {
  it('is for every chord when no chord is named, else for the chords named', () => {
    expect(ideaApplies('the whole part', 5, chord('Bb'), null)).toBe(true)
    expect(ideaApplies('the {7}7 bars', 5, chord('C7'), null)).toBe(true)
    expect(ideaApplies('the {7}7 bars', 5, chord('G-7'), null)).toBe(false)
    expect(ideaApplies('{7}7 going to {2}-', 0, chord('G7'), chord('D-7'))).toBe(true)
    expect(ideaApplies('{7}7 going to {2}-', 0, chord('G7'), chord('C^7'))).toBe(false)
  })
})

describe('mapSuggestion', () => {
  it('joins the ideas for the chord of a bar: Avalon\'s pentatonic and V7 chord tones', () => {
    const map = scaleMapFor('Avalon')!
    expect(sorted(mapSuggestion(map, 5, 0, chord('C7'), chord('F')))).toEqual([0, 2, 4, 5, 7, 9, 10])
    expect(sorted(mapSuggestion(map, 5, 0, chord('F'), null))).toEqual([0, 2, 5, 7, 9])
  })

  it('suggests the major scale of a major key and the harmonic minor of a minor one', () => {
    expect(sorted(keyScaleNotes({ tonic: 0, minor: false }))).toEqual([0, 2, 4, 5, 7, 9, 11])
    expect(sorted(keyScaleNotes({ tonic: 0, minor: true }))).toEqual([0, 2, 3, 5, 7, 8, 11])
  })
})

describe('writeLine with suggested notes', () => {
  const chart: Chart = { format: 'openstand-chart', version: 1, title: 'T', style: 'swing', key: 0, bpm: 120, time: [4, 4],
    bars: [{ chords: [{ symbol: 'C^7', beats: 4 }], cells: 4 }] }
  const timeline = buildTimeline(chart, 0, 1, { countIn: false, ending: false })
  // A (the 13th) and D (the 9th): colour tones by the general rule
  const keys = [{ pitch: 69, start: 0, end: 1 }, { pitch: 62, start: 2, end: 3 }]

  it('keeps green only for the notes suggested; a chord tone stays a chord tone', () => {
    expect(writeLine(keys, timeline, 0, 0, 0, 0).colors).toEqual(['color', 'color'])
    const onlyA = () => new Set([0, 4, 7, 9])
    expect(writeLine(keys, timeline, 0, 0, 0, 0, [], onlyA).colors).toEqual(['color', 'outside'])
    expect(writeLine([{ pitch: 64, start: 0, end: 1 }], timeline, 0, 0, 0, 0, [], () => new Set([9])).colors).toEqual(['chord'])
  })
})
