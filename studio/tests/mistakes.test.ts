// The games' mistakes (game/mistakes.ts): kept and taken off, the worst ones, and the focus that
// brings them back in Survival and Interval & Chord Invaders
import { beforeEach, describe, expect, test } from 'vitest'
import { focusPick, mistakeCounts, recordMiss, recordRight, worstMistakes } from '../src/game/mistakes'
import { FOCUS_SHARE, recallItems, reloadRecall } from '../src/game/recall'
import { DEFAULT_SURVIVAL, itemAllowed, itemLabel as survivalLabel, makeTarget, nextTarget, targetOfItem } from '../src/game/survival/survival'
import { DEFAULT_INVADERS, itemLabel as invadersLabel, makeQuestion, questionItem } from '../src/game/invaders/invaders'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  reloadRecall()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } })
})

// A random source that gives the numbers listed, then 0.5
const numbers = (...list: number[]) => () => list.shift() ?? 0.5

describe('remembering mistakes', () => {
  test('a miss is kept, a right answer takes some weight off, and right answers alone are no mistakes', () => {
    recordMiss('invaders', 'intervals:M3')
    recordMiss('invaders', 'intervals:M3')
    recordMiss('invaders', 'intervals:P5')
    recordRight('invaders', 'intervals:P5')
    recordRight('invaders', 'intervals:P4') // never missed: no mistake
    expect(worstMistakes('invaders').map((m) => m.item)).toEqual(['intervals:M3', 'intervals:P5'])
    expect(recallItems('invaders')['intervals:P5'].weight).toBe(0.75)
    expect(mistakeCounts('invaders')).toEqual({ toWork: 2, resting: 0 })
    expect(mistakeCounts('survival')).toEqual({ toWork: 0, resting: 0 })
  })

  test('the worst mistakes come most missed first', () => {
    for (const [item, times] of [['chord:0:0', 1], ['chord:2:4', 3], ['interval:7:down', 2], ['scale:7:6', 1]] as const) {
      for (let i = 0; i < times; i++) recordMiss('survival', item)
    }
    expect(worstMistakes('survival').map((m) => m.item)).toEqual(['chord:2:4', 'interval:7:down', 'chord:0:0'])
  })
})

describe('the focus', () => {
  test('takes a mistake more than half the time, only among those allowed', () => {
    for (const [item, times] of [['a', 1], ['b', 3], ['c', 5]] as const) for (let i = 0; i < times; i++) recordMiss('invaders', item)
    for (let i = 0; i < 8; i++) recordRight('invaders', 'other') // the mistakes were not answered just now
    expect(focusPick('invaders', () => true, numbers(FOCUS_SHARE + 0.01))).toBeNull() // the rest: as usual
    expect(focusPick('invaders', () => true, numbers(0, 0, 0))).toBe('a')
    expect(focusPick('invaders', (item) => item !== 'c', numbers(0, 0.99, 0))).toBe('b')
    expect(focusPick('invaders', () => false, numbers(0, 0, 0))).toBeNull()
  })

  test('Survival: every target is remembered as an item that gives the same target back', () => {
    for (const kind of ['chord', 'scale'] as const) {
      for (let i = 0; i < 20; i++) {
        const target = makeTarget(kind, { ...DEFAULT_SURVIVAL, roots: 'all' })
        expect(targetOfItem(target.item, DEFAULT_SURVIVAL)).toEqual(target)
      }
    }
    const interval = makeTarget('interval', DEFAULT_SURVIVAL)
    expect(targetOfItem(interval.item, DEFAULT_SURVIVAL)?.interval).toMatchObject({ semitones: interval.interval!.semitones, up: interval.interval!.up })
  })

  test('Survival: the settings decide which mistakes may come back', () => {
    expect(itemAllowed('chord:1:0', DEFAULT_SURVIVAL)).toBe(false) // D♭: only natural roots
    expect(itemAllowed('chord:1:0', { ...DEFAULT_SURVIVAL, roots: 'all' })).toBe(true)
    expect(itemAllowed('chord:2:6', { ...DEFAULT_SURVIVAL, sevenths: false })).toBe(false) // Dø7 without 7th chords
    expect(itemAllowed('scale:2:0', { ...DEFAULT_SURVIVAL, kinds: ['chord'] })).toBe(false)
    expect(itemAllowed('interval:13:up', DEFAULT_SURVIVAL)).toBe(false) // not an interval of the game
  })

  test('Survival: with the focus on, the next enemy carries a mistake when the dice say so', () => {
    recordMiss('survival', 'chord:2:4')
    for (let i = 0; i < 8; i++) recordRight('survival', 'chord:0:0')
    expect(nextTarget({ ...DEFAULT_SURVIVAL, focus: true }, numbers(0, 0, 0)).symbol).toBe('D-7')
    expect(nextTarget({ ...DEFAULT_SURVIVAL, focus: false }, numbers(0, 0, 0)).item).not.toBe('chord:2:4')
  })

  test('Invaders: with the focus on, a question asks a mistake among the answers chosen', () => {
    const settings = { ...DEFAULT_INVADERS, focus: true }
    for (let i = 0; i < 4; i++) recordMiss('invaders', questionItem('intervals', 'P5'))
    for (let i = 0; i < 9; i++) recordMiss('invaders', questionItem('intervals', 'm7')) // m7 is not chosen
    for (let i = 0; i < 8; i++) recordRight('invaders', 'other')
    expect(makeQuestion(settings, 0, numbers(0, 0, 0)).answer).toBe('P5')
    expect(makeQuestion({ ...settings, mode: 'chords' }, 0, numbers(0, 0, 0)).answer).toBe('I') // no chord mistakes: as usual
  })

  test('items are written as the games write them', () => {
    expect(survivalLabel('chord:6:6')).toBe('G♭ø7')
    expect(survivalLabel('scale:7:6')).toBe('G Locrian')
    expect(survivalLabel('interval:7:down')).toBe('↓P5')
    expect(survivalLabel('chord:x')).toBeNull()
    expect(invadersLabel('chords:V7')).toBe('V7')
    expect(invadersLabel('intervals:nope')).toBeNull()
  })
})
