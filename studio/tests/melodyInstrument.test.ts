// The melody's instrument, chosen in the Mixer: kept in the browser, the saxophone until another is chosen.
import { beforeEach, describe, expect, it } from 'vitest'
import { MELODY_INSTRUMENTS, melodyInstrument, melodyInstrumentProgram, saveMelodyInstrument } from '../src/audio/melodyInstrument'
import { arrange, CHANNELS } from '../src/engine/arrange'
import { getStyle } from '../src/styles'
import type { Chart } from '../src/music/chart'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  Object.assign(globalThis, { localStorage: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) } })
})

describe('the melody instrument', () => {
  it('offers five instruments, the saxophone first and by default', () => {
    expect(MELODY_INSTRUMENTS.map((item) => item.name)).toEqual(['Saxophone', 'Piano', 'Violin', 'Guitar', 'Flute'])
    expect([melodyInstrument(), melodyInstrumentProgram()]).toEqual(['sax', 65])
  })

  it('keeps the choice, and ignores a value it does not know', () => {
    saveMelodyInstrument('violin')
    expect([melodyInstrument(), melodyInstrumentProgram()]).toEqual(['violin', 40])
    store.set('eartraining:melody-instrument', '"banjo"')
    expect(melodyInstrument()).toBe('sax')
  })

  it("writes the chosen instrument into an arrangement's melody track", () => {
    saveMelodyInstrument('flute')
    const chart: Chart = { format: 'openstand-chart', version: 1, title: 'T', style: 'swing', key: 0, bpm: 120, time: [4, 4],
      bars: [{ chords: [{ symbol: 'C', beats: 4 }], cells: 4 }], melody: { notes: [{ bar: 0, at: 0, beats: 4, pitch: 72 }], program: 65 } }
    const { tracks } = arrange(chart, getStyle('swing'), 0, 1)
    expect(tracks.find((track) => track.channel === CHANNELS.melody)?.program).toBe(73)
  })
})
