// The stretch the mistake strip loops (exercises/barMistakes.ts)
import { describe, expect, test } from 'vitest'
import { hardestStretch } from '../src/exercises/barMistakes'

describe('the hardest bars', () => {
  test('the four bars with the most mistakes, trimmed to bars with mistakes', () => {
    expect(hardestStretch({ 2: 1, 3: 4, 9: 2 }, 12)).toEqual([2, 3])
    expect(hardestStretch({ 5: 1, 7: 1, 8: 1 }, 12)).toEqual([5, 8])
    expect(hardestStretch({ 11: 3 }, 12)).toEqual([11, 11]) // the last bar
  })
  test('none without mistakes; of equal stretches, the first', () => {
    expect(hardestStretch({}, 8)).toBeNull()
    expect(hardestStretch({ 1: 2, 6: 2 }, 8)).toEqual([1, 1])
  })
})
