// MusicXML export (formats/musicxmlWrite.ts): note values, chord symbols, and the shipped lead
// sheets written out and read back by the app's own import with their bars, chords and melody.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DOMParser } from '@xmldom/xmldom'
import { parseMusicXml } from '../src/formats/musicxml'
import { chartFileName, chartToMusicXml, harmonyXml, noteValues } from '../src/formats/musicxmlWrite'
import { readZip, zipFiles } from '../src/formats/zip'
import { parseStudioPlaylists } from '../src/library/playlistExport'
import { parseChord } from '../src/music/chords'
import type { Chart } from '../src/music/chart'

/** Parse XML text without a browser. */
const parse = (text: string) => new DOMParser().parseFromString(text, 'text/xml') as unknown as Document

/** A chord as heard: root, family, tensions and bass (spellings such as C^ and C^7 are the same chord). */
function heard(symbol: string | null) {
  const chord = symbol ? parseChord(symbol) : null
  // The b5 of a half-diminished chord (D-7b5, Dh7) is in the chord already
  const tensions = chord?.tensions.filter((t) => !(chord.quality === 'half' && t === 'b5')) ?? []
  return chord ? [chord.root, chord.quality, tensions.sort().join(), chord.bass].join(' ') : symbol
}

/** The chords of a chart's played bars, bar by bar, as heard and with their lengths. */
const chordsOf = (chart: Chart) => chart.bars.filter((bar) => !bar.spacer)
  .map((bar) => bar.chords.map((chord) => `${heard(chord.symbol)}:${chord.beats}`).join(' | '))

describe('note values', () => {
  it('write plain, dotted and triplet lengths with as few symbols as they can', () => {
    expect(noteValues(24).map((v) => v.type)).toEqual(['quarter'])
    expect(noteValues(36)).toEqual([{ length: 36, type: 'quarter', dot: true }])
    expect(noteValues(8)).toEqual([{ length: 8, type: 'eighth', triplet: true }])
    expect(noteValues(60).map((v) => v.length)).toEqual([48, 12]) // a half tied to an eighth
    expect(noteValues(20).map((v) => v.length)).toEqual([16, 4])
  })
})

describe('chord symbols', () => {
  it('carry the kind and the usual spelling of the suffix', () => {
    expect(harmonyXml('Bbh7', 0)).toContain('<kind text="m7b5">half-diminished</kind>')
    expect(harmonyXml('F#-7/E', 12)).toMatch(/<root-alter>1<\/root-alter>.*<kind text="m7">minor-seventh<\/kind><bass><bass-step>E<\/bass-step><\/bass><offset>12<\/offset>/)
    expect(harmonyXml(null, 0)).toContain('none')
  })
})

describe('the shipped lead sheets', () => {
  const songs = parseStudioPlaylists(readFileSync('public/leadsheets/catalog.json', 'utf8')).flatMap((list) => list.charts)

  it('come back from MusicXML with their meter, key, chords and melody', () => {
    expect(songs.length).toBeGreaterThan(50)
    for (const song of songs) {
      const back = parseMusicXml(chartToMusicXml(song), parse)
      expect(back.title).toBe(song.title)
      expect(back.composer).toBe(song.composer)
      expect([back.key, !!back.minor]).toEqual([song.key, !!song.minor])
      expect(back.time).toEqual(song.time)
      expect(chordsOf(back), song.title).toEqual(chordsOf(song))
      // Rehearsal marks are read back trimmed, six characters at most
      const marks = (bars: Chart['bars']) => bars.filter((bar) => !bar.spacer)
        .map((bar) => [!!bar.repeatStart, !!bar.repeatEnd, bar.ending ?? 0, (bar.section ?? '').trim().slice(0, 6)])
      expect(marks(back.bars), song.title).toEqual(marks(song.bars))
      // Notes are read back tied together: the same pitches at the same times
      const notes = (chart: Chart) => chart.melody!.notes.map((n) => `${n.bar}@${n.at.toFixed(2)}:${n.pitch}`)
      expect(notes(back), song.title).toEqual(notes(song))
    }
  }, 60_000)

  it('and the licks, and a chord chart without a melody, are written as scores too', () => {
    const licks = parseStudioPlaylists(readFileSync('public/licks/licks.json', 'utf8')).flatMap((list) => list.charts)
    for (const lick of licks.slice(0, 300)) {
      const back = parseMusicXml(chartToMusicXml(lick), parse)
      expect(back.melody!.notes.map((n) => n.pitch), lick.title).toEqual(lick.melody!.notes.map((n) => n.pitch))
    }
    const { melody: _melody, ...chords } = songs[0]
    const xml = chartToMusicXml(chords)
    const doc = parse(xml)
    expect(doc.getElementsByTagName('measure').length).toBe(songs[0].bars.filter((bar) => !bar.spacer).length)
    expect(doc.getElementsByTagName('harmony').length).toBeGreaterThan(0)
    expect(xml).not.toContain('<pitch>')
  }, 30_000)

  it('make safe file names', () => {
    expect(chartFileName({ ...songs[0], title: 'A/B: "C"?' }, 'musicxml')).toBe('A B C .musicxml'.replace(' .', '.'))
  })
})

describe('zip archives', () => {
  it('store files that read back as they were written', async () => {
    const encoder = new TextEncoder()
    const archive = zipFiles([{ name: 'One.musicxml', data: encoder.encode('<a/>') }, { name: 'Déjà vu.musicxml', data: encoder.encode('<b>é</b>') }])
    const zip = readZip(archive.buffer as ArrayBuffer)
    expect(zip.names).toEqual(['One.musicxml', 'Déjà vu.musicxml'])
    expect(await zip.text('Déjà vu.musicxml')).toBe('<b>é</b>')
  })
})
