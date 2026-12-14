// What is missed and got right, item by item (game/recall.ts): rests after three right answers in a
// row, the probabilistic focus that favours mistakes without always asking the same one, and the
// counts brought in from the old mistake stores
import { beforeEach, describe, expect, test } from 'vitest'
import {
  acceptance, focusPick, focusWeight, recallCounts, recallItems, recordRecall, reloadRecall, RESTS_MS, worstItems,
} from '../src/game/recall'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  reloadRecall()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } })
})

/** A random source from a seed (a small linear congruential generator), for long runs. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

describe('recall', () => {
  test('a missed item rests after three right answers in a row (1, 2, 3, then 7 days), and a miss brings it back', () => {
    const now = 1_000_000
    recordRecall('chords', '0:major', false, now)
    for (let i = 0; i < 3; i++) recordRecall('chords', '0:major', true, now)
    const first = recallItems('chords')['0:major']
    expect(first.restUntil).toBe(now + RESTS_MS[0])
    expect(recallCounts('chords', now)).toEqual({ toWork: 0, resting: 1 })
    expect(recallCounts('chords', now + RESTS_MS[0])).toEqual({ toWork: 1, resting: 0 }) // back after its rest
    const later = now + RESTS_MS[0]
    for (let i = 0; i < 3; i++) recordRecall('chords', '0:major', true, later)
    expect(recallItems('chords')['0:major'].restUntil).toBe(later + RESTS_MS[1]) // two days the second time
    // Then 3 days, then a week every time
    let time = later + RESTS_MS[1]
    for (const days of [3, 7, 7, 7]) {
      for (let i = 0; i < 3; i++) recordRecall('chords', '0:major', true, time)
      expect(recallItems('chords')['0:major'].restUntil - time).toBe(days * 86_400_000)
      time = recallItems('chords')['0:major'].restUntil
    }
    recordRecall('chords', '0:major', false, later + 1)
    expect(recallItems('chords')['0:major']).toMatchObject({ restUntil: 0, box: 0, streak: 0 })
  })

  test('accepts a resting item one time in ten, and an item just answered less often', () => {
    const now = 5_000
    recordRecall('notes', '60', false, now)
    const recall = recallItems('notes')['60']
    expect(acceptance(recall, recall.last, now)).toBeCloseTo(0.33)
    expect(acceptance(recall, recall.last + 6, now)).toBe(1)
    expect(acceptance({ ...recall, restUntil: now + 1 }, recall.last + 6, now)).toBeCloseTo(0.1)
    expect(acceptance(undefined, 0, now)).toBe(1)
  })

  test('picks the most missed more often, never always, and leaves room for the rest', () => {
    const random = seeded(7)
    for (let i = 0; i < 10; i++) recordRecall('invaders', 'often', false)
    for (let i = 0; i < 2; i++) recordRecall('invaders', 'sometimes', false)
    recordRecall('invaders', 'once', false)
    const picks = new Map<string, number>()
    let usual = 0
    let repeats = 0
    let previous: string | null = null
    for (let i = 0; i < 2000; i++) {
      const item = focusPick('invaders', () => true, random)
      const asked = item ?? 'usual'
      if (item === null) usual++
      else picks.set(item, (picks.get(item) ?? 0) + 1)
      if (asked !== 'usual' && asked === previous) repeats++
      previous = asked
      // The answer: right half the time, so nothing rests for long in this run
      recordRecall('invaders', asked, random() < 0.5)
    }
    expect(picks.get('often')!).toBeGreaterThan(picks.get('sometimes')!)
    expect(picks.get('sometimes')!).toBeGreaterThan(0)
    expect(picks.get('once')!).toBeGreaterThan(0)
    expect(usual).toBeGreaterThan(500) // the exercise's own draw, items never missed included
    expect(repeats / 2000).toBeLessThan(0.25) // rarely the same mistake twice running
  })

  test('weighs items for an exercise that weighs its own choices', () => {
    expect(focusWeight('chords', 'never')).toBe(1)
    for (let i = 0; i < 4; i++) recordRecall('chords', 'missed', false)
    for (let i = 0; i < 8; i++) recordRecall('chords', 'x', true)
    expect(focusWeight('chords', 'missed')).toBeGreaterThan(1)
    expect(worstItems('chords').map((w) => w.item)).toEqual(['missed'])
  })

  test('brings in the mistake counts kept before', () => {
    store.set('eartraining:game:mistakes', JSON.stringify({ survival: { 'chord:2:4': 3 } }))
    store.set('eartraining:sightreading:mistakes', JSON.stringify({ '7:major': 2 }))
    reloadRecall()
    expect(recallItems('survival')['chord:2:4']).toMatchObject({ misses: 3, weight: 3 })
    expect(recallItems('chords')['7:major']).toMatchObject({ misses: 2, weight: 2 })
  })
})
