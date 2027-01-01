// The forgiving search of the song lists, and the search by chords

import { describe, expect, it } from 'vitest'
import { editDistance, searchScore, searchWords } from '../src/library/textSearch'
import { hasChords, readChordQuery } from '../src/library/chordSearch'
import { chartFromMeasures } from '../src/music/chart'
import type { Tune } from '../src/music/songs'
import { searchTunes } from '../src/library/searchBy'

describe('forgiving search', () => {
  it('reads words without accents or apostrophes', () => {
    expect(searchWords("Don't Get Around Much Anymore")).toEqual(['dont', 'get', 'around', 'much', 'anymore'])
    expect(searchWords('Garota de Ipanéma')).toEqual(['garota', 'de', 'ipanema'])
  })

  it('counts typos, a swap as one', () => {
    expect(editDistance('sumertime', 'summertime', 2)).toBe(1)
    expect(editDistance('stlela', 'stella', 2)).toBe(1)
    expect(editDistance('moon', 'june', 1)).toBe(2)
  })

  it('finds words in any order, with apostrophes or not, with a small typo', () => {
    expect(searchScore('jobim wave', 'Wave Antonio Carlos Jobim')).toBeGreaterThan(0)
    expect(searchScore('dont get', "Don't Get Around Much Anymore")).toBeGreaterThan(0)
    expect(searchScore('sumertime', 'Summertime')).toBeGreaterThan(0)
    expect(searchScore('summ', 'Summertime')).toBeGreaterThan(0)
    expect(searchScore('blue moon', 'Stella by Starlight')).toBe(0)
    expect(searchScore('xyz', 'Blue Moon')).toBe(0)
  })

  it('puts the likelier song first', () => {
    expect(searchScore('blue moon', 'Blue Moon')).toBeGreaterThan(searchScore('blue moon', 'Blue Moon of Kentucky'))
    expect(searchScore('moon', 'Moon River')).toBeGreaterThan(searchScore('moon', 'Blue Moon and the stars'))
    expect(searchScore('stella', 'Stella by Starlight')).toBeGreaterThan(searchScore('stella', 'Stela'))
  })
})

describe('search by chords', () => {
  const chart = (bars: string[][]) => chartFromMeasures({ title: 'x', style: 'swing', key: 0, bpm: 120 }, bars)

  it('reads roman numerals and chord symbols, with dashes or spaces', () => {
    expect(readChordQuery('ii V I').chords.map((c) => c.label)).toEqual(['ii', 'V', 'I'])
    expect(readChordQuery('ii-V7-Imaj7').chords.map((c) => c.root)).toEqual([2, 7, 0])
    expect(readChordQuery('bVII7 I').chords.map((c) => [c.label, c.root])).toEqual([['♭VII7', 10], ['I', 0]])
    expect(readChordQuery('Dm7 G7 Cmaj7').chords.map((c) => c.kinds)).toEqual([['minor'], ['dominant'], ['major']])
    expect(readChordQuery('C-7 F7').chords).toHaveLength(2)
    expect(readChordQuery('ii V hello').unknown).toEqual(['hello'])
  })

  it('finds a progression in any key, repeated chords once', () => {
    const song = chart([['Eb^7'], ['F-7', 'F-7'], ['Bb7'], ['Eb^7']])
    expect(hasChords(song, readChordQuery('ii V I').chords)).toBe(true)
    expect(hasChords(song, readChordQuery('Dm7 G7 Cmaj7').chords)).toBe(true)
    expect(hasChords(song, readChordQuery('I vi ii V').chords)).toBe(false)
    // V finds the dominant; V7 does not find a plain major chord; a minor i is not a major I
    expect(hasChords(chart([['D-7'], ['G'], ['C']]), readChordQuery('ii V7 I').chords)).toBe(false)
    expect(hasChords(song, readChordQuery('ii V i').chords)).toBe(false)
    // One chord alone finds nothing
    expect(hasChords(song, readChordQuery('I').chords)).toBe(false)
  })

  it('does not run a progression through N.C.', () => {
    expect(hasChords(chart([['D-7'], ['N.C.'], ['G7'], ['C^7']]), readChordQuery('ii V I').chords)).toBe(false)
  })
})

describe('Search by', () => {
  const song = (title: string, composer: string, bars: string[][]): Tune => ({
    id: title, source: 'bundled', addedAt: 1,
    chart: { ...chartFromMeasures({ title, style: 'swing', key: 0, bpm: 120 }, bars), composer },
  })
  const songs = [
    song('Blue Moon of Kentucky', 'Bill Monroe', [['C'], ['F'], ['G7'], ['C']]),
    song('Blue Moon', 'Richard Rodgers', [['C^7'], ['A-7'], ['D-7'], ['G7']]),
    song('Wave', 'Antonio Carlos Jobim', [['D^7'], ['Bbo7'], ['A-7'], ['D7']]),
  ]

  it('ranks a title search, the composer read too', () => {
    expect(searchTunes(songs, 'title', 'blue moon').tunes.map((t) => t.id)).toEqual(['Blue Moon', 'Blue Moon of Kentucky'])
    expect(searchTunes(songs, 'title', 'jobim wave').tunes.map((t) => t.id)).toEqual(['Wave'])
    expect(searchTunes(songs, 'composer', 'rogers').tunes.map((t) => t.id)).toEqual(['Blue Moon'])
  })

  it('keeps the list\'s order for chords, and everything until two chords are read', () => {
    expect(searchTunes(songs, 'chords', 'I vi ii V').tunes.map((t) => t.id)).toEqual(['Blue Moon'])
    expect(searchTunes(songs, 'chords', 'I IV').tunes.map((t) => t.id)).toEqual(['Blue Moon of Kentucky'])
    expect(searchTunes(songs, 'chords', 'ii').tunes).toHaveLength(3)
    expect(searchTunes(songs, 'chords', 'I vi ii V').ranked).toBe(false)
  })
})
