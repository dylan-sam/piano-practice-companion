import { describe, expect, it } from 'vitest'
import { buildExercise, readSpec, specText, FAMILY_DEFAULTS } from '../src/exercises/builder/exerciseBuilder'
import { techniqueLine, techniqueNotes } from '../src/exercises/builder/technique'
import { melodyToAbc, spellPitch } from '../src/music/abc'
import { DEFAULT_DISPLAY } from '../src/ui/display'
import { isMelody } from '../src/music/melody'

describe('technique exercises', () => {
  it('plays the C major scale from middle C in the right hand, an octave lower in the left', () => {
    expect(techniqueNotes('scale', 'major', 0, 'right', 1).notes.slice(0, 8)).toEqual([60, 62, 64, 65, 67, 69, 71, 72])
    expect(techniqueNotes('scale', 'major', 0, 'left', 1).notes[0]).toBe(48)
    expect(techniqueNotes('scale', 'major', 0, 'left', 2).notes[0]).toBe(36) // two octaves from C2
  })

  it('raises the 6th and 7th of melodic minor going up and lowers them coming down', () => {
    const notes = techniqueNotes('scale', 'melodic', 9, 'right', 1).notes
    expect(notes.slice(0, 8)).toEqual([57, 59, 60, 62, 64, 66, 68, 69])
    expect(notes.slice(8)).toEqual([67, 65, 64, 62, 60, 59])
  })

  it('climbs a root-position arpeggio and breaks the triad through its inversions', () => {
    expect(techniqueNotes('arpeggio', 'major', 0, 'right', 1).notes).toEqual([60, 64, 67, 72, 67, 64])
    expect(techniqueNotes('broken', 'natural', 9, 'right', 1).notes.slice(0, 8)).toEqual([57, 60, 64, 60, 60, 64, 69, 64])
  })

  it('plays Hanon No. 1 up from each step and back down to the tonic', () => {
    const { notes, end } = techniqueNotes('hanon', 'major', 0, 'right', 1)
    expect(notes.slice(0, 8)).toEqual([60, 64, 65, 67, 69, 67, 65, 64])
    expect(notes.length).toBe(14 * 8)
    expect(notes.at(-8)).toBe(69) // the last group falls from A to C
    expect(end).toBe(60)
  })

  it('times notes in a dotted rhythm and holds the tonic to the end of the bar', () => {
    const { notes, beats } = techniqueLine('five', 'major', 0, 'right', 1, 'dotted')
    expect(notes.slice(0, 2).map((n) => n.beats)).toEqual([0.75, 0.25])
    expect(beats % 4).toBe(0)
    const last = notes.at(-1)!
    expect(last.start + last.beats).toBe(beats)
  })

  it('builds a chart in the key, written in a minor key signature with B sharp in C sharp minor', () => {
    const spec = readSpec('technique;technique=scale;key=1;variant=harmonic;hand=left')!
    expect(specText(spec)).toBe('technique;key=1;variant=harmonic;hand=left')
    const chart = buildExercise(spec)
    expect(chart.title).toBe('C♯ harmonic minor scale: left hand')
    expect(chart.minor).toBe(true)
    expect(chart.style).toBe('baroque')
    expect(isMelody(chart.melody)).toBe(true)
    const abc = melodyToAbc(chart, 0, DEFAULT_DISPLAY).abc
    expect(abc).toContain('clef=bass')
    expect(abc).toContain('^B,')
    expect(abc).not.toMatch(/![1-5]!/) // no fingers written
  })

  it('keeps the faster rhythms to technique and the harmonic minor to scales', () => {
    expect(readSpec('arpeggio;rhythm=sixteenth')!.rhythm).toBe('eighth')
    expect(readSpec('technique;technique=arpeggio;variant=harmonic')!.variant).toBe('natural')
    expect(FAMILY_DEFAULTS.technique.technique).toBe('scale')
  })
})

describe('spelling in minor keys', () => {
  it('writes the leading tone on its own letter', () => {
    expect(spellPitch(68, 0, 9)).toEqual({ letter: 'G', accidental: 1, octave: 4 }) // G# in A minor, not Ab
    expect(spellPitch(72, 4, 1)).toEqual({ letter: 'B', accidental: 1, octave: 4 }) // B# in C# minor
    expect(spellPitch(67, 11, 8)).toEqual({ letter: 'F', accidental: 2, octave: 4 }) // F double sharp in G# minor
    expect(spellPitch(68, 0)).toEqual({ letter: 'A', accidental: -1, octave: 4 }) // in C major it stays Ab
  })
})
