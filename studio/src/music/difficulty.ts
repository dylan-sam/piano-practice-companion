// How hard a lead sheet is to play, melody in the right hand and chords in the left: a score of 1
// to 100 in five levels, and what makes it hard. Adapted from Pianor's difficulty estimator
// (src/core/difficulty/estimator.ts, https://github.com/inq-OS/pianor, MIT): each bar is scored from
// its features, weighted, and the piece is the mean of its bars, its hardest bar counting a little
// more, plus what belongs to the whole piece (tempo, style, key, range, length). Pianor scores the
// notes of written piano music; here the left hand reads chord symbols, so the harmony counts as much
// as the melody: how many chords there are, how fast they change, how far they are from plain
// triads and seventh chords, and how far from the key.
//
//   melody    notes per second at the chart's tempo, places in the beat where notes start (half a
//             beat, a quarter, a third...), notes held across the beat, leaps (a leap between two
//             notes of the chord sounding, or a leap made again in the bar, counts less), notes
//             outside the key
//   patterns  a bar repeating the rhythm and the ups and downs of an earlier bar (on any chord, as
//             a prelude's figure) counts far less, and a piece mostly made of one pattern has its
//             melody, rhythm, speed and range counted less as a whole: it is learnt once
//   harmony   chords per second, extensions and alterations (9, 13, b9, #11, alt...), slash chords,
//             diminished, augmented and suspended chords, roots outside the key
//   piece     the tempo above 100, the style (a bossa nova or a Latin groove is harder to keep than a
//             ballad), the key signature, the melody's range within four bars, the meter, key and
//             meter changes, the number of different chords, the length
//
// The weights are a first guess, and the scale is fitted so the songs shipped with the app spread
// over it: a slow folk tune under 10, Bach's Prelude in C major about 30, Yesterdays 36, All the
// Things You Are 50, Fur Elise 57, the Flight of the Bumblebee 74. Charts with no melody are scored on their harmony alone.
//
// Pianor's licence (MIT), for the parts of its estimator kept here:
//   Copyright (c) 2026 Pianor contributors
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software
//   and associated documentation files (the "Software"), to deal in the Software without
//   restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
//   Software is furnished to do so, subject to the following conditions: The above copyright notice
//   and this permission notice shall be included in all copies or substantial portions of the
//   Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
//   INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE
//   AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
//   DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

import { barMeters, type Chart } from './chart'
import { chordTones, parseChord, type Chord } from './chords'

export const DIFFICULTY_PARTS = ['tempo', 'rhythm', 'melody', 'harmony', 'reading', 'style', 'length'] as const
export type DifficultyPart = (typeof DIFFICULTY_PARTS)[number]

/** What a difficulty part means, for the score's explanation. */
export const PART_NAMES: Record<DifficultyPart, string> = {
  tempo: 'speed', rhythm: 'rhythm', melody: 'melody', harmony: 'chords', reading: 'key and accidentals', style: 'style', length: 'length',
}

export interface Difficulty {
  points: number // 1 to 100
  level: number // 1 to 5 (LEVELS)
  parts: Record<DifficultyPart, number> // the score split by what makes it hard (they add up to the raw score)
}

/** The five levels of the scale, twenty points each. */
export const LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Expert']

// The weights of each feature (a first guess, as Pianor's are)
const WEIGHTS = {
  notesPerSecond: 1,
  rhythm: 0.8, // per kind of place in the beat a note starts on
  across: 0.4, // per note held across a beat (syncopation), at most 3 a bar
  leap: 0.35, // per point of leap (a 3rd 1, a 5th 3, an octave 5.5)
  accidental: 0.6, // per melody note outside the key
  chordsPerSecond: 1.6,
  chordColour: 0.45, // per point of a chord's colour (chordColour)
  outsideRoot: 0.35, // per chord whose root is outside the key
  chordLeap: 0.25, // a leap between two notes of the chord sounding counts this much of a leap
  repeat: 0.15, // the melody of a bar repeating an earlier bar's pattern counts this much
  sameness: 0.6, // a piece whose bars all repeat a pattern has its melody, rhythm and speed counted 40%
  peak: 0.5, // how much the hardest bar counts above the mean
  tempo: 0.07, // per bpm above 100
  keySignature: 0.35, // per sharp or flat
  range: 0.12, // per semitone of melody beyond an octave within four bars
  keyChange: 0.8, // per change of key
  meterChange: 0.8, // at most 5 changes count
  oddMeter: 1.2, // a bar of 5 or 7 beats, or a compound meter
  chordVariety: 0.08, // per different chord beyond 4, at most 30
  length: 0.8, // per doubling of the length beyond 16 bars
}

// How hard each style is to keep up in the left hand, its rhythm and feel (added once)
const STYLE_WEIGHT: Record<string, number> = {
  ballad: 0.3, 'straight pop/rock': 0.4, blues: 0.8, swing: 1.2, baroque: 0.6, 'bossa-nova': 1.8, latin: 2.2,
}

// The scale: points = 100 (1 - e^(-(score - FLOOR) / TAIL)), so the points climb more slowly as the
// score grows. Fitted on the shipped songs: a twentieth of them under 10 points, half under 30, all
// but a twentieth under 52
const FLOOR = 3.5
const TAIL = 11

/** The pitch classes of a key's scale: major, or natural minor with its raised 6th and 7th too. */
function scaleOf(key: number, minor: boolean): Set<number> {
  const steps = minor ? [0, 2, 3, 5, 7, 8, 9, 10, 11] : [0, 2, 4, 5, 7, 9, 11]
  return new Set(steps.map((step) => (key + step) % 12))
}

/** Sharps or flats of a key signature (minor keys as their relative major). */
function signatureCount(key: number, minor: boolean): number {
  const major = minor ? (key + 3) % 12 : key
  return Math.abs([0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5][major])
}

/**
 * How far a chord is from a plain one, in points: a triad 0, a seventh or sixth chord 0.5, each
 * extension (9, 11, 13) 0.5, each alteration (b9, #9, #11, b13, b5, #5, alt) 1, a slash bass 0.5,
 * a diminished, augmented, half-diminished or suspended chord 0.5.
 */
export function chordColour(chord: Chord): number {
  let points = 0
  if (['maj7', 'maj6', 'dom7', 'sus7', 'min7', 'min6', 'minMaj7', 'half', 'dim7', 'dimMaj7'].includes(chord.quality)) points += 0.5
  if (['dim', 'dim7', 'dimMaj7', 'aug', 'half', 'sus', 'sus2', 'sus7', 'minMaj7'].includes(chord.quality)) points += 0.5
  points += (chord.suffix.match(/(?<![b#])(9|11|13)/g) ?? []).length * 0.5
  points += chord.tensions.filter((t) => !t.startsWith('no')).length
  if (chord.bass !== chord.root) points += 0.5
  return points
}

/** The pitch classes of a chord (its tones and bass); none for no chord. */
function chordPitchClasses(chord: Chord | null): Set<number> {
  if (!chord) return new Set()
  return new Set([...chordTones(chord).map((t) => (chord.root + t) % 12), chord.bass])
}

/** Leap points of an interval in semitones: nothing for a step, a 3rd 1, a 5th 3, an octave 5.5. */
const leapPoints = (semitones: number) => (Math.abs(semitones) >= 3 ? (Math.abs(semitones) - 1) / 2 : 0)

/** The kind of place in the beat a note starts on: on it (none), half a beat, a quarter, a third, other. */
function placeOf(at: number): 'half' | 'quarter' | 'third' | 'other' | null {
  const phase = at - Math.floor(at + 1e-6)
  if (phase < 0.02 || phase > 0.98) return null
  if (Math.abs(phase - 0.5) < 0.02) return 'half'
  if (Math.abs(phase * 4 - Math.round(phase * 4)) < 0.04) return 'quarter'
  if (Math.abs(phase * 3 - Math.round(phase * 3)) < 0.04) return 'third'
  return 'other'
}
const PLACE_WEIGHT = { half: 1, quarter: 1, third: 2.5, other: 2 } as const

const noParts = (): Record<DifficultyPart, number> => ({ tempo: 0, rhythm: 0, melody: 0, harmony: 0, reading: 0, style: 0, length: 0 })

/** The difficulty of a chart: its points, level and parts. */
export function chartDifficulty(chart: Chart): Difficulty {
  const meters = barMeters(chart)
  const bpm = chart.bpm || 120
  const secondsPerBeat = 60 / bpm
  // The key in force in each bar (key changes at the bar's start or inside it)
  let key = chart.key
  let minor = !!chart.minor
  let keyChanges = 0
  const notesByBar = new Map<number, { at: number; beats: number; pitch: number }[]>()
  for (const note of chart.melody?.notes ?? []) notesByBar.set(note.bar, [...(notesByBar.get(note.bar) ?? []), note])
  const chords = new Set<string>()
  const shapes = new Set<string>() // the patterns of the bars already played
  let repeated = 0 // the bars repeating one
  let inForce: Chord | null = null // the chord going on from the bars before
  let lastPitch: number | null = null
  const spans: [number, number][] = [] // each bar's lowest and highest melody note
  const barParts: Record<DifficultyPart, number>[] = []
  chart.bars.forEach((bar, index) => {
    if (bar.spacer) return
    const parts = noParts()
    const beats = meters[index]?.beats ?? 4
    const seconds = beats * secondsPerBeat
    for (const change of bar.keys ?? []) {
      if (index > 0 || change.beats > 0) keyChanges++
      key = change.key
      minor = !!change.minor
    }
    const scale = scaleOf(key, minor)
    // Melody
    const notes = (notesByBar.get(index) ?? []).sort((a, b) => a.at - b.at)
    // The chord sounding at each note (a bar without chords goes on with the last one)
    if (notes.length) spans.push([Math.min(...notes.map((n) => n.pitch)), Math.max(...notes.map((n) => n.pitch))])
    const chordSpans = bar.chords.map((c, i) => ({ start: bar.chords.slice(0, i).reduce((sum, x) => sum + x.beats, 0), chord: c.symbol ? parseChord(c.symbol) : null }))
    const chordAt = (at: number) => {
      const found = chordSpans.filter((span) => span.start <= at + 1e-6).at(-1)
      return found ? found.chord : inForce
    }
    parts.tempo += WEIGHTS.notesPerSecond * (notes.length / seconds)
    const places = new Set(notes.map((n) => placeOf(n.at)).filter((p) => p !== null))
    parts.rhythm += WEIGHTS.rhythm * [...places].reduce((sum, place) => sum + PLACE_WEIGHT[place!], 0)
    const across = notes.filter((n) => placeOf(n.at) !== null && Math.floor(n.at + n.beats - 1e-6) > Math.floor(n.at + 1e-6)).length
    parts.rhythm += WEIGHTS.across * Math.min(3, across)
    const leaps = new Set<number>() // the leaps already made in this bar
    for (const note of notes) {
      if (lastPitch !== null) {
        // A leap between two notes of the chord sounding is the hand's own shape, and a leap made
        // again in the same bar (a figure repeated) is already known: both count less
        const tones = chordPitchClasses(chordAt(note.at))
        const inChord = tones.has(note.pitch % 12) && tones.has(lastPitch % 12)
        const interval = note.pitch - lastPitch
        parts.melody += WEIGHTS.leap * leapPoints(interval) * (inChord ? WEIGHTS.chordLeap : 1) * (leaps.has(interval) ? WEIGHTS.repeat : 1)
        leaps.add(interval)
      }
      lastPitch = note.pitch
      if (!scale.has(note.pitch % 12)) parts.reading += WEIGHTS.accidental
    }
    // Harmony
    const parsed = bar.chords.map((c) => (c.symbol ? parseChord(c.symbol) : null)).filter((c): c is Chord => !!c)
    parts.harmony += WEIGHTS.chordsPerSecond * (parsed.length / seconds)
    for (const chord of parsed) {
      parts.harmony += WEIGHTS.chordColour * chordColour(chord)
      if (!scale.has(chord.root)) parts.harmony += WEIGHTS.outsideRoot
    }
    for (const c of bar.chords) if (c.symbol) chords.add(c.symbol)
    if (chordSpans.length) inForce = chordSpans.at(-1)!.chord
    // A bar playing a pattern heard before (the same rhythm and the same ups and downs, on any
    // chord) is read and played far more easily: its melody counts for much less
    const shape = notes.map((n, i) => `${n.at.toFixed(2)}/${n.beats.toFixed(2)}/${i ? Math.sign(n.pitch - notes[i - 1].pitch) : ''}`).join(' ')
    if (notes.length >= 3 && shapes.has(shape)) {
      for (const part of ['tempo', 'rhythm', 'melody', 'reading'] as const) parts[part] *= WEIGHTS.repeat
      repeated++
    }
    shapes.add(shape)
    barParts.push(parts)
  })
  // The piece: the mean of its bars, the hardest bar counting a little more
  const total = (p: Record<DifficultyPart, number>) => DIFFICULTY_PARTS.reduce((sum, part) => sum + p[part], 0)
  const parts = noParts()
  if (barParts.length) {
    const hardest = barParts.reduce((a, b) => (total(b) > total(a) ? b : a))
    for (const part of DIFFICULTY_PARTS) {
      const mean = barParts.reduce((sum, p) => sum + p[part], 0) / barParts.length
      parts[part] = mean + WEIGHTS.peak * Math.max(0, hardest[part] - mean)
    }
  }
  // A piece made of one pattern (a prelude's figure on every chord) is learnt once: its hardest
  // bar and its melody's range count less, as much less as the share of its bars repeating a pattern
  const sameness = 1 - WEIGHTS.sameness * (barParts.length ? repeated / barParts.length : 0)
  for (const part of ['tempo', 'rhythm', 'melody'] as const) parts[part] *= sameness
  parts.tempo += WEIGHTS.tempo * Math.max(0, bpm - 100)
  parts.style += STYLE_WEIGHT[chart.style] ?? 1
  parts.reading += WEIGHTS.keySignature * signatureCount(chart.key, !!chart.minor)
  // The range the hand covers within a phrase (four bars), not over the whole piece
  const reach = spans.reduce((widest, _, i) => {
    const phrase = spans.slice(i, i + 4)
    return Math.max(widest, Math.max(...phrase.map((s) => s[1])) - Math.min(...phrase.map((s) => s[0])))
  }, 0)
  parts.melody += WEIGHTS.range * Math.max(0, reach - 12) * sameness
  parts.reading += WEIGHTS.keyChange * keyChanges
  const meterChanges = chart.bars.filter((bar, i) => i > 0 && bar.time && !bar.partial).length
  parts.rhythm += WEIGHTS.meterChange * Math.min(5, meterChanges)
  if (meters.some((m) => m.compound || m.beats === 5 || m.beats === 7)) parts.rhythm += WEIGHTS.oddMeter
  parts.harmony += WEIGHTS.chordVariety * Math.min(30, Math.max(0, chords.size - 4))
  parts.length += WEIGHTS.length * Math.max(0, Math.log2(barParts.length / 16))
  const score = total(parts)
  const points = Math.max(1, Math.min(100, Math.round(100 * (1 - Math.exp(-Math.max(0, score - FLOOR) / TAIL)))))
  return { points, level: Math.min(5, Math.ceil(points / 20)), parts }
}

// Charts are scored once (the catalogue holds 1,500 songs): by chart object
const cache = new WeakMap<Chart, Difficulty>()

/** The difficulty of a chart, worked out once per chart. */
export function difficultyOf(chart: Chart): Difficulty {
  let found = cache.get(chart)
  if (!found) {
    found = chartDifficulty(chart)
    cache.set(chart, found)
  }
  return found
}

/** What makes a chart hard, in words: its two biggest parts ("chords and rhythm"). */
export function difficultyWhy(difficulty: Difficulty): string {
  const top = [...DIFFICULTY_PARTS].sort((a, b) => difficulty.parts[b] - difficulty.parts[a]).slice(0, 2)
  return top.map((part) => PART_NAMES[part]).join(' and ')
}
