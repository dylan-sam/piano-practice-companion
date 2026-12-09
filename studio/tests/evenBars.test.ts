// Even bar widths: the widths shared out on a staff line, and where a drawn x lands

import { describe, expect, it } from 'vitest'
import { evenWidths, mapX } from '../src/ui/evenBars'

describe('evenWidths', () => {
  it('gives every bar the same width when none is too crowded', () => {
    const widths = evenWidths([100, 200, 150, 150])
    widths.forEach((width) => expect(width).toBeCloseTo(150, 3))
  })

  it('keeps a crowded bar at its smallest width, the others sharing the rest', () => {
    const widths = evenWidths([400, 100, 100, 100])
    expect(widths[0]).toBeCloseTo(280, 3) // 70% of 400
    widths.slice(1).forEach((width) => expect(width).toBeCloseTo(140, 3))
    expect(widths.reduce((a, b) => a + b, 0)).toBeCloseTo(700, 3)
  })
})

describe('mapX', () => {
  // Two bars: 0-100 made 150 wide, then a bar line 100-102, then 102-302 made 150 wide
  const regions = [{ start: 0, end: 100, to: 0, width: 150 }, { start: 102, end: 302, to: 152, width: 150 }]

  it('stretches the positions inside a bar', () => {
    expect(mapX(regions, 50)).toBeCloseTo(75)
    expect(mapX(regions, 202)).toBeCloseTo(227)
  })

  it('moves a bar line with the end of the bar before it, and leaves the line opening alone', () => {
    expect(mapX(regions, 101)).toBeCloseTo(151)
    expect(mapX(regions, -20)).toBe(-20)
    expect(mapX(regions, 310)).toBeCloseTo(310)
  })
})
