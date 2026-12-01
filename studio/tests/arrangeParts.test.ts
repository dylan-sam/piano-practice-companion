// The band's parts: a chord screen leaves a lead sheet's melody out
import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'

test('a lead sheet keeps its melody, unless the melody is left out (Chord Sightreading)', () => {
  const chart = { ...chartFromMeasures({ title: 't', style: 'swing', key: 0, bpm: 120 }, [['C^7'], ['G7']]), melody: { notes: [{ bar: 0, at: 0, beats: 1, pitch: 72 }] } }
  const names = (melody?: boolean) => arrange(chart, getStyle('swing'), 0, 1, {}, null, { melody }).tracks.map((t) => t.name)
  expect(names()).toContain('Melody')
  expect(names(false)).not.toContain('Melody')
})

test('the melody swings from each bar\'s start like the band, and stays straight in 6/8', async () => {
  const { melodyOccurrences } = await import('../src/engine/melody')
  const { buildTimeline } = await import('../src/engine/timeline')
  // A pickup of half a beat, then a bar of eighths: its downbeat stays on the beat
  const chart = { ...chartFromMeasures({ title: 't', style: 'swing', key: 0, bpm: 120 }, [['C'], ['C']]), melody: { notes: [
    { bar: 0, at: 0, beats: 0.5, pitch: 72 }, { bar: 1, at: 0, beats: 0.5, pitch: 74 }, { bar: 1, at: 0.5, beats: 0.5, pitch: 76 },
  ] } }
  chart.bars[0] = { ...chart.bars[0], partial: true, time: [1, 8] }
  const timeline = buildTimeline(chart, 0, 1, { countIn: false })
  const notes = melodyOccurrences(chart, timeline, 2 / 3)
  const bar2 = timeline.bars[1].start
  expect(notes[1].start).toBeCloseTo(bar2)
  expect(notes[2].start).toBeCloseTo(bar2 + 2 / 3)
  // 6/8: straight eighths
  const jig = { ...chartFromMeasures({ title: 'j', style: 'swing', key: 0, bpm: 120 }, [['C']]), time: [6, 8] as [number, number], melody: { notes: [
    { bar: 0, at: 0, beats: 0.5, pitch: 72 }, { bar: 0, at: 0.5, beats: 0.5, pitch: 74 },
  ] } }
  const straight = melodyOccurrences(jig, buildTimeline(jig, 0, 1, { countIn: false }), 2 / 3)
  expect(straight[1].start - straight[0].start).toBeCloseTo(0.5)
})
