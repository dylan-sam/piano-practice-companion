// Corrections made while building the shipped lead sheets (scripts/leadSheetCatalog.ts)
import { describe, expect, it } from 'vitest'
import { chordsOnBeats } from '../scripts/leadSheetCatalog'
import type { BarChord, Chart } from '../src/music/chart'

/** A 4/4 chart with the given bars of chords. */
function chartOf(...bars: BarChord[][]): Chart {
  return {
    format: 'openstand-chart', version: 1, title: 't', style: 'swing', key: 5, bpm: 120, time: [4, 4],
    bars: bars.map((chords) => ({ chords, cells: 4 })),
  }
}

/** The bars of a chart as "symbol:beats" text. */
const barsText = (chart: Chart) => chart.bars.map((b) => b.chords.map((c) => `${c.symbol}:${c.beats}`).join(' '))

describe('chordsOnBeats', () => {
  it('drops a chord that lasts half a beat into the bar (Honeysuckle Rose)', () => {
    const chart = chartOf([{ symbol: 'C7', beats: 0.5 }, { symbol: 'G-7', beats: 1.5 }, { symbol: 'C7', beats: 2 }])
    expect(chordsOnBeats(chart)).toHaveLength(1)
    expect(barsText(chart)).toEqual(['G-7:2 C7:2'])
  })

  it('moves a change on an off-beat to the middle of the bar', () => {
    const late = chartOf([{ symbol: 'G-7', beats: 2.5 }, { symbol: 'C7', beats: 1.5 }])
    const early = chartOf([{ symbol: 'Bh7', beats: 1.5 }, { symbol: 'E7', beats: 2.5 }])
    chordsOnBeats(late)
    chordsOnBeats(early)
    expect(barsText(late)).toEqual(['G-7:2 C7:2'])
    expect(barsText(early)).toEqual(['Bh7:2 E7:2'])
  })

  it('keeps changes on beats 2 and 4', () => {
    const chart = chartOf([{ symbol: 'A-7', beats: 1 }, { symbol: 'D7', beats: 3 }])
    expect(chordsOnBeats(chart)).toEqual([])
    expect(barsText(chart)).toEqual(['A-7:1 D7:3'])
  })

  it('moves a push on the last "and" into an empty next bar', () => {
    const chart = chartOf([{ symbol: 'C-7', beats: 3.5 }, { symbol: 'F7', beats: 0.5 }], [])
    chordsOnBeats(chart)
    expect(barsText(chart)).toEqual(['C-7:4', 'F7:4'])
  })
})
