// Adapt the tempo (exercises/useAdaptiveTempo.ts): the tempo after a chorus
import { describe, expect, test } from 'vitest'
import { adaptedBpm } from '../src/exercises/useAdaptiveTempo'

describe('the tempo after a chorus', () => {
  test('5% faster at 92% right or more, 5% slower under 70%, the same between', () => {
    expect(adaptedBpm(120, 19, 20, [40, 300])).toBe(126)
    expect(adaptedBpm(120, 10, 20, [40, 300])).toBe(114)
    expect(adaptedBpm(120, 16, 20, [40, 300])).toBe(120)
  })
  test('2 bpm at least, within the range, and nothing with too few answers', () => {
    expect(adaptedBpm(40, 0, 10, [40, 300])).toBe(40)
    expect(adaptedBpm(30, 10, 10, [20, 300])).toBe(32)
    expect(adaptedBpm(298, 10, 10, [40, 300])).toBe(300)
    expect(adaptedBpm(120, 0, 3, [40, 300])).toBe(120)
  })
})
