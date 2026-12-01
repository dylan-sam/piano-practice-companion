// The pictures of a lesson song's first bars and of the left-hand patterns (lessons/songExcerpt.ts):
// the left hand of each stage as the app judges it, its count, and its spelling.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { chordKey, closestVoicing, countOf, excerptAbc, excerptChart, leftHand, patternAbc, spellInChord } from '../src/lessons/songExcerpt'
import { parseStudioPlaylists } from '../src/library/playlistExport'
import { chartFromMeasures } from '../src/music/chart'
import { parseChord } from '../src/music/chords'
import { requiredPitchClasses } from '../src/exercises/sightReading'

const chart = chartFromMeasures({ title: 't', key: 0, bpm: 120, style: 'swing' }, [['D-7'], ['G7'], ['Cmaj7'], ['Cmaj7']])
const lyrics = (abc: string) => abc.split('\n').find((line) => line.startsWith('w:'))!.slice(3)

describe('the count under the left hand', () => {
  it('says the beat on a beat and "&" between beats', () => {
    expect([0, 1.5, 2, 3, 3.5].map((beat) => countOf(beat))).toEqual(['1', '&', '3', '4', '&'])
  })
  it('is written under the struck notes only (none under rests or tied notes)', () => {
    expect(lyrics(patternAbc('bossa_bass', ['Cmaj7']))).toBe('1 & 3 4 &')
    expect(lyrics(patternAbc('charleston', ['C7']))).toBe('1 &')
    expect(lyrics(patternAbc('type_a_shells', ['D-7']))).toBe('1 3')
  })
})

describe('the left hand of each stage', () => {
  it('stage 1: the bass note, struck when the chord starts and held', () => {
    expect(leftHand(chart, 1).map((e) => [e.at, e.beats, e.pitches.length])).toEqual([[0, 4, 1], [4, 4, 1], [8, 4, 1], [12, 4, 1]])
  })
  it('stage 2: the notes the judge requires, on every beat, moving little', () => {
    const events = leftHand(chart, 2)
    expect(events).toHaveLength(16)
    for (const event of events) {
      expect(new Set(event.pitches.map((p) => p % 12))).toEqual(requiredPitchClasses(event.chord!))
    }
    const [d, g] = [events[0].pitches, events[4].pitches]
    expect(d[0] % 12).toBe(2) // the first chord in root position
    // D F C, then F G B: F stays, C falls to B, the third note moves to G
    expect(g.reduce((sum, p) => sum + Math.min(...d.map((old) => Math.abs(old - p))), 0)).toBeLessThanOrEqual(4)
  })
  it('stage 3: the pattern of the band, straight (the Charleston on 1 and the "and" of 2)', () => {
    expect(leftHand(chart, 3, 'charleston').slice(0, 2).map((e) => e.at)).toEqual([0, 1.5])
  })
  it('keeps a pickup or a chordless first bar on top of the bars asked for', () => {
    const songs = parseStudioPlaylists(readFileSync('public/leadsheets/catalog.json', 'utf8')).flatMap((list) => list.charts)
    const avalon = songs.find((song) => song.title === 'Avalon')!
    expect(excerptChart(avalon, 4).bars).toHaveLength(5)
    const abc = excerptAbc(avalon, 1, undefined, 5)
    expect(abc).toContain('%%staves {RH LH}')
    expect(abc).toContain('K:F')
  })
})

describe('spelling', () => {
  it('spells a chord\'s notes as its degrees', () => {
    const name = (pitch: number, symbol: string) => {
      const { letter, accidental } = spellInChord(pitch, parseChord(symbol)!)
      return letter + (accidental < 0 ? 'b' : accidental > 0 ? '#' : '')
    }
    expect(name(66, 'Ab7')).toBe('Gb') // the 7th of A♭7
    expect(name(70, 'A7b9')).toBe('Bb') // its ♭9
    expect(name(65, 'A7b9b13')).toBe('F') // its ♭13
    expect(name(61, 'A7')).toBe('C#') // its 3rd
    expect(chordKey(parseChord('G7')!)).toBe(0)
  })
  it('voices the first chord in root position, near C3', () => {
    expect(closestVoicing(parseChord('G7')!, null)).toEqual([55, 59, 65])
  })
})
