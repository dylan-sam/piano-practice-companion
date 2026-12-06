import { describe, expect, it } from 'vitest'
import { parseChord } from '../src/music/chords'
import { requiredPitchClasses } from '../src/exercises/sightReading'
import {
  bassLine, chordPcs, chordToneName, MODES, neighbourAbove, neighbourKey, pathChords, PATHS, preludeAbc, preludeUnit, scaleStep, sectionChords,
  SECTIONS, TARGETS, TEXTURES, twoVoices, upperPitchClasses, upperVoices, transposeInKey, type Mode, type Path, type Section, type Target, type Texture,
} from '../src/exercises/builder/baroque'

const chords = (text: string) => text.split(' ').map((symbol) => parseChord(symbol)!)
const name = (pitch: number) => ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][pitch % 12] + (Math.floor(pitch / 12) - 1)

describe('upper voices', () => {
  it("voice Bach's opener as in the C major prelude: the top voice E F F E", () => {
    expect(upperVoices(chords('C D-7/C G7/B C')).map((v) => v.map(name).join(' '))).toEqual(['G4 C5 E5', 'A4 D5 F5', 'G4 D5 F5', 'G4 C5 E5'])
  })

  it('voice the minor opener with the 3rd on top: the top voice C D D C in A minor', () => {
    expect(upperVoices(chords('A- Bh7/A E7/G# A-')).map((v) => v.map(name).join(' '))).toEqual(['E4 A4 C5', 'F4 B4 D5', 'E4 B4 D5', 'E4 A4 C5'])
  })

  it('give the right hand every note a chord needs besides its bass', () => {
    expect(upperPitchClasses(parseChord('D-7/C')!).sort((a, b) => a - b)).toEqual([2, 5, 9])
    expect(upperPitchClasses(parseChord('G7/B')!).sort((a, b) => a - b)).toEqual([2, 5, 7])
    expect(upperPitchClasses(parseChord('G7/C')!).sort((a, b) => a - b)).toEqual([5, 7, 11]) // the root kept over a pedal
    expect(upperPitchClasses(parseChord('C/G')!).sort((a, b) => a - b)).toEqual([0, 4, 7])
  })

  it('cover every chord of every section, bass included, and move the voices smoothly', () => {
    for (const section of Object.keys(SECTIONS) as Section[]) {
      for (const mode of Object.keys(MODES) as Mode[]) {
        const parsed = chords(sectionChords(section, mode).join(' '))
        const voices = upperVoices(parsed)
        const bass = bassLine(parsed)
        voices.forEach((voicing, i) => {
          const played = new Set([...voicing, bass[i]].map((pitch) => pitch % 12))
          for (const pc of requiredPitchClasses(parsed[i])) expect(played.has(pc), `${section} ${mode} bar ${i + 1}`).toBe(true)
          expect(bass[i]).toBeLessThan(voicing[0])
          expect(voicing[0]).toBeLessThan(voicing[1])
          expect(voicing[1]).toBeLessThan(voicing[2])
          if (i) for (let v = 0; v < 3; v++) expect(Math.abs(voicing[v] - voices[i - 1][v]), `${section} ${mode} bar ${i + 1}`).toBeLessThanOrEqual(5)
        })
      }
    }
  })
})

describe('chords in a key', () => {
  it('spell the chords on the letters of the key', () => {
    expect(sectionChords('opener', 'minor').map((symbol) => transposeInKey(symbol, 9, 'minor'))).toEqual(['A-', 'Bh7/A', 'E7/G#', 'A-'])
    expect(transposeInKey('C7', 5, 'major')).toBe('F7')
    expect(transposeInKey('G7/B', 10, 'major')).toBe('F7/A')
    expect(transposeInKey('Ab^7', 2, 'minor')).toBe('Bb^7')
    expect(transposeInKey('F/C', 7, 'major')).toBe('C/G')
    expect(transposeInKey('G7/B', 4, 'minor')).toBe('B7/D#')
  })
})

describe('bass line', () => {
  it('keep the falling fifths of the march close together, below the right hand', () => {
    expect(bassLine(chords('C^7 F^7 Bh7 E-7 A-7 D-7 G7 C')).map(name)).toEqual(['C3', 'F3', 'B2', 'E3', 'A2', 'D3', 'G3', 'C3'])
  })
})

describe('neighbour note', () => {
  it('take the step above in the key, the chord bringing its own notes', () => {
    expect(neighbourAbove(76, parseChord('C')!, 0, 'major')).toBe(77) // E5 -> F5
    expect(neighbourAbove(70, parseChord('C7')!, 0, 'major')).toBe(72) // Bb4 -> C5, not B
    expect(neighbourAbove(69, parseChord('Bb7')!, 0, 'minor')).toBe(70) // A4? Ab... A over Bb7 is no chord note: the step to Bb
    expect(neighbourAbove(68, parseChord('Ab^7')!, 0, 'minor')).toBe(70) // Ab4 -> Bb4, not the augmented 2nd to B
    expect(neighbourAbove(71, parseChord('G7')!, 0, 'minor')).toBe(72) // B4 -> C5
  })
})

describe('prelude unit', () => {
  it('write a bar a chord, in the key asked', () => {
    const unit = preludeUnit('opener', 'minor', 9, 'block')
    expect(unit.chords.map(([symbol]) => symbol)).toEqual(['A-', 'Bh7/A', 'E7/G#', 'A-'])
    expect(unit.notes.map((note) => name(note.pitch))).toEqual(['C5', 'D5', 'D5', 'C5'])
    expect(unit.beats).toBe(16)
  })

  it("write Bach's figure: an eighth rest, then the three voices twice in sixteenths, each half bar", () => {
    const bar = preludeUnit('opener', 'major', 0, 'bach').notes.filter((note) => note.start < 4)
    expect(bar.map((note) => note.start)).toEqual([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2.5, 2.75, 3, 3.25, 3.5, 3.75])
    expect(bar.slice(0, 6).map((note) => name(note.pitch))).toEqual(['G4', 'C5', 'E5', 'G4', 'C5', 'E5'])
  })

  it('end every figuration on the chord rolled and held, and fill each other bar', () => {
    for (const texture of Object.keys(TEXTURES) as Texture[]) {
      const { notes, beats } = preludeUnit('prelude', 'major', 0, texture)
      expect(beats).toBe(68)
      const end = Math.max(...notes.map((note) => note.start + note.beats))
      expect(end).toBe(68)
    }
  })
})

describe('the grand staff', () => {
  it('write the opener in block chords in C, the bass under it', () => {
    const abc = preludeAbc('opener', 'major', 'block')
    expect(abc).toContain('"C"[Gce]16 | "D−7/C"[Adf]16 | "G7/B"[Gdf]16 | "C"[Gce]16 |]')
    expect(abc).toContain('[V:LH] C,16 | C,16 | B,,16 | C,16 |]')
    // A figuration two bars a system, each system with both hands
    const figured = preludeAbc('opener', 'major', 'broken').split('\n').filter((line) => line.startsWith('[V:'))
    expect(figured.map((line) => line.slice(0, 6))).toEqual(['[V:RH]', '[V:LH]', '[V:RH]', '[V:LH]'])
    expect(figured[1]).toBe('[V:LH] C,16 | C,16 |')
  })

  it('write C minor with its key signature, the B natural marked once a bar', () => {
    const abc = preludeAbc('opener', 'minor', 'bach')
    expect(abc).toContain('K:Cm')
    expect(abc).toContain('"C−"')
    expect(abc).toContain('"Dø7/C"')
    const bar3 = abc.split('\n').filter((line) => line.startsWith('[V:RH]'))[1].split(' | ')[0]
    expect(bar3.match(/=B/g)?.length ?? 0).toBeLessThanOrEqual(1)
  })
})

describe('paths to a neighbouring key', () => {
  it("go as Camus plays them from A minor: the march in the new key's chords, to its V7", () => {
    expect(pathChords('A', 'C', 'major', 'march')).toEqual(['D-7', 'G7', 'C'])
    expect(pathChords('A', 'G', 'major', 'march')).toEqual(['D7', 'G'])
    expect(pathChords('A', 'F', 'major', 'march')).toEqual(['D-7', 'G-7', 'C7', 'F'])
    expect(pathChords('A', 'E', 'minor', 'march')).toEqual(['D7', 'G^7', 'C^7', 'F#h7', 'B7', 'E-']) // the F# at once
    // From the new key's 5th degree the march goes once round the circle
    expect(pathChords('A', 'D', 'minor', 'march')).toEqual(['D-7', 'G-7', 'C7', 'F^7', 'Bb^7', 'Eh7', 'A7', 'D-'])
  })

  it("take the new key's ii-V-I, without the ii when the tonic is the ii already", () => {
    expect(pathChords('C', 'G', 'major', 'cadence')).toEqual(['A-7', 'D7', 'G'])
    expect(pathChords('A', 'E', 'minor', 'cadence')).toEqual(['F#h7', 'B7', 'E-'])
    expect(pathChords('C', 'Bb', 'major', 'cadence')).toEqual(['F7', 'Bb'])
  })

  it('name the neighbouring keys of any key', () => {
    expect((Object.keys(TARGETS) as Target[]).map((target) => neighbourKey(9, 'minor', target)))
      .toEqual([{ name: 'E', mode: 'minor' }, { name: 'D', mode: 'minor' }, { name: 'C', mode: 'major' }, { name: 'G', mode: 'major' }, { name: 'F', mode: 'major' }])
    expect(neighbourKey(3, 'major', 'dominant')).toEqual({ name: 'Bb', mode: 'major' })
  })

  it('make a journey: the opener, the path, the opener in the new key', () => {
    expect(sectionChords('toKey', 'major').join(' ')).toBe('C D-7/C G7/B C A-7 D7 G A-7/G D7/F# G')
    expect(sectionChords('toKey', 'minor', { target: 'relative', path: 'march' }).map((s) => transposeInKey(s, 9, 'minor')).join(' '))
      .toBe('A- Bh7/A E7/G# A- D-7 G7 C D-7/C G7/B C')
  })

  it("go round the neighbouring keys and come home, Camus's route from A minor", () => {
    const route = sectionChords('route', 'minor').map((s) => transposeInKey(s, 9, 'minor'))
    expect(route.slice(0, 7).join(' ')).toBe('A- Bh7/A E7/G# A- D-7 G7 C') // to C
    expect(route.join(' ')).toContain('F#h7 B7 E-') // to E minor
    expect(route.join(' ')).toContain('G-7 C7 F') // to F
    expect(route.slice(-9).join(' ')).toBe('Bh7 A-/E E7sus E7 A- A7 D-/A E7/A A') // home: the cadence and the ending
    expect(sectionChords('route', 'major')).toHaveLength(37)
  })
})

describe('two voices', () => {
  const chords = (text: string) => text.split(' ').map((symbol) => parseChord(symbol)!)

  it('take a 3rd of two notes of each chord, the upper between G4 and C6', () => {
    const parsed = chords('D- Eh7 A7 D-')
    twoVoices(parsed).forEach(([lower, upper], i) => {
      expect([3, 4]).toContain(upper - lower)
      expect(chordPcs(parsed[i])).toContain(upper % 12)
      expect(chordPcs(parsed[i])).toContain(lower % 12)
      expect(upper).toBeGreaterThanOrEqual(67)
      expect(upper).toBeLessThanOrEqual(84)
    })
  })

  it('write the upper voice: the 3rd on beat 1, then the lower note on beat 3 (the 6th), the line moving by steps and 3rds', () => {
    const { notes } = preludeUnit('iiVI', 'minor', 2, 'swap')
    expect(notes.map((note) => note.start)).toEqual([0, 2, 4, 6, 8, 10, 12])
    expect(notes.map((note) => note.name)).toEqual(['F', 'D', 'D', 'Bb', 'C#', 'A', 'A'])
    for (let i = 1; i < notes.length; i++) expect(Math.abs(notes[i].pitch - notes[i - 1].pitch)).toBeLessThanOrEqual(4)
  })

  it('fill the 3rd with a passing note of the scale, and aim the fourth note a step from the next chord', () => {
    const passing = preludeUnit('iiVI', 'minor', 2, 'passing').notes
    expect(passing.slice(0, 3).map((note) => note.name)).toEqual(['F', 'E', 'D'])
    const four = preludeUnit('march', 'minor', 2, 'four').notes
    for (let bar = 0; bar < 7; bar++) {
      const aim = four.find((note) => note.start === bar * 4 + 3)!
      const next = four.find((note) => note.start === (bar + 1) * 4)!
      expect(Math.abs(next.pitch - aim.pitch), `bar ${bar + 1}`).toBeGreaterThan(0)
      expect(Math.abs(next.pitch - aim.pitch), `bar ${bar + 1}`).toBeLessThanOrEqual(2)
    }
  })

  it('draw both voices on one staff, the upper stems up', () => {
    const abc = preludeAbc('iiVI', 'minor', 'swap')
    expect(abc).toContain('%%staves {(RH RH2) LH}')
    expect(abc).toContain('[V:RH2]')
  })
})

describe('spelling', () => {
  it("names a chord's notes on its letters, and a step on the next letter", () => {
    expect(chordToneName(68, 'E7')).toBe('G#')
    expect(chordToneName(68, 'F-')).toBe('Ab')
    expect(chordToneName(66, 'B7/D#')).toBe('F#')
    expect(chordToneName(65, 'E7')).toBeNull()
    expect(scaleStep(69, parseChord('D-')!, 2, 'minor', -1)).toBe(67) // A4 down to G4 in D minor
    expect(scaleStep(74, parseChord('Eh7')!, 2, 'minor', -1, 'natural')).toBe(72) // D5 down to C5, not C#
    expect(scaleStep(73, parseChord('Eh7')!, 2, 'minor', -1, 'melodic')).toBe(71) // up to C#5 from B4
  })

  it('draws a journey to E minor with its sharps, not flats', () => {
    const abc = preludeAbc('toKey', 'major', 'block', { target: 'relativeDominant' })
    expect(abc).toContain('"B7/D♯"')
    expect(abc).toContain('^D')
    expect(abc).not.toContain('_E,')
  })

  it('keeps every section of every texture, mode and path covered and in range', () => {
    for (const section of Object.keys(SECTIONS) as Section[]) for (const mode of Object.keys(MODES) as Mode[]) for (const path of Object.keys(PATHS) as Path[]) {
      for (const texture of Object.keys(TEXTURES) as Texture[]) {
        const { notes } = preludeUnit(section, mode, 0, texture, { path })
        expect(notes.every((note) => note.pitch >= 50 && note.pitch <= 88), `${section} ${mode} ${texture}`).toBe(true)
      }
    }
  })
})

