// Export > Export song as... / Export playlist as... (library/songExport.ts): the files made, and
// that the app's own import reads each one back.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseIrealLinks } from '../src/formats/ireal'
import { readZip } from '../src/formats/zip'
import { parseStudioPlaylists } from '../src/library/playlistExport'
import { playlistFile, songFile, uniqueFileNames } from '../src/library/songExport'

const songs = parseStudioPlaylists(readFileSync('public/leadsheets/catalog.json', 'utf8')).flatMap((list) => list.charts).slice(0, 5)

describe('playlist and song files', () => {
  it('number the names met twice', () => {
    expect(uniqueFileNames(['Blues.musicxml', 'blues.musicxml', 'Tune.musicxml', 'Blues.musicxml']))
      .toEqual(['Blues.musicxml', 'blues 2.musicxml', 'Tune.musicxml', 'Blues 3.musicxml'])
  })

  it('make a .json file that imports as the playlist, under its name', async () => {
    const file = await playlistFile('Set list', songs, 'json')
    expect(file.name).toBe('set-list.json')
    const [list] = parseStudioPlaylists(file.data as string)
    expect(list.name).toBe('Set list')
    expect(list.charts.map((c) => c.title)).toEqual(songs.map((c) => c.title))
    expect(songFile(songs[0], 'json').name).toBe(`${songs[0].title}.json`)
  })

  it('make a list of iReal Pro links that imports as one playlist', async () => {
    const file = await playlistFile('Set list', songs, 'ireal')
    expect(file.name).toBe('set-list-ireal-links.txt')
    expect((file.data as string).trim().split('\n')).toHaveLength(songs.length)
    const lists = parseIrealLinks(file.data as string)
    expect(lists).toHaveLength(1)
    expect(lists[0].charts.map((c) => c.title)).toEqual(songs.map((c) => c.title))
  })

  it('make a .zip of one MusicXML score per song', async () => {
    const file = await playlistFile('Set list', songs, 'musicxml')
    expect(file.name).toBe('set-list-musicxml.zip')
    const zip = readZip((file.data as Uint8Array).buffer as ArrayBuffer)
    expect(zip.names).toHaveLength(songs.length)
    expect(await zip.text(zip.names[0])).toContain('<score-partwise version="4.0">')
  })
})
