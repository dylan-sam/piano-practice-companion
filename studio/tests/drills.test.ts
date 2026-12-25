// Practice weak spots: the drills written from the model (src/game/drills.ts)
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import bankJson from '../public/exercises/name-progression.json'
import { chordDrill, DRILL_BARS, melodyDrill, patternFit, slipDrill, topMistake } from '../src/game/drills'
import { chordKind, type SkillModel } from '../src/game/skills'
import type { Progression } from '../src/exercises/nameProgression'
import { isOneChordLick } from '../src/exercises/lickReading'
import { parseStudioPlaylists } from '../src/library/playlistExport'
import { parseChord } from '../src/music/chords'
import type { Tune } from '../src/music/songs'

const progressions = (bankJson as { progressions: Progression[] }).progressions
const licks: Tune[] = parseStudioPlaylists(readFileSync(new URL('../public/licks/licks.json', import.meta.url), 'utf8'))
  .flatMap((p) => p.charts).filter(isOneChordLick)
  .map((chart, i) => ({ id: `lick-${i}`, chart, source: 'bundled', addedAt: 0 }))
/** A random source that repeats. */
function seeded(seed = 11) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}
const blank = (): SkillModel => ({ weights: {}, slips: {}, mixed: {}, seen: 0, weak: [] })
/** An empty chart in a key. */
const blankChart = (key: number) => ({ format: 'openstand-chart' as const, version: 1 as const, title: 't', style: 'swing', key, time: [4, 4] as [number, number], bars: [] })
const symbols = (bars: { chords: { symbol: string | null }[] }[]) => bars.flatMap((bar) => bar.chords.map((c) => c.symbol!))

describe('the most common mistake', () => {
  test('a slip on minor 7 chords: twelve bars around the cycle, each the chord and its dominant', () => {
    const drill = slipDrill('third-major', 'min7', seeded())
    expect(drill.chart.bars).toHaveLength(DRILL_BARS)
    const bars = drill.chart.bars.map((bar) => bar.chords.map((c) => parseChord(c.symbol!)!))
    for (const [first, second] of bars) {
      expect(first.quality).toBe('min7')
      expect(second.quality).toBe('dom7')
      expect(second.root).toBe(first.root)
    }
    expect(new Set(bars.map(([first]) => first.root)).size).toBe(12)
    expect(drill.voicing).toBeUndefined()
  })

  test('the seventh left out is drilled with shell voicings; every kind of chord can be written', () => {
    expect(slipDrill('seventh-missing', 'dom7').voicing).toBe('shell')
    for (const kind of ['maj', 'maj6', 'maj7', 'dom7', 'alt', 'min', 'min6', 'min7', 'minMaj7', 'half', 'dim7', 'dim', 'aug', 'sus']) {
      for (const slip of ['third-major', 'third-minor', 'seventh-major', 'seventh-minor', 'fifth-natural', 'foreign']) {
        const chords = symbols(slipDrill(slip, kind).chart.bars).map((symbol) => parseChord(symbol))
        expect(chords.every((chord) => chord !== null), `${slip} on ${kind}`).toBe(true)
        expect(chordKind(chords[0]!), `${kind}`).toBe(kind)
      }
    }
  })

  test('the slip or the mix-up seen more often comes first', () => {
    const m = blank()
    m.slips['third-major|min7'] = [3, 6]
    m.mixed['10>11'] = 2
    expect(topMistake(m)).toMatchObject({ kind: 'slip', slip: 'third-major', chord: 'min7' })
    m.mixed['10>11'] = 5
    expect(topMistake(m)).toMatchObject({ kind: 'mixup', written: 10, played: 11, words: 'You play B for B♭' })
    expect(topMistake(blank())).toBeNull()
  })
})

describe('the weak spots', () => {
  test('a chord drill has twelve bars and leans to the chords the player misses', () => {
    const m = blank()
    m.weights['c:always'] = [1, 200]
    m.weights['c:chord:half'] = [-2, 80]
    m.weak = ['c:chord:half']
    const halves = (bars: { chords: { symbol: string | null }[] }[]) => symbols(bars).filter((s) => parseChord(s)?.quality === 'half').length
    const drill = chordDrill(progressions, m, seeded())
    expect(drill.chart.bars).toHaveLength(DRILL_BARS)
    expect(drill.about).toContain('half-diminished')
    // Against drills for a model that knows nothing, the weak chords come up more
    const plain = Array.from({ length: 6 }, (_, i) => halves(chordDrill(progressions, blank(), seeded(i + 2)).chart.bars))
    expect(halves(drill.chart.bars)).toBeGreaterThan(Math.max(...plain))
  })

  test('the tempo is the one at which the model expects about four in five right', () => {
    const m = blank()
    m.weights['c:always'] = [-0.5, 200]
    m.weights['c:fast'] = [-1.5, 100] // much worse when fast
    expect(chordDrill(progressions, m, seeded()).bpm).toBeLessThan(110)
    m.weights['c:fast'] = [0.2, 100]
    expect(chordDrill(progressions, m, seeded()).bpm).toBeGreaterThanOrEqual(110)
  })

  test('a melody drill is a lick over twelve bars, and a mix-up chooses the line that writes its note most', () => {
    const drill = melodyDrill(progressions, licks, blank(), seeded())!
    expect(drill.chart.bars).toHaveLength(DRILL_BARS)
    expect(drill.chart.melody).toBeUndefined() // Lick Sightreading writes the lick again
    expect(licks.some((lick) => lick.id === drill.lickId)).toBe(true)
    const mixed = melodyDrill(progressions, licks, blank(), seeded(), { written: 10, played: 11 })!
    expect(mixed.about).toContain('You play B for B♭')
    expect(melodyDrill(progressions, [], blank(), seeded())).toBeNull()
  })

  test('a key signature left out: the line stays in a key with flats, its lick chosen for the flats it writes', () => {
    const m = blank()
    m.patterns = { 'key-flat': [6, 10] }
    expect(topMistake(m)).toMatchObject({ kind: 'pattern', pattern: 'key-flat' })
    const drill = melodyDrill(progressions, licks, m, seeded(), { pattern: 'key-flat' })!
    expect([5, 10, 3, 8, 1]).toContain(drill.chart.key)
    expect(drill.about).toContain('You leave out the flats of the key signature')
    expect(drill.about).toContain('Say the key signature')
  })

  test('how well a line fits a misreading: its notes that can show it', () => {
    const chart = { ...blankChart(5), melody: { notes: [70, 72, 69, 71].map((pitch, i) => ({ bar: 0, at: i, beats: 1, pitch })) } }
    expect(patternFit(chart, 'key-flat')).toBe(0.25) // B♭ in F major
    expect(patternFit(chart, 'accidental')).toBe(0.25) // B natural in F major
  })
})
