// The players draw four times a beat (ui/Highlight.tsx, from OpenStand #229)
import { describe, expect, test } from 'vitest'
import { sameMoment, stepEnd } from '../src/ui/followSteps'

describe('following the band four times a beat', () => {
  const at = (measure: number, beatInBar: number) => ({ measure, chorus: 0, beatInBar, countIn: 0, ending: false, barBeats: 4, barNumber: measure })

  test('two moments in the same step of the same bar look the same', () => {
    expect(sameMoment(at(2, 1.01), at(2, 1.2))).toBe(true)
    expect(sameMoment(at(2, 1.2), at(2, 1.26))).toBe(false)
    expect(sameMoment(at(2, 1.1), at(3, 1.1))).toBe(false)
    expect(sameMoment(null, null)).toBe(true)
    expect(sameMoment(null, at(0, 0))).toBe(false)
  })

  test('the highlighter heads for the end of the step', () => {
    expect(stepEnd(0)).toBe(0.25)
    expect(stepEnd(1.1)).toBe(1.25)
    expect(stepEnd(3.99)).toBe(4)
  })
})
