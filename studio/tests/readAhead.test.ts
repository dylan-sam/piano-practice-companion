import { describe, expect, it } from 'vitest'
import { readAheadEnd } from '../src/exercises/readAhead'

describe('read ahead', () => {
  it('reaches the end of the beat, the next beat, the bar line or the next bar line', () => {
    expect(readAheadEnd('off', 1.5, 4)).toBeNull()
    expect(readAheadEnd('beat', 1.5, 4)).toBe(2)
    expect(readAheadEnd('beats', 1.5, 4)).toBe(3)
    expect(readAheadEnd('beats', 3.2, 4)).toBe(5) // into the next bar
    expect(readAheadEnd('bar', 0.1, 3)).toBe(3)
    expect(readAheadEnd('bars', 0.1, 3)).toBe(6) // to the end of the next bar
    expect(readAheadEnd('beat', 2, 4)).toBe(3) // on a beat: that beat is covered too
  })
})
