import { describe, expect, test } from 'vitest'
import { parseMusic } from '../src/formats/ireal'
import { chartFromMeasures, type Chart } from '../src/music/chart'
import { practiceSections, songForm } from '../src/music/form'

/** A chart from iReal Pro's music text (bars, repeats, endings and marks as iReal writes them). */
const ireal = (music: string): Chart => ({ ...chartFromMeasures({ title: 't', style: 'swing', key: 0 }, []), ...parseMusic(music, [4, 4]) })

/** The form as letters, in playing order. */
const letters = (chart: Chart) => songForm(chart).map((part) => part.label).join(' ')

const A = 'C^7 |A-7 |D-7 |G7 |E-7 |A7 |D-7 |G7 '
const A2 = 'C^7 |A-7 |D-7 |G7 |E-7 |A7 |D-7 G7 |C6 '
const B = 'E-7 |A7 |D^7 |D^7 |D-7 |G7 |C^7 |C^7 '

describe('the form of a song', () => {
  test('rehearsal marks are followed: A A B A written out', () => {
    const chart = ireal(`[*A${A}][*A${A}][*B${B}][*A${A}Z`)
    expect(letters(chart)).toBe('A A B A')
    expect(practiceSections(chart)).toEqual([{ name: 'A', from: 0, to: 7 }, { name: 'B', from: 16, to: 23 }])
  })

  test('an A that comes back changed is A′, and is practised on its own', () => {
    const chart = ireal(`[*A${A}][*A${A2}][*B${B}][*A${A2}Z`)
    expect(letters(chart)).toBe('A A′ B A′')
    expect(practiceSections(chart).map((one) => one.name)).toEqual(['A', 'A′', 'B'])
  })

  test('a repeat with two endings is A then A′, both on the same written bars', () => {
    const chart = ireal('{*AC^7 |A-7 |D-7 |G7 |E-7 |A7 |N1D-7 |G7 }|N2D-7 G7 |C6 ][*BE-7 |A7 |D^7 |D^7 Z')
    const form = songForm(chart)
    expect(form.map((part) => part.label)).toEqual(['A', 'A′', 'B'])
    expect(form[0].from).toBe(0)
    expect(form[1].bars.slice(0, 6)).toEqual(form[0].bars.slice(0, 6)) // the same written bars, then the second ending
  })

  test('without marks, the blocks of 8 bars that come back are found', () => {
    const bars = (text: string) => text.trim().split('|').map((bar) => bar.trim().split(' '))
    const chart = chartFromMeasures({ title: 't', style: 'swing', key: 0 }, [...bars(A), ...bars(A), ...bars(B), ...bars(A2)])
    expect(letters(chart)).toBe('A A B A′')
  })

  test('an intro before the blocks is its own section', () => {
    const bars = (text: string) => text.trim().split('|').map((bar) => bar.trim().split(' '))
    const chart = chartFromMeasures({ title: 't', style: 'swing', key: 0 }, [['F7'], ['Bb7'], ...bars(A), ...bars(B), ...bars(A)])
    expect(letters(chart)).toBe('Intro A B A')
    expect(songForm(chart)[1].from).toBe(2)
  })

  test('the melody tells sections with the same chords apart', () => {
    const bars = (text: string) => text.trim().split('|').map((bar) => bar.trim().split(' '))
    const chart = chartFromMeasures({ title: 't', style: 'swing', key: 0 }, [...bars(A), ...bars(A)])
    chart.melody = { notes: Array.from({ length: 16 }, (_, bar) => ({ bar, at: 0, beats: 4, pitch: bar < 8 ? 64 : 72 })) }
    expect(letters(chart)).toBe('') // no block comes back: no form to show
    chart.melody.notes = chart.melody.notes.map((note) => ({ ...note, pitch: 64 }))
    expect(letters(chart)).toBe('A A')
  })

  test('a 12-bar blues, or a single marked section, has no form to show', () => {
    const blues = chartFromMeasures({ title: 't', style: 'swing', key: 0 },
      [['F7'], ['Bb7'], ['F7'], ['F7'], ['Bb7'], ['Bb7'], ['F7'], ['D7'], ['G-7'], ['C7'], ['F7'], ['C7']])
    expect(songForm(blues)).toEqual([])
    expect(songForm(ireal(`[*A${A}Z`))).toEqual([])
  })
})
