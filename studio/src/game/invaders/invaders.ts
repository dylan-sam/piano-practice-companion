// Interval & Chord Invaders, the rules: what can be asked (intervals, or chords as Roman numerals
// of a key), the notes each question sounds, whether an answer (a button, or keys played on a
// MIDI keyboard) is right, and the invaders' formation, which marches and comes down faster wave
// after wave.

import { matchesPlayedChord } from '../../exercises/sightReading'
import { noteName, parseChord } from '../../music/chords'
import { speedFactor, type GameSpeed } from '../speed'
import { focusPick } from '../mistakes'

export type InvadersMode = 'intervals' | 'chords'
export type Direction = 'up' | 'down' | 'together' | 'mixed'

export interface IntervalChoice { id: string; name: string; semitones: number }
export const INTERVALS: IntervalChoice[] = [
  { id: 'm2', name: 'Minor 2nd', semitones: 1 }, { id: 'M2', name: 'Major 2nd', semitones: 2 },
  { id: 'm3', name: 'Minor 3rd', semitones: 3 }, { id: 'M3', name: 'Major 3rd', semitones: 4 },
  { id: 'P4', name: 'Perfect 4th', semitones: 5 }, { id: 'TT', name: 'Tritone', semitones: 6 },
  { id: 'P5', name: 'Perfect 5th', semitones: 7 }, { id: 'm6', name: 'Minor 6th', semitones: 8 },
  { id: 'M6', name: 'Major 6th', semitones: 9 }, { id: 'm7', name: 'Minor 7th', semitones: 10 },
  { id: 'M7', name: 'Major 7th', semitones: 11 }, { id: 'P8', name: 'Octave', semitones: 12 },
]

/** A chord of the key: its Roman numeral, its root above the tonic and its quality (chord notation). */
export interface ChordChoice { id: string; group: string; degree: number; quality: string }
export const CHORDS: ChordChoice[] = [
  { id: 'I', group: 'Triads', degree: 0, quality: '' }, { id: 'ii', group: 'Triads', degree: 2, quality: '-' },
  { id: 'iii', group: 'Triads', degree: 4, quality: '-' }, { id: 'IV', group: 'Triads', degree: 5, quality: '' },
  { id: 'V', group: 'Triads', degree: 7, quality: '' }, { id: 'vi', group: 'Triads', degree: 9, quality: '-' },
  { id: 'vii°', group: 'Triads', degree: 11, quality: 'o' },
  { id: 'IΔ7', group: 'Sevenths', degree: 0, quality: '^7' }, { id: 'ii7', group: 'Sevenths', degree: 2, quality: '-7' },
  { id: 'iii7', group: 'Sevenths', degree: 4, quality: '-7' }, { id: 'IVΔ7', group: 'Sevenths', degree: 5, quality: '^7' },
  { id: 'V7', group: 'Sevenths', degree: 7, quality: '7' }, { id: 'vi7', group: 'Sevenths', degree: 9, quality: '-7' },
  { id: 'viiø7', group: 'Sevenths', degree: 11, quality: 'h7' },
  { id: 'iv', group: 'Borrowed and secondary', degree: 5, quality: '-' }, { id: '♭III', group: 'Borrowed and secondary', degree: 3, quality: '' },
  { id: '♭VI', group: 'Borrowed and secondary', degree: 8, quality: '' }, { id: '♭VII', group: 'Borrowed and secondary', degree: 10, quality: '' },
  { id: 'II7', group: 'Borrowed and secondary', degree: 2, quality: '7' }, { id: 'VI7', group: 'Borrowed and secondary', degree: 9, quality: '7' },
]

/** The game's settings, kept on this device. */
export interface InvadersSettings {
  mode: InvadersMode
  intervals: string[]
  direction: Direction
  chords: string[]
  key: number | 'random' // the key the chords are in (and the intervals start from)
  speed?: GameSpeed // how fast the invaders come (before it existed: normal)
  focus?: boolean // the intervals and chords missed come back more often (mistakes.ts)
}

export const DEFAULT_INVADERS: InvadersSettings = {
  mode: 'intervals', intervals: ['M2', 'M3', 'P4', 'P5', 'P8'], direction: 'up', chords: ['I', 'ii', 'IV', 'V', 'vi'], key: 0,
}
export const MIN_CHOICES = 2

/** Whether a stored value is the game's settings. */
export function isInvadersSettings(value: unknown): value is InvadersSettings {
  const v = value as Partial<InvadersSettings> | null
  return !!v && (v.mode === 'intervals' || v.mode === 'chords') && Array.isArray(v.intervals) && Array.isArray(v.chords) &&
    ['up', 'down', 'together', 'mixed'].includes(v.direction ?? '') && (v.key === 'random' || typeof v.key === 'number')
}

/** The answers on offer: the chosen intervals or chords (in their list's order). */
export function choicesOf(settings: InvadersSettings): string[] {
  return settings.mode === 'intervals'
    ? INTERVALS.filter((i) => settings.intervals.includes(i.id)).map((i) => i.id)
    : CHORDS.filter((c) => settings.chords.includes(c.id)).map((c) => c.id)
}

/** One question: its answer and the notes it sounds (together or one after another). */
export interface Question {
  answer: string
  notes: number[]
  together: boolean
  symbol?: string // a chord's symbol in the key (to judge keys played)
}

/** What a question is remembered as when it is missed (mistakes.ts): "intervals:M3", "chords:V7". */
export const questionItem = (mode: InvadersMode, answer: string): string => `${mode}:${answer}`

/** A remembered item as "To work on" shows it (M3, V7), or null when it is not one. */
export function itemLabel(item: string): string | null {
  const [mode, id] = item.split(':')
  const known = mode === 'intervals' ? INTERVALS.some((i) => i.id === id) : mode === 'chords' && CHORDS.some((c) => c.id === id)
  return known ? id : null
}

/**
 * A question of the settings in a key (`random` gives numbers from 0 to 1): a random answer of
 * those chosen, or with the focus on often one of the mistakes among them (mistakes.ts focusPick).
 */
export function makeQuestion(settings: InvadersSettings, keyPc: number, random: () => number = Math.random, mistakes: Record<string, number> = {}): Question {
  const choices = choicesOf(settings)
  const focused = settings.focus ? focusPick(mistakes, (item) => choices.some((id) => questionItem(settings.mode, id) === item), random) : null
  const answer = focused ? focused.slice(settings.mode.length + 1) : choices[Math.floor(random() * choices.length)]
  if (settings.mode === 'intervals') {
    const interval = INTERVALS.find((i) => i.id === answer)!
    const low = 55 + ((keyPc + Math.floor(random() * 12)) % 12) // G3 to F#4
    const direction = settings.direction === 'mixed' ? (['up', 'down', 'together'] as const)[Math.floor(random() * 3)] : settings.direction
    const notes = direction === 'down' ? [low + interval.semitones, low] : [low, low + interval.semitones]
    return { answer, notes, together: direction === 'together' }
  }
  const chord = CHORDS.find((c) => c.id === answer)!
  const rootPc = (keyPc + chord.degree) % 12
  const root = 48 + rootPc // C3 to B3
  const intervals = chordIntervals(chord.quality)
  return { answer, notes: [root - 12, ...intervals.map((i) => root + i)], together: true, symbol: `${noteName(rootPc, true)}${chord.quality}` }
}

/** The intervals above the root of a chord quality (chord notation). */
function chordIntervals(quality: string): number[] {
  switch (quality) {
    case '-': return [0, 3, 7]
    case 'o': return [0, 3, 6]
    case '^7': return [0, 4, 7, 11]
    case '-7': return [0, 3, 7, 10]
    case '7': return [0, 4, 7, 10]
    case 'h7': return [0, 3, 6, 10]
    default: return [0, 4, 7]
  }
}

/**
 * Whether the keys held answer a question: for an interval, the key of its second note (in any
 * octave; the higher one when they sound together); for a chord, its notes in any voicing
 * (matchesPlayedChord). Null while a chord is not complete yet.
 */
export function keysAnswer(question: Question, held: ReadonlySet<number>, pressed: number): boolean | null {
  if (question.symbol) {
    if (held.size < 3) return null
    return matchesPlayedChord(held, parseChord(question.symbol)!)
  }
  return ((pressed - question.notes[1]) % 12 + 12) % 12 === 0
}

// ---------- The formation ----------

export const COLUMNS = 6
export const ROWS = 3
const MARCH = 0.18 // of the field's width per second, wave 1
const DROP = 0.025 // of the field's height per side reached
const DESCENT = 0.004 // of the field's height per second, wave 1

export interface Invader { id: number; col: number; row: number; alive: boolean }

/** The formation of a wave: where it is (its left edge and top, 0 to 1), which way it goes, who is alive. */
export interface Formation {
  x: number
  y: number
  dir: 1 | -1
  invaders: Invader[]
  wave: number
}

export const FORMATION_WIDTH = 0.6 // of the field
export const FORMATION_HEIGHT = 0.3

/** A new wave, at the top. */
export function newWave(wave: number): Formation {
  const invaders: Invader[] = []
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLUMNS; col++) invaders.push({ id: row * COLUMNS + col, col, row, alive: true })
  return { x: 0.2, y: 0.06, dir: 1, invaders, wave }
}

/** How fast a wave moves: a little faster each wave. */
export const waveSpeed = (wave: number): number => 1 + (wave - 1) * 0.25

/** The formation after `seconds`: it marches across, steps down at each side, and sinks slowly (`pace`: the speed chosen). */
export function march(f: Formation, seconds: number, pace: GameSpeed = 'normal'): Formation {
  const speed = waveSpeed(f.wave) * speedFactor(pace)
  let x = f.x + f.dir * MARCH * speed * seconds
  let y = f.y + DESCENT * speed * seconds
  let dir = f.dir
  if (x < 0 || x > 1 - FORMATION_WIDTH) {
    x = Math.max(0, Math.min(1 - FORMATION_WIDTH, x))
    dir = dir === 1 ? -1 : 1
    y += DROP
  }
  return { ...f, x, y, dir }
}

/** The lowest edge of the living invaders, 0 to 1 (the wave lands at the shields). */
export function formationBottom(f: Formation): number {
  const rows = f.invaders.filter((i) => i.alive).map((i) => i.row)
  if (!rows.length) return f.y
  return f.y + ((Math.max(...rows) + 1) / ROWS) * FORMATION_HEIGHT
}

/** The next invader to ask: one of the lowest living ones, at random. */
export function pickTarget(f: Formation, random: () => number = Math.random): Invader | null {
  const alive = f.invaders.filter((i) => i.alive)
  if (!alive.length) return null
  const lowest = Math.max(...alive.map((i) => i.row))
  const front = alive.filter((i) => i.row === lowest)
  return front[Math.floor(random() * front.length)]
}

/** Points for a hit: 100, 50 more when answered fast, times the combo (up to 4). */
export function points(fast: boolean, combo: number): number {
  return (100 + (fast ? 50 : 0)) * Math.min(4, Math.max(1, combo))
}
