// The MusicXML files the app exports (Export > MusicXML) are valid MusicXML 4.0: each is checked
// against the official schema (tests/musicxml-schema, from the W3C Music Notation Community
// Group, with its two imports read from the folder). The songs shipped with the app, the lesson
// songs, the Bach parts, the licks, the exercises of the lessons, and a chart with every marking.

import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { validateXML, type XMLFileInfo } from 'xmllint-wasm'
import bundled from '../public/leadsheets/catalog.json'
import lessonSongs from '../public/leadsheets/lessons.json'
import bachParts from '../public/leadsheets/bach-parts.json'
import licks from '../public/licks/licks.json'
import { chartToMusicXml } from '../src/formats/musicxmlWrite'
import { buildExercise, readSpec } from '../src/exercises/builder/exerciseBuilder'
import { ALL_STEPS } from '../src/lessons/program'
import type { Chart } from '../src/music/chart'

/** A file of the schema's folder. */
const schemaFile = (fileName: string): XMLFileInfo =>
  ({ fileName, contents: readFileSync(new URL(`./musicxml-schema/${fileName}`, import.meta.url), 'utf8') })

/** Check MusicXML files against the schema: the errors found, each with its file. */
async function invalid(files: { name: string; chart: Chart }[]): Promise<string[]> {
  const result = await validateXML({
    xml: files.map(({ name, chart }) => ({ fileName: `${name}.musicxml`, contents: chartToMusicXml(chart) })),
    schema: schemaFile('musicxml.xsd'),
    preload: [schemaFile('xml.xsd'), schemaFile('xlink.xsd')],
    disableFileNameValidation: true,
    maxMemoryPages: 65536,
  })
  return result.errors.map((error) => error.rawMessage)
}

type File = { playlists: { charts: unknown[] }[] }
const chartsOf = (file: unknown, prefix: string) =>
  (file as File).playlists.flatMap((list) => list.charts).map((chart, i) => ({ name: `${prefix}${i}`, chart: chart as Chart }))

/** A shipped chart with every marking the writer knows put on its first bars. */
function everyMarking(): Chart {
  const chart = structuredClone(chartsOf(bundled, '').find(({ chart }) => (chart.melody?.notes.length ?? 0) > 20)!.chart)
  const bars = chart.bars
  bars[0] = { ...bars[0], partial: true, time: [1, 4], chords: [{ symbol: null, beats: 1 }], cells: 4 }
  Object.assign(bars[1], { repeatStart: true, segno: true, section: 'A', comment: 'softly' })
  Object.assign(bars[2], { ending: 1, repeatEnd: true, repeatTimes: 3, fermata: true })
  Object.assign(bars[3], { ending: 2, time: [5, 4], keys: [{ beats: 0, key: 7, minor: false }],
    chords: [{ symbol: 'C7b9/E', beats: 3 }, { symbol: 'F#h7', beats: 2, hidden: true }] })
  Object.assign(bars[4], { time: [6, 8], coda: true, directive: 'D.S. al Coda', barline: 'double' })
  Object.assign(bars[5], { time: [4, 4], chords: [{ symbol: 'Bb-^7', beats: 2, written: 'Bb-7' }, { symbol: 'Eb^7#11', beats: 2 }], end: true })
  return chart
}

describe('the MusicXML export', () => {
  test('the shipped songs are valid MusicXML 4.0', async () => {
    expect(await invalid(chartsOf(bundled, 'song'))).toEqual([])
  }, 120_000)

  test('the lesson songs, the Bach parts, the licks, the lesson exercises and every marking are valid', async () => {
    const exercises = ALL_STEPS.flatMap((step) => {
      const spec = step.link?.exercise ? readSpec(step.link.exercise) : null
      return spec ? [{ name: step.id, chart: buildExercise(spec) }] : []
    })
    const files = [...chartsOf(lessonSongs, 'lesson'), ...chartsOf(bachParts, 'bach'), ...chartsOf(licks, 'lick'), ...exercises,
      { name: 'markings', chart: everyMarking() }, { name: 'no-melody', chart: { ...everyMarking(), melody: undefined } }]
    expect(files.length).toBeGreaterThan(200)
    expect(await invalid(files)).toEqual([])
  }, 120_000)

  test('a file breaking the schema is caught', async () => {
    const chart = chartsOf(lessonSongs, 'x')[0].chart
    const result = await validateXML({
      xml: { fileName: 'broken.musicxml', contents: chartToMusicXml(chart).replace('<divisions>', '<division>').replace('</divisions>', '</division>') },
      schema: schemaFile('musicxml.xsd'), preload: [schemaFile('xml.xsd'), schemaFile('xlink.xsd')], disableFileNameValidation: true,
    })
    expect(result.valid).toBe(false)
  }, 60_000)
})
