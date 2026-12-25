// Practice weak spots (the home screen's To work on, its menu ROUTES.weakSpots): short drills of
// DRILL_BARS bars, written on the spot from what game/skills.ts knows, played DRILL_CHORUSES times
// so the same changes come back. Like OddKeys' compose.ts, many candidates are written and the
// model says which one teaches most: hard enough (about TARGET right), with as much as possible of
// what goes wrong for the player.
//
//   mistake   the most frequent mistake: a slip on a kind of chord (a 12-bar line around the cycle
//             of fourths, each bar that chord and the one that differs only where the slip is, or
//             with shell voicings when the third or seventh is left out), a melody note played
//             for another (a lick over a line, chosen for how often it writes that note), or a way
//             of misreading notes (skills.ts frequentPatterns): a lick over a line in a key with
//             many flats or sharps for a key signature left out, chosen for its accidentals, its
//             leaps or its notes off the staff, or on the beat for ahead of the band or behind it;
//             long notes let go too early go to Exercises Sightreading, a guide-tone line of one
//             held note per chord (PATTERN_EXERCISE)
//   chords    a line of progressions from the catalog (as the endless lines join them), the one
//             whose chords the model finds hardest without going under TARGET
//   melody    a lick over such a line, chosen the same way from its notes

import type { Voicing } from '../exercises/sightReading'
import { infiniteLine } from '../exercises/sightReading'
import { lickShape, withLick } from '../exercises/lickReading'
import type { Progression } from '../exercises/nameProgression'
import { chartFromMeasures, type Chart } from '../music/chart'
import { parseChord, type Chord } from '../music/chords'
import type { Tune } from '../music/songs'
import {
  chance, chordTraits, frequentPatterns, frequentSlips, mixUps, noteTraits, pitchName, skillModel, slipWords, spotWords, weakSpots,
  type SkillModel, type Trait,
} from './skills'
import { signature, spellPitch } from '../music/abc'

export type DrillKind = 'mistake' | 'chords' | 'melody'
export const DRILL_KINDS: DrillKind[] = ['mistake', 'chords', 'melody']
export const DRILL_BARS = 12
export const DRILL_CHORUSES = 3
const TARGET = 0.8 // the share right a drill aims at: about one in five wrong
const CANDIDATES = 40
const ENOUGH = 40 // chords or notes judged before the model is asked
const TEMPOS = [60, 70, 80, 90, 100, 110, 120, 140, 160, 180]
const DEFAULT_BPM = 90 // until the model knows what the tempo does

/** A drill: what to play, at what tempo, in what voicing, and what it is for. */
export interface Drill {
  chart: Chart // the chords (and, for a melody line, the lick written over them)
  bpm: number
  voicing?: Voicing // Chord Sightreading: how its chords must be voiced
  lickId?: string // Lick Sightreading: the lick
  about: string // one line, shown over the drill
}

/** The most frequent mistake now, if the model has one: a slip on chords, a note played for another, or a way of misreading notes. */
export type TopMistake =
  | { kind: 'slip'; slip: string; chord: string; words: string }
  | { kind: 'mixup'; written: number; played: number; words: string }
  | { kind: 'pattern'; pattern: string; words: string }

/** What a melody drill aims at: a note played for another, or a way of misreading notes. */
export type MelodyAim = { written: number; played: number } | { pattern: string }

// The exercise for long notes let go too early: a guide-tone line around the cycle of fourths,
// one note held for each chord (Exercises Sightreading, exerciseBuilder.ts specs)
export const PATTERN_EXERCISE = 'line;move=fourthUp;keys=12;line=guide3'

/** The mistake made most lately: the slip, the mix-up or the misreading seen more often (a misreading explains many notes: it goes first on a tie). */
export function topMistake(m: SkillModel = skillModel()): TopMistake | null {
  const slip = frequentSlips(m)[0]
  const mix = mixUps(m)[0]
  const pattern = frequentPatterns(m)[0]
  const found: [number, TopMistake][] = []
  if (pattern) found.push([pattern.count + 0.01, { kind: 'pattern', pattern: pattern.pattern, words: pattern.words }])
  if (slip) found.push([slip.count, { kind: 'slip', slip: slip.slip, chord: slip.kind, words: slipWords(slip.slip, slip.kind) }])
  if (mix) found.push([mix[2], { kind: 'mixup', written: mix[0], played: mix[1], words: `You play ${pitchName(mix[1])} for ${pitchName(mix[0])}` }])
  return found.sort((a, b) => b[0] - a[0])[0]?.[1] ?? null
}

/** Whether the model knows enough of chords ('c:') or melody notes ('n:') to write a drill. */
export const knowsEnough = (area: 'c:' | 'n:', m: SkillModel = skillModel()) => (m.weights[`${area}always`]?.[1] ?? 0) >= ENOUGH

/** The weak spots of an area, in words (for the menu). */
export const weakWords = (area: 'c:' | 'n:', m: SkillModel = skillModel()) =>
  weakSpots(m).filter((spot) => spot.startsWith(area)).slice(0, 3).map(spotWords)

// ---- Chords of a kind, in symbols ----

// The suffix of each chord kind (skills.ts chordKind), and of the chord that differs from it only
// by the note a slip gets wrong (the third, the seventh, the fifth)
const SUFFIX: Record<string, string> = {
  maj: '', maj6: '6', maj7: '^7', dom7: '7', alt: '7alt', min: '-', min6: '-6', min7: '-7', minMaj7: '-^7',
  half: 'h7', dim7: 'o7', dim: 'o', aug: '+', sus: '7sus',
}
const OTHER_THIRD: Record<string, string> = {
  min: '', min6: '6', min7: '7', minMaj7: '^7', half: '7b5', dim: '', dim7: '7', maj: '-', maj6: '-6', maj7: '-^7', dom7: '-7', alt: '-7', aug: '-',
}
const OTHER_SEVENTH: Record<string, string> = { dom7: '^7', min7: '-^7', half: 'o^7', sus: '^7', alt: '^7', maj7: '7', minMaj7: '-7' }
const OTHER_FIFTH: Record<string, string> = { half: '-7', alt: '7', aug: '', dim: '-', dim7: '-7' }

/** The twelve roots around the cycle of fourths from one, as written (flats). */
const cycle = (from: number) => Array.from({ length: 12 }, (_, i) => pitchName((from + i * 5) % 12).replace('♭', 'b'))

/** A chart of written bars, in a key (C unless said), at a tempo. */
const drillChart = (title: string, bars: string[][], bpm: number, key = 0): Chart =>
  chartFromMeasures({ title, style: 'swing', key, bpm }, bars)

/** The 12-bar line for a slip on a kind of chord, and the voicing it is played in. */
export function slipDrill(slip: string, kind: string, random: () => number = Math.random): Drill {
  const roots = cycle(Math.floor(random() * 12))
  const suffix = SUFFIX[kind] ?? '7'
  const other = slip.startsWith('third-') ? OTHER_THIRD[kind] : slip.startsWith('seventh-') && slip !== 'seventh-missing'
    ? OTHER_SEVENTH[kind] : slip === 'fifth-natural' ? OTHER_FIFTH[kind] : undefined
  // Each bar the chord, then the one that differs only where the slip is: the difference is the lesson
  const bars = roots.slice(0, DRILL_BARS).map((root) => other !== undefined ? [root + suffix, root + other] : [root + suffix])
  const voicing: Voicing | undefined = slip === 'seventh-missing' || slip === 'third-missing' ? 'shell' : undefined
  const words = slipWords(slip, kind)
  const about = other !== undefined
    ? `${words}: each bar has that chord, then the one that differs only there. Listen for the difference.`
    : voicing ? `${words}: play shell voicings, the root, third and seventh of each chord.` : `${words}: one around the cycle of fourths.`
  return { chart: drillChart('Drill. Your most common mistake', bars, DEFAULT_BPM), bpm: DEFAULT_BPM, voicing, about }
}

// ---- Choosing among candidates ----

/** The chords of a chart in order, with their lengths in beats. */
function chartChords(chart: Chart): { chord: Chord; beats: number }[] {
  return chart.bars.flatMap((bar) => bar.chords.flatMap(({ symbol, beats }) => {
    const chord = symbol ? parseChord(symbol) : null
    return chord ? [{ chord, beats }] : []
  }))
}

/** The traits of every chord of a chart, at a tempo. */
const chordsAt = (chart: Chart, bpm: number, voicing?: Voicing): Trait[][] =>
  chartChords(chart).map(({ chord, beats }, i, all) => chordTraits(chord, { beats, before: all[i - 1]?.chord, bpm, voicing }))

/** The traits of every melody note of a chart, at a tempo. */
const notesAt = (chart: Chart, bpm: number): Trait[][] => {
  const notes = chart.melody?.notes ?? []
  return notes.map((note, i) => noteTraits(note.pitch, { at: note.at, beats: note.beats, before: notes[i - 1]?.pitch, bpm }))
}

/** How much a candidate teaches: near TARGET right, with many chords or notes of the weak spots. */
function worth(m: SkillModel, all: Trait[][], weak: Set<string>): number {
  if (!all.length) return -Infinity
  const sure = all.reduce((sum, traits) => sum + chance(m, traits), 0) / all.length
  const useful = all.filter((traits) => traits.some((one) => weak.has(typeof one === 'string' ? one : one[0]))).length / all.length
  return -2.5 * Math.abs(sure - TARGET) + 1.2 * Math.min(0.6, useful)
}

/** The tempo at which the model expects about TARGET right (the default until it knows the tempo's part). */
function tempoFor(m: SkillModel, area: 'c:' | 'n:', all: (bpm: number) => Trait[][]): number {
  if ((m.weights[`${area}fast`]?.[1] ?? 0) < 30) return DEFAULT_BPM
  const off = (bpm: number) => {
    const traits = all(bpm)
    return Math.abs(traits.reduce((sum, one) => sum + chance(m, one), 0) / Math.max(1, traits.length) - TARGET)
  }
  return TEMPOS.reduce((best, bpm) => (off(bpm) < off(best) ? bpm : best))
}

// Jazz cells, as (semitones above the key, suffix): the catalog's progressions are mostly
// triads and sevenths, and leave out half-diminished, altered, diminished passing and sus chords.
// A cell of three ends on a bar of its own; two chords share each other bar.
const CELLS: [number, string][][] = [
  [[2, '-7'], [7, '7'], [0, '^7']], // ii-V-I
  [[2, 'h7'], [7, '7b9'], [0, '-6']], // minor ii-V-i
  [[2, 'h7'], [7, '7alt'], [0, '-^7']], // minor ii-V-i, altered
  [[0, '^7'], [9, '-7'], [2, '-7'], [7, '7']], // I-vi-ii-V
  [[4, '-7'], [9, '7'], [2, '-7'], [7, '7']], // iii-VI-ii-V
  [[2, '-7'], [1, '7'], [0, '^7']], // the tritone substitute
  [[5, '-7'], [10, '7'], [0, '^7']], // the backdoor
  [[0, '^7'], [1, 'o7'], [2, '-7'], [7, '7']], // a passing diminished
  [[7, '7sus'], [7, '7'], [0, '6']], // sus, then the dominant
  [[0, '-6'], [9, 'h7'], [2, 'h7'], [7, '7alt']], // minor turnaround
  [[0, '^7'], [0, '+'], [9, '-7'], [2, '7']], // the raised fifth passing
]

// The cells that stay in a major key, for a line in one key (its key signature to read)
const KEY_CELLS = [0, 3, 4, 6, 7].map((i) => CELLS[i])
// Keys with many flats or sharps written in the key signature: F, B♭, E♭, A♭, D♭ and G, D, A, E, B
const FLAT_KEYS = [5, 10, 3, 8, 1]
const SHARP_KEYS = [7, 2, 9, 4, 11]

/**
 * A line of DRILL_BARS bars of jazz cells, each in a key of its own; with `key`, all in that key,
 * which the chart is written in (its key signature).
 */
export function jazzLine(random: () => number, key?: number): Chart {
  const bars: string[][] = []
  const cells = key === undefined ? CELLS : KEY_CELLS
  while (bars.length < DRILL_BARS) {
    const cell = cells[Math.floor(random() * cells.length)]
    const root = key ?? Math.floor(random() * 12)
    const chords = cell.map(([up, suffix]) => pitchName((root + up) % 12).replace('♭', 'b') + suffix)
    for (let i = 0; i < chords.length; i += 2) bars.push(chords.slice(i, i + 2))
  }
  return drillChart('Drill', bars.slice(0, DRILL_BARS), DEFAULT_BPM, key ?? 0)
}

/**
 * How well a line's melody fits a misreading's drill, from 0 to 1: the share of its notes that can
 * show the mistake (written with the key signature's sharp or flat, with an accidental of their
 * own, after a leap, off the staff, on the beat).
 */
export function patternFit(chart: Chart, pattern: string): number {
  const notes = chart.melody?.notes ?? []
  if (!notes.length) return 0
  const majorPc = chart.key
  const fits = notes.filter((note, i) => {
    const spelled = spellPitch(note.pitch, majorPc)
    const fromKey = signature(majorPc)[spelled.letter]
    switch (pattern) {
      case 'key-flat': case 'key-sharp': return spelled.accidental !== 0 && spelled.accidental === fromKey
      case 'accidental': return spelled.accidental !== fromKey
      case 'octave': return note.pitch < 60 || note.pitch > 81
      case 'rush': case 'drag': return Math.abs(note.at - Math.round(note.at)) < 0.01
      default: return i > 0 && Math.abs(note.pitch - notes[i - 1].pitch) >= 3 // a misread line or space: after a leap
    }
  })
  return fits.length / notes.length
}

/** What a misreading's drill says over it. */
const PATTERN_ADVICE: Record<string, string> = {
  'key-flat': 'This line stays in a key with many flats. Say the key signature before you start, and play its flats.',
  'key-sharp': 'This line stays in a key with many sharps. Say the key signature before you start, and play its sharps.',
  accidental: 'This line has many sharps, flats and naturals written before notes. They last to the end of the bar.',
  octave: 'This line goes above and below the staff. Count the ledger lines before you play.',
  rush: 'Many notes fall on the beat. Play them with the drums, not before them.',
  drag: 'Many notes fall on the beat. Play them with the drums, not after them.',
}
const READING_ADVICE = 'This line has many leaps. Name each note before you play it, counting lines and spaces from one you know.'

/** A line of DRILL_BARS bars joined from progressions of the catalog, as the endless lines are. */
function progressionLine(progressions: Progression[], random: () => number): Chart {
  let line = infiniteLine(progressions, {}, false, random, undefined, 4, 1)
  while (line.chart.bars.length < DRILL_BARS) {
    const more = infiniteLine(progressions, {}, false, random, line.steps.at(-1), 4, 1)
    line = { ...more, chart: { ...line.chart, bars: [...line.chart.bars, ...more.chart.bars] } }
  }
  return { ...line.chart, bars: line.chart.bars.slice(0, DRILL_BARS) }
}

/** The chord drill: the line of progressions the model finds most useful, and the voicing it is weakest in. */
export function chordDrill(progressions: Progression[], m: SkillModel = skillModel(), random: () => number = Math.random): Drill {
  const weak = new Set(weakSpots(m).filter((spot) => spot.startsWith('c:')))
  const voicing = [...weak].find((spot) => spot.startsWith('c:voicing:'))?.slice('c:voicing:'.length) as Voicing | undefined
  // Half from the catalog, half jazz cells
  const candidates = Array.from({ length: CANDIDATES }, (_, i) => (i % 2 ? jazzLine(random) : progressionLine(progressions, random)))
  const chosen = candidates
    .map((chart) => ({ chart, worth: worth(m, chordsAt(chart, DEFAULT_BPM, voicing), weak) + random() * 0.05 }))
    .sort((a, b) => b.worth - a.worth)[0].chart
  const bpm = tempoFor(m, 'c:', (at) => chordsAt(chosen, at, voicing))
  const words = weakWords('c:', m)
  return {
    chart: { ...chosen, title: 'Drill. Your chord weak spots', bpm }, bpm, voicing,
    about: words.length ? `Written for: ${words.join(', ')}.` : 'Written for what the model finds hardest for you.',
  }
}

/**
 * The melody drill: a lick over a line of progressions, the pair the model finds most useful; for
 * a mix-up, the pair that writes the note played wrong most often.
 */
export function melodyDrill(progressions: Progression[], licks: Tune[], m: SkillModel = skillModel(),
  random: () => number = Math.random, aim?: MelodyAim): Drill | null {
  const weak = new Set(weakSpots(m).filter((spot) => spot.startsWith('n:')))
  const pattern = aim && 'pattern' in aim ? aim.pattern : null
  const mixup = aim && 'written' in aim ? aim : null
  // A key signature left out: every line in a key with many flats (or sharps), the lick in that key
  const keys = pattern === 'key-flat' ? FLAT_KEYS : pattern === 'key-sharp' ? SHARP_KEYS : null
  const candidates = Array.from({ length: CANDIDATES }, () => {
    const lick = licks[Math.floor(random() * licks.length)]
    const shape = lick && lickShape(lick.chart)
    const line = keys ? jazzLine(random, keys[Math.floor(random() * keys.length)])
      : random() < 0.5 ? jazzLine(random) : progressionLine(progressions, random)
    return shape ? { lick, chart: withLick(line, shape, { rest: false }) } : null
  }).filter((one) => !!one)
  if (!candidates.length) return null
  const score = ({ chart }: { chart: Chart }) => {
    const notes = chart.melody?.notes ?? []
    if (mixup) return notes.filter((note) => note.pitch % 12 === mixup.written).length / Math.max(1, notes.length)
    if (pattern) return patternFit(chart, pattern)
    return worth(m, notesAt(chart, DEFAULT_BPM), weak)
  }
  const chosen = candidates.map((one) => ({ ...one, worth: score(one) + random() * 0.02 })).sort((a, b) => b.worth - a.worth)[0]
  // A misreading is read slower, with time to look
  const bpm = Math.max(TEMPOS[0], tempoFor(m, 'n:', (at) => notesAt(chosen.chart, at)) - (pattern ? 20 : 0))
  const words = weakWords('n:', m)
  const about = mixup
    ? `You play ${pitchName(mixup.played)} for ${pitchName(mixup.written)}: this line writes ${pitchName(mixup.written)} often. Look before you play it.`
    : pattern ? `${frequentPatterns(m).find((one) => one.pattern === pattern)?.words ?? 'Your most common mistake'}. ${PATTERN_ADVICE[pattern] ?? READING_ADVICE}`
      : words.length ? `Written for: ${words.join(', ')}.` : 'Written for what the model finds hardest for you.'
  // The chords only: Lick Sightreading writes the lick over them again
  const { melody: _melody, ...chords } = chosen.chart
  return { chart: { ...chords, title: aim ? 'Drill. Your most common mistake' : 'Drill. Your melody weak spots', bpm }, bpm, lickId: chosen.lick.id, about }
}

/** A drill's chart as a song of the list (kept for this visit only). */
export const drillTune = (drill: Drill): Tune => ({ id: `drill-${Date.now()}`, chart: drill.chart, source: 'example', addedAt: Date.now() })
