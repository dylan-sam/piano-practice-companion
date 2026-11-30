// The files and links of Export > Export song as... and Export playlist as...: a song or a
// playlist as Piano Practice Companion links, a Piano Practice Companion .json file (the Studio
// export that Import > PPC .json export reads), iReal Pro links, and MusicXML (one score, or a
// .zip archive of one score per song).

import { irealLink } from '../formats/irealWrite'
import { chartFileName, chartToMusicXml } from '../formats/musicxmlWrite'
import { shareUrl } from '../formats/share'
import { zipFiles } from '../formats/zip'
import type { Chart } from '../music/chart'
import { fileSlug, serializeStudioPlaylists } from './playlistExport'

/** What a song or a playlist is exported as. */
export type SongFormat = 'link' | 'json' | 'ireal' | 'musicxml'

/** A file to download: its name, its contents and its type. */
export interface ExportFile { name: string; data: string | Uint8Array; type: string }

/** One line per song: its title and its link, as Import > PPC link export and iReal Pro read them. */
const linesOf = (charts: readonly Chart[], links: readonly string[]): string =>
  charts.map((chart, i) => `${chart.title}: ${links[i]}`).join('\n') + '\n'

/** A list of names made unique by numbering the ones met before ("Blues.musicxml", "Blues 2.musicxml"). */
export function uniqueFileNames(names: readonly string[]): string[] {
  const seen = new Map<string, number>()
  return names.map((name) => {
    const key = name.toLowerCase()
    const count = (seen.get(key) ?? 0) + 1
    seen.set(key, count)
    return count === 1 ? name : name.replace(/(\.[^.]+)$/, ` ${count}$1`)
  })
}

/** The Piano Practice Companion .json file of some songs, under a playlist name. */
const jsonFile = (name: string, charts: Chart[], fileName: string): ExportFile =>
  ({ name: fileName, data: serializeStudioPlaylists([{ name, charts }]), type: 'application/json' })

/** The text a song's link format puts on the clipboard. */
export async function songLink(chart: Chart, format: 'link' | 'ireal'): Promise<string> {
  return format === 'link' ? shareUrl(chart) : irealLink([chart])
}

/** The file of one song: a Piano Practice Companion .json file or a MusicXML score. */
export function songFile(chart: Chart, format: 'json' | 'musicxml'): ExportFile {
  return format === 'json'
    ? jsonFile(chart.title, [chart], chartFileName(chart, 'json'))
    : { name: chartFileName(chart, 'musicxml'), data: chartToMusicXml(chart), type: 'application/vnd.recordare.musicxml+xml' }
}

/** The file of a playlist in a format: links as text, the .json file, or a .zip of MusicXML scores. */
export async function playlistFile(name: string, charts: Chart[], format: SongFormat): Promise<ExportFile> {
  const slug = fileSlug(name)
  if (format === 'json') return jsonFile(name, charts, `${slug}.json`)
  if (format === 'link') {
    return { name: `${slug}-ppc-links.txt`, data: linesOf(charts, await Promise.all(charts.map(shareUrl))), type: 'text/plain' }
  }
  if (format === 'ireal') return { name: `${slug}-ireal-links.txt`, data: linesOf(charts, charts.map((chart) => irealLink([chart]))), type: 'text/plain' }
  const encoder = new TextEncoder()
  const names = uniqueFileNames(charts.map((chart) => chartFileName(chart, 'musicxml')))
  const archive = zipFiles(charts.map((chart, i) => ({ name: names[i], data: encoder.encode(chartToMusicXml(chart)) })))
  return { name: `${slug}-musicxml.zip`, data: archive, type: 'application/zip' }
}
