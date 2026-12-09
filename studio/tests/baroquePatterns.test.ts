// The Baroque band's piano patterns in every meter: basso continuo and Bach's figure

import { describe, expect, it } from 'vitest'
import { figureGroups, generatePianoPattern, PIANO_PATTERNS } from '../src/engine/pianoPatterns'
import { buildTimeline } from '../src/engine/timeline'
import { CHANNELS } from '../src/engine/arrange'
import type { Chart } from '../src/music/chart'

const TICKS = 480 // ticks per beat (events.ts)
const chartIn = (time: [number, number]): Chart => ({ format: 'openstand-chart', version: 1, title: 'T', style: 'baroque', key: 0, bpm: 60, time,
  bars: [{ chords: [{ symbol: 'C', beats: time[0] * 4 / time[1] }], cells: 4 }] })
// The beats of the bar the pattern's piano notes start on
const onsets = (id: string, time: [number, number]) => {
  const pattern = PIANO_PATTERNS.find((item) => item.id === id)!
  const timeline = buildTimeline(chartIn(time), 0, 1, { countIn: false, ending: false })
  const start = timeline.bars[0].start
  return [...new Set(generatePianoPattern(timeline, pattern, 0.5).filter((event) => event.channel === CHANNELS.comp && event.velocity > 0)
    .map((event) => event.tick / TICKS - start))].sort((a, b) => a - b)
}

describe('Baroque patterns fit the meter', () => {
  it('groups the figure by the meter', () => {
    expect(figureGroups(4)).toEqual([2, 2])
    expect(figureGroups(3)).toEqual([3])
    expect(figureGroups(2)).toEqual([2])
    expect(figureGroups(5)).toEqual([3, 2])
    expect(figureGroups(3, true)).toEqual([1.5, 1.5]) // 6/8
  })

  it('strikes the continuo chord on each beat, or each dotted quarter in 6/8', () => {
    expect(onsets('basso_continuo', [4, 4])).toEqual([0, 1, 2, 3])
    expect(onsets('basso_continuo', [3, 4])).toEqual([0, 1, 2])
    expect(onsets('basso_continuo', [6, 8])).toEqual([0, 1.5])
  })

  it('breaks the chord in sixteenths after an eighth\'s rest, through each group', () => {
    expect(onsets('bach_figure', [4, 4])).toEqual([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2.5, 2.75, 3, 3.25, 3.5, 3.75])
    expect(onsets('bach_figure', [3, 4])).toEqual([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75])
    expect(onsets('bach_figure', [6, 8])).toEqual([0.5, 0.75, 1, 1.25, 2, 2.25, 2.5, 2.75])
  })
})
