import { describe, expect, it } from 'vitest'
import { chartDifficulty, chordColour, difficultyOf, difficultyWhy } from '../src/music/difficulty'
import { parseChord } from '../src/music/chords'
import { makeLickChart, parseChords, parseNotes } from '../src/exercises/builder/lickCharts'
import { sortTunes } from '../src/library/sortTunes'
import type { Chart } from '../src/music/chart'
import type { Tune } from '../src/music/songs'

const info = { kind: 'exercise' as const, category: 'Test', context: '', source: 'test', license: 'CC BY 4.0', tags: [], level: 1 }

/** A chart from chords and notes written as text, at a tempo and in a style. */
function chart(chords: string, notes: string, bpm = 100, style = 'straight pop/rock', key = 0): Chart {
  return makeLickChart({ title: 'Test', chords: parseChords(chords), notes: parseNotes(notes), info, bpm, style, key })
}

const PLAIN = chart('C:4 F:4 G:4 C:4', 'C4:2 D4:2 E4:2 F4:2 G4:2 E4:2 C4:1')
const BUSY = chart('D-9:2 G7alt:2 C^7#11:2 A7b9b13:2 Dh7:2 G7#9:2 C-^7:2 Ab13:2', 'D5:8 F5:8 A5:8t C6:8t B5:8t Ab5:16 G5:16 F#5:8 Eb5:8 r:8 C6:8 A4:8 G#5:8 B4:8 D5:4', 220, 'latin')

describe('difficulty', () => {
  it('scores a plain tune low and a fast, altered, syncopated one high', () => {
    const plain = chartDifficulty(PLAIN)
    const busy = chartDifficulty(BUSY)
    expect(plain.points).toBeLessThan(20)
    expect(plain.level).toBe(1)
    expect(busy.points).toBeGreaterThan(70)
    expect(busy.points).toBeGreaterThan(plain.points)
  })

  it('counts the colour of chords: sevenths, extensions, alterations, slash basses', () => {
    expect(chordColour(parseChord('C')!)).toBe(0)
    expect(chordColour(parseChord('C7')!)).toBe(0.5)
    expect(chordColour(parseChord('C9')!)).toBe(1)
    expect(chordColour(parseChord('C7b9')!)).toBe(1.5)
    expect(chordColour(parseChord('C/E')!)).toBe(0.5)
    expect(chordColour(parseChord('Co7')!)).toBe(1)
  })

  it('rises with the tempo and with a harder style', () => {
    const slow = chartDifficulty(chart('C:4 F:4 G:4 C:4', 'C4:4 E4:4 G4:4 C5:4', 80, 'ballad')).points
    const fast = chartDifficulty(chart('C:4 F:4 G:4 C:4', 'C4:4 E4:4 G4:4 C5:4', 200, 'ballad')).points
    const latin = chartDifficulty(chart('C:4 F:4 G:4 C:4', 'C4:4 E4:4 G4:4 C5:4', 80, 'latin')).points
    expect(fast).toBeGreaterThan(slow)
    expect(latin).toBeGreaterThan(slow)
  })

  it('says what makes a piece hard, and scores a chart once', () => {
    expect(difficultyWhy(chartDifficulty(BUSY))).toMatch(/speed|chords|rhythm|melody/)
    expect(difficultyOf(BUSY)).toBe(difficultyOf(BUSY))
  })

  it('sorts a list easiest or hardest first, licks inside their category', () => {
    const tune = (id: string, c: Chart, playlist?: string): Tune => ({ id, chart: { ...c, title: id }, source: 'bundled', addedAt: 0, playlist })
    const list = [tune('b', BUSY), tune('a', PLAIN)]
    expect(sortTunes(list, 'easy', false).map((t) => t.id)).toEqual(['a', 'b'])
    expect(sortTunes(list, 'hard', false).map((t) => t.id)).toEqual(['b', 'a'])
    expect(sortTunes(list, 'list', false)).toBe(list)
    const grouped = [tune('x', BUSY, 'Scales'), tune('y', PLAIN, 'Scales'), tune('z', PLAIN, 'Triads')]
    expect(sortTunes(grouped, 'hard', true).map((t) => t.id)).toEqual(['x', 'y', 'z'])
    expect(sortTunes(grouped, 'easy', true).map((t) => t.id)).toEqual(['y', 'x', 'z'])
  })
})

describe('patterns', () => {
  it('scores a piece of one repeated figure (a prelude) lower than the same notes without the repeats', () => {
    // An arpeggio figure on a new chord each bar, the same rhythm and the same ups and downs
    const bars = ['C4', 'D4', 'B3', 'C4', 'A3', 'D4', 'B3', 'C4']
    const repeated = chart(bars.map(() => 'C:4').join(' '), bars.map((n) => `${n}:16 E4:16 G4:16 C5:16 ${n}:16 E4:16 G4:16 C5:16 ${n}:16 E4:16 G4:16 C5:16 ${n}:16 E4:16 G4:16 C5:16`).join(' '), 66, 'baroque')
    const varied = chart(bars.map(() => 'C:4').join(' '), bars.map((n, i) => i % 2
      ? `${n}:8 E4:16 G4:16 C5:8. ${n}:16 E4:4 G4:16 C5:16 ${n}:8 E4:8`
      : `C5:16 G4:8 E4:16 ${n}:8. C5:16 G4:16 E4:16 ${n}:4 C5:8 G4:8`).join(' '), 66, 'baroque')
    expect(chartDifficulty(repeated).points).toBeLessThan(chartDifficulty(varied).points)
    expect(chartDifficulty(repeated).level).toBeLessThanOrEqual(2)
  })
})
