// Interval & Chord Invaders: questions, answers played on keys, and the marching wave
import { describe, expect, test } from 'vitest'
import { choicesOf, DEFAULT_INVADERS, formationBottom, keysAnswer, makeQuestion, march, newWave, pickTarget, points, ROWS, type InvadersSettings } from '../src/game/invaders/invaders'

/** A random source that gives the numbers listed, then 0. */
const numbers = (...list: number[]) => () => list.shift() ?? 0

describe('questions', () => {
  test('an interval sounds two notes the interval apart, up, down or together', () => {
    const up = makeQuestion({ ...DEFAULT_INVADERS, intervals: ['P5'], direction: 'up' }, 0, numbers(0, 0))
    expect(up).toMatchObject({ answer: 'P5', together: false })
    expect(up.notes[1] - up.notes[0]).toBe(7)
    const down = makeQuestion({ ...DEFAULT_INVADERS, intervals: ['M3'], direction: 'down' }, 0, numbers(0, 0))
    expect(down.notes[0] - down.notes[1]).toBe(4)
    expect(makeQuestion({ ...DEFAULT_INVADERS, intervals: ['M3'], direction: 'together' }, 0).together).toBe(true)
  })

  test('a chord is the Roman numeral of the key, with its bass', () => {
    const settings: InvadersSettings = { ...DEFAULT_INVADERS, mode: 'chords', chords: ['V7'] }
    const q = makeQuestion(settings, 2) // D major: A7
    expect(q.symbol).toBe('A7')
    expect(q.notes.map((n) => n % 12)).toEqual([9, 9, 1, 4, 7])
    expect(choicesOf({ ...settings, chords: ['V', 'I', 'ii'] })).toEqual(['I', 'ii', 'V'])
  })

  test('keys answer: the second note in any octave, a chord in any voicing', () => {
    const up = makeQuestion({ ...DEFAULT_INVADERS, intervals: ['P5'], direction: 'up' }, 0, numbers(0, 0))
    expect(keysAnswer(up, new Set([up.notes[1] + 12]), up.notes[1] + 12)).toBe(true)
    expect(keysAnswer(up, new Set([up.notes[1] + 1]), up.notes[1] + 1)).toBe(false)
    const chord = makeQuestion({ ...DEFAULT_INVADERS, mode: 'chords', chords: ['ii'] }, 0) // D-
    expect(keysAnswer(chord, new Set([62, 65]), 65)).toBeNull()
    expect(keysAnswer(chord, new Set([65, 69, 74]), 74)).toBe(true)
    expect(keysAnswer(chord, new Set([64, 67, 72]), 72)).toBe(false)
  })
})

describe('the wave', () => {
  test('it marches, turns at a side a little lower, and sinks', () => {
    const wave = newWave(1)
    const later = march(wave, 0.5)
    expect(later.x).toBeGreaterThan(wave.x)
    expect(later.y).toBeGreaterThan(wave.y)
    const atSide = march({ ...wave, x: 0.399 }, 0.5)
    expect(atSide.dir).toBe(-1)
    expect(formationBottom(wave)).toBeGreaterThan(wave.y)
  })

  test('the invader asking is one of the lowest alive; hits score more when fast and in a combo', () => {
    const wave = newWave(1)
    expect(pickTarget(wave)!.row).toBe(ROWS - 1)
    for (const i of wave.invaders) if (i.row === ROWS - 1) i.alive = false
    expect(pickTarget(wave)!.row).toBe(ROWS - 2)
    expect(points(false, 1)).toBe(100)
    expect(points(true, 3)).toBe(450)
    expect(points(true, 9)).toBe(600)
  })
})
