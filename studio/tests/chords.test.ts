import { describe, expect, it } from 'vitest'
import { chordTones, closeVoicingTones, parseChord, pitchClassOf, rootlessVoicings, spellOnLetter } from '../src/music/chords'
import { matchesPlayedChord } from '../src/exercises/sightReading'

const chord = (symbol: string) => {
  const parsed = parseChord(symbol)
  if (!parsed) throw new Error(`Cannot parse ${symbol}`)
  return parsed
}

describe('rootless voicings (the band\'s comping and the left-hand patterns share them)', () => {
  it('takes the alterations written', () => {
    expect(rootlessVoicings(chord('G7b9b13'))[0].map((i) => i % 12)).toEqual([4, 8, 10, 1])
    // A natural 13 rubs against an altered ninth: G7b9 takes the fifth, G13b9 keeps its 13
    expect(rootlessVoicings(chord('G7b9'))[0].map((i) => i % 12)).toEqual([4, 7, 10, 1])
    expect(rootlessVoicings(chord('G13b9'))[0].map((i) => i % 12)).toEqual([4, 9, 10, 1])
    expect(rootlessVoicings(chord('G7b5'))[0].map((i) => i % 12)).toEqual([4, 6, 10, 2])
    expect(rootlessVoicings(chord('G7susb9'))[0].map((i) => i % 12)).toEqual([5, 7, 10, 1])
    expect(rootlessVoicings(chord('G7alt'))[0].map((i) => i % 12)).toEqual([4, 8, 10, 3])
  })
})

describe('chords played as written (from OpenStand #199)', () => {
  it('plays the flat sixth of C-b6, not a seventh', () => {
    expect(chord('C-b6').quality).toBe('min')
    expect(chordTones(chord('C-b6'))).toEqual([0, 3, 7, 8])
    expect(closeVoicingTones(chord('C-b6'))).toEqual([0, 3, 7, 8])
    expect(rootlessVoicings(chord('C-b6')).flat().map((i) => i % 12)).not.toContain(10)
  })

  it('voices the colours of major seventh and minor eleventh chords', () => {
    expect(rootlessVoicings(chord('C^7#11'))[0]).toEqual([4, 6, 11, 14])
    expect(rootlessVoicings(chord('C^7b5'))[0]).toEqual([4, 6, 11, 14])
    expect(rootlessVoicings(chord('C^13'))[0]).toEqual([4, 9, 11, 14])
    expect(rootlessVoicings(chord('C-11'))[0]).toEqual([3, 5, 10, 14])
  })
})

describe('chart qualities sent by the catalog', () => {
  it('voices triads without an added seventh', () => {
    expect(chord('Co').quality).toBe('dim')
    expect(closeVoicingTones(chord('Co'))).toEqual([0, 3, 6])
    expect(chord('Co7').quality).toBe('dim7')
    expect(chord('C+').quality).toBe('aug')
    expect(closeVoicingTones(chord('C+'))).toEqual([0, 4, 8])
    expect(rootlessVoicings(chord('C+')).flat().map((i) => i % 12)).not.toContain(10)
    expect(closeVoicingTones(chord('Csus'))).toEqual([0, 5, 7])
    expect(closeVoicingTones(chord('Csus2'))).toEqual([0, 2, 7])
    expect(chord('C2').quality).toBe('sus2')
  })

  it('reads sevenths, power chords and the root alone', () => {
    expect(chord('C7#5').quality).toBe('dom7')
    expect(chordTones(chord('C7#5'))).toEqual([0, 4, 8, 10])
    expect(chordTones(chord('C+7'))).toEqual([0, 4, 8, 10])
    expect(chord('C7sus').quality).toBe('sus7')
    expect(chord('C13sus').quality).toBe('sus7')
    // C11 is a ninth chord with the fourth in place of the third
    expect(chord('C11').quality).toBe('sus7')
    expect(chord('C7#11').quality).toBe('dom7')
    expect(chord('C13').quality).toBe('dom7')
    expect(chord('C5').quality).toBe('power')
    expect(chord('C1').quality).toBe('root')
    expect(closeVoicingTones(chord('C1'))).toEqual([0])
  })

  it('checks played triads and power chords note by note', () => {
    expect(matchesPlayedChord(new Set([60, 63, 66]), chord('Co'))).toBe(true)
    expect(matchesPlayedChord(new Set([60, 63, 66, 69]), chord('Co'))).toBe(false)
    expect(matchesPlayedChord(new Set([48, 55]), chord('C5'))).toBe(true)
  })
})

// Chords the catalog writes (chord_notation.write_chart) and charts use, read with their exact tones
describe('written alterations', () => {
  const tones = (symbol: string) => {
    const chord = parseChord(symbol)!
    return closeVoicingTones(chord).map((t) => (chord.root + t) % 12).sort((a, b) => a - b)
  }
  it('altered or missing fifths and thirds replace the family tones', () => {
    expect(tones('C-#5')).toEqual([0, 3, 8])
    expect(tones('C^7b5')).toEqual([0, 4, 6, 11])
    expect(tones('C5b5')).toEqual([0, 6])
    expect(tones('C7no5')).toEqual([0, 0, 4, 10]) // the missing fifth doubles the root
    expect(tones('C7sus2')).toEqual([0, 2, 7, 10])
  })
  it('alt alone, o^7 and two accidentals in a bass', () => {
    expect(parseChord('Calt')!.quality).toBe('dom7')
    expect(tones('Co^7')).toEqual([0, 3, 6, 11])
    expect(parseChord('A#/C##')!.bass).toBe(2)
    expect(parseChord('Ab#11')!.root).toBe(8) // the # belongs to the 11
  })
  it('a sus chord with a major seventh keeps its 4th and its natural 7th (C^7sus, Csusadd7)', () => {
    expect(tones('C^7sus')).toEqual([0, 5, 7, 11])
    expect(tones('Csusadd7')).toEqual([0, 5, 7, 11])
    expect(tones('C7sus')).toEqual([0, 5, 7, 10])
    // The rootless voicings too: the 4th, never a 3rd, and the major 7th
    for (const voicing of rootlessVoicings(parseChord('C^7sus')!)) {
      const pcs = voicing.map((interval) => interval % 12)
      expect(pcs).toContain(11)
      expect(pcs).not.toContain(10)
      expect(pcs).not.toContain(4)
    }
  })
})

describe('note spelling', () => {
  it('reads note names and writes a pitch class on a given letter', () => {
    expect(['C', 'Eb', 'F#', 'Bbb', 'B#'].map(pitchClassOf)).toEqual([0, 3, 6, 9, 0])
    expect(spellOnLetter(8, 'A')).toBe('Ab')
    expect(spellOnLetter(8, 'G')).toBe('G#')
    expect(spellOnLetter(0, 'B')).toBe('B#')
    expect(spellOnLetter(2, 'E')).toBe('Ebb')
  })
})
