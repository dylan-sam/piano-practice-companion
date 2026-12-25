// What makes chords and notes hard, the slips and the mix-ups (src/game/skills.ts)
import { describe, expect, test } from 'vitest'
import {
  chance, chordKind, chordSlips, chordTraits, frequentPatterns, frequentSlips, misreading, mixUps, noteTraits, observeChord, observeHold, observeNote,
  observeTiming, patternWords, slipWords, spotWords, strongSpots, weakSpots, type SkillModel,
} from '../src/game/skills'
import { parseChord } from '../src/music/chords'

const chord = (symbol: string) => parseChord(symbol)!
const blank = (): SkillModel => ({ weights: {}, slips: {}, mixed: {}, seen: 0, weak: [] })
/** A random source that repeats (the model's test player is the same each run). */
function seeded(seed = 7) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}
/** The keys of a chord, from note names above middle C. */
const keys = (...names: number[]) => new Set(names.map((pc) => 60 + pc))

describe('the model learns what is hard', () => {
  test('a player who misses half-diminished chords and short ones gets them as weak spots, not the rest', () => {
    const m = blank()
    const random = seeded()
    const symbols = ['C^7', 'D-7', 'G7', 'Bh7', 'E7', 'A-7', 'F^7', 'Eh7']
    for (let i = 0; i < 600; i++) {
      const c = chord(symbols[i % symbols.length])
      const beats = i % 3 === 0 ? 2 : 4
      const hard = (c.quality === 'half' ? 0.55 : 0) + (beats === 2 ? 0.3 : 0)
      observeChord(c, random() > 0.08 + hard, new Set(), { beats, bpm: 120 }, m, false)
    }
    const weak = weakSpots(m)
    expect(weak[0]).toBe('c:chord:half')
    expect(weak).toContain('c:short')
    expect(weak).not.toContain('c:chord:maj7')
    // The model expects a half-diminished chord to go worse than a major seventh
    const half = chance(m, chordTraits(chord('Bh7'), { beats: 4, bpm: 120 }))
    const major = chance(m, chordTraits(chord('C^7'), { beats: 4, bpm: 120 }))
    expect(half).toBeLessThan(major - 0.2)
    expect(strongSpots(m)).not.toContain('c:chord:half')
  })

  test('chord traits: kind, black-key root, length, root movement, voicing, tempo', () => {
    expect(chordKind(chord('G7b9'))).toBe('alt')
    expect(chordKind(chord('G13'))).toBe('dom7')
    expect(chordKind(chord('C5'))).toBeNull()
    const traits = chordTraits(chord('Bb7'), { beats: 2, before: chord('F-7'), bpm: 240, voicing: 'shell' })
    expect(traits).toEqual(['c:chord:dom7', 'c:black', 'c:short', 'c:move:fourth', 'c:voicing:shell', ['c:fast', 1]])
  })

  test('note traits: interval, black key, triplet or off the beat, length, staff', () => {
    expect(noteTraits(70, { at: 1 / 3, beats: 1 / 3, before: 62, bpm: 120 }))
      .toEqual(['n:leap', 'n:black', 'n:triplet', 'n:short', ['n:fast', 0]])
    expect(noteTraits(84, { at: 2.5, beats: 1, before: 83, bpm: 120 })).toEqual(['n:step', 'n:offbeat', 'n:ledger', ['n:fast', 0]])
  })

  test('the spots are said in words', () => {
    expect(spotWords('c:chord:half')).toBe('half-diminished chords (m7♭5)')
    expect(spotWords('n:wide')).toBe('leaps wider than a sixth')
  })
})

describe('what was played instead', () => {
  const made = (symbol: string, played: Set<number>) => chordSlips(chord(symbol), played).filter((s) => s.made).map((s) => s.slip)

  test('the slips are read from the keys held', () => {
    expect(made('C-7', keys(0, 4, 7, 10))).toEqual(['third-major'])
    expect(made('C^7', keys(0, 3, 7, 11))).toEqual(['third-minor'])
    expect(made('G7', new Set([67, 71, 74]))).toEqual(['seventh-missing'])
    expect(made('C^7', keys(0, 4, 7, 10))).toEqual(['seventh-minor'])
    expect(made('C-7', keys(0, 3, 7, 11))).toEqual(['seventh-major'])
    expect(made('Ch7', keys(0, 3, 7, 10))).toEqual(['fifth-natural'])
    expect(made('C7b9', keys(0, 4, 7, 10, 1 + 12))).toEqual([]) // a written b9 is a colour, not a slip
    expect(made('C7', keys(0, 4, 7, 10, 1 + 12))).toEqual(['foreign']) // not written: the judge refuses it
    expect(made('C7', keys(0, 4, 6, 10))).toEqual(['foreign'])
    // A #9 is allowed on C7#9: its minor third is no slip
    expect(made('C7#9', keys(0, 4, 3 + 12, 10))).toEqual([])
  })

  test('a slip made often on a kind of chord is reported, counted against its chances', () => {
    const m = blank()
    for (let i = 0; i < 10; i++) {
      const wrong = i % 2 === 0
      observeChord(chord('D-7'), !wrong, wrong ? new Set([62, 66, 69, 72]) : new Set([62, 65, 69, 72]), { beats: 4, bpm: 120 }, m, false)
    }
    const slips = frequentSlips(m)
    expect(slips[0]).toMatchObject({ slip: 'third-major', kind: 'min7' })
    expect(slips[0].share).toBeGreaterThan(0.4)
    expect(slipWords('third-major', 'min7')).toBe('You play a major third on minor 7 chords')
    // A chord nothing was played for says nothing of slips
    const quiet = blank()
    observeChord(chord('D-7'), false, new Set(), { beats: 4, bpm: 120 }, quiet, false)
    expect(quiet.slips).toEqual({})
  })

  test('melody notes played for others stand out once they repeat', () => {
    const m = blank()
    for (let i = 0; i < 3; i++) observeNote(70, false, 71, { at: 0, beats: 1, bpm: 120 }, m, false) // B for Bb
    observeNote(62, false, 64, { at: 0, beats: 1, bpm: 120 }, m, false) // once only
    observeNote(65, false, 77, { at: 0, beats: 1, bpm: 120 }, m, false) // an octave off: the same note
    expect(mixUps(m).map(([written, played]) => [written, played])).toEqual([[10, 11]])
  })
})

describe('why melody notes go wrong (after Reprise\'s mistake patterns)', () => {
  const inKey = (majorPc: number) => ({ majorPc, minorPc: null })
  test('a key played for a written note is explained by how the note was misread', () => {
    // F major: B♭ played as B; G major: F♯ played as F
    expect(misreading(70, 71, inKey(5))).toBe('key-flat')
    expect(misreading(66, 65, inKey(7))).toBe('key-sharp')
    // An accidental written before the note: B♭ played as B in C major; a natural sign in F major, B played as B♭
    expect(misreading(70, 71, inKey(0))).toBe('accidental')
    expect(misreading(71, 70, inKey(5))).toBe('accidental')
    // E in C major read one step or a third too high or too low on the staff
    expect(misreading(64, 65, inKey(0))).toBe('step-up')
    expect(misreading(64, 62, inKey(0))).toBe('step-down')
    expect(misreading(64, 67, inKey(0))).toBe('third-up')
    expect(misreading(64, 60, inKey(0))).toBe('third-down')
    // Any octave counts: F4 for E5 is still a step up; when the octave counts, C4 for C5 is an octave off
    expect(misreading(76, 65, inKey(0))).toBe('step-up')
    expect(misreading(72, 60, inKey(0), false)).toBe('octave')
    // Nothing explains E♭ for E in C major
    expect(misreading(64, 63, inKey(0))).toBeNull()
  })

  test('a key signature left out again and again is said in words, a slip now and then is not', () => {
    const m = blank()
    const context = { at: 0, beats: 1, bpm: 100, staff: inKey(5) }
    for (let i = 0; i < 12; i++) observeNote(70, i % 2 === 0, i % 2 === 0 ? undefined : 71, context, m, false)
    expect(frequentPatterns(m).map((one) => one.pattern)).toContain('key-flat')
    expect(frequentPatterns(m)[0].words).toBe(patternWords('key-flat'))
    const once = blank()
    for (let i = 0; i < 12; i++) observeNote(70, i !== 3, i === 3 ? 71 : undefined, context, once, false)
    expect(frequentPatterns(once)).toEqual([])
  })

  test('misreadings of the staff are counted against the notes played wrong', () => {
    const m = blank()
    const context = { at: 0, beats: 1, bpm: 100, staff: inKey(0) }
    for (let i = 0; i < 30; i++) observeNote(64, i % 5 !== 0, i % 5 === 0 ? 65 : undefined, context, m, false)
    expect(frequentPatterns(m).map((one) => one.pattern)).toEqual(['step-up'])
  })

  test('notes played ahead of the band, and long notes let go too early', () => {
    const m = blank()
    for (let i = 0; i < 40; i++) observeTiming(-60, m, false)
    observeTiming(-900, m, false) // a slip far off does not count
    expect(frequentPatterns(m).map((one) => one.words)).toEqual(['You play ahead of the band (60 ms early on average)'])
    const held = blank()
    for (let i = 0; i < 6; i++) observeHold(4, 1.2, held, false)
    observeHold(1, 0.1, held, false) // a short note is not held
    expect(frequentPatterns(held).map((one) => one.pattern)).toEqual(['short'])
  })
})
