// Judging a melody played on a MIDI keyboard against a lead sheet, note by note.
//
// Every melody note as the band plays it (engine/melody.ts) gets a window around its start: a
// key pressed in that window with the right pitch makes it correct, a wrong pitch marks it wrong
// (it can still be put right inside the window), and a note still unplayed when its window ends
// is missed. Windows never reach past half the gap to the next note, so fast runs stay fair.

import { arrange, type Arrangement } from '../engine/arrange'
import { melodyOccurrences, type MelodyOccurrence } from '../engine/melody'
import type { Chart } from '../music/chart'
import { practiceOptions, type PracticeSettings } from '../music/practice'
import { getStyle } from '../styles'

export type NoteResult = 'correct' | 'wrong' | 'missed'

/**
 * What is checked while reading: the melody, the chords (in any voicing and rhythm), both, or
 * the melody with both hands (each note also an octave below: scales and arpeggios hands together).
 */
export type CheckMode = 'melody' | 'chords' | 'both' | 'together'
export const CHECK_MODES: { id: CheckMode; text: string }[] = [
  { id: 'melody', text: 'Melody only' }, { id: 'chords', text: 'Chords only' }, { id: 'both', text: 'Melody and chords' },
  { id: 'together', text: 'Melody, hands together' },
]

/** Whether a check mode judges the melody notes. */
export const checksMelody = (mode: CheckMode) => mode !== 'chords'

/**
 * The notes to play hands together: each written note, and the same note an octave below for
 * the left hand (with Any octave, any two octaves of it).
 *
 *   C5 at beat 4 -> C5 and C4 at beat 4
 */
export function handsTogether(notes: readonly MelodyOccurrence[]): MelodyOccurrence[] {
  return notes.flatMap((note) => [note, { ...note, pitch: note.pitch - 12 }])
}
/** Whether a check mode judges the chords. */
export const checksChords = (mode: CheckMode) => mode === 'chords' || mode === 'both'

/** How strict the timing is: the most a note may be early or late, in beats. */
export const TIMING_WINDOWS = { easy: 0.4, normal: 0.25, strict: 0.12 } as const
export type Strictness = keyof typeof TIMING_WINDOWS

/** The key of a written note on the sheet: its bar and its start there. */
export const noteKey = (measure: number, at: number) => `${measure}:${Math.round(at * 1000) / 1000}`

/** The running score of one play-through. */
export interface MelodyScore {
  correct: number
  wrong: number // notes played with a wrong pitch and never put right
  missed: number // notes not played at all
  extra: number // keys pressed where no note was due
  offset: number // sum of the correct notes' timing errors, in beats (early < 0 < late)
  absoluteOffset: number // sum of each correct note's distance from its start, in beats
}

export const EMPTY_SCORE: MelodyScore = { correct: 0, wrong: 0, missed: 0, extra: 0, offset: 0, absoluteOffset: 0 }

/** A note being judged: its window and what has been played in it so far. */
interface Target extends MelodyOccurrence {
  from: number
  to: number
  result?: NoteResult
  played?: number // the key pressed for it, played wrong
  done: boolean
}

/** The outcome of one key press. */
export interface Press {
  note?: MelodyOccurrence // the written note the press was taken for, if any
  result: 'correct' | 'wrong' | 'extra'
  offset?: number // beats early (< 0) or late (> 0), for a correct note
}

/** Judge key presses against a melody's notes in time order. */
export class MelodyJudge {
  private readonly targets: Target[]
  private finalized = 0 // notes before this index have been settled
  private readonly anyOctave: boolean
  readonly score: MelodyScore = { ...EMPTY_SCORE }

  /** Give every note its window: `window` beats each side, at most half the gap to its neighbours. */
  constructor(notes: MelodyOccurrence[], window: number, anyOctave: boolean) {
    this.anyOctave = anyOctave
    // The window stops half way to the nearest note starting at another time (notes played
    // together, hands together, share their window)
    const starts = [...new Set(notes.map((note) => note.start))].sort((a, b) => a - b)
    this.targets = notes.map((note) => {
      const i = starts.indexOf(note.start)
      const before = i > 0 ? (note.start - starts[i - 1]) / 2 : window
      const after = i < starts.length - 1 ? (starts[i + 1] - note.start) / 2 : window
      return { ...note, from: note.start - Math.min(window, before), to: note.start + Math.min(window, after), done: false }
    })
  }

  /** Whether a played key is the note's pitch (in any octave, when allowed). */
  private matches(target: Target, pitch: number): boolean {
    return this.anyOctave ? (target.pitch - pitch) % 12 === 0 : target.pitch === pitch
  }

  /** The notes not yet played whose window holds a beat. */
  private openAt(beat: number): Target[] {
    const open: Target[] = []
    for (let i = this.finalized; i < this.targets.length; i++) {
      const target = this.targets[i]
      if (target.from > beat) break
      if (!target.done && beat <= target.to) open.push(target)
    }
    return open
  }

  /** Whether a key pressed at a beat is a melody note due then (the press is not judged). */
  isDue(beat: number, pitch: number): boolean {
    return this.openAt(beat).some((target) => this.matches(target, pitch))
  }

  /** The pitches of the notes not yet played whose window holds a beat (the melody due). */
  duePitches(beat: number): number[] {
    return this.openAt(beat).map((target) => target.pitch)
  }

  /** Judge a key pressed at a beat. */
  press(beat: number, pitch: number): Press {
    const open = this.openAt(beat)
    const byDistance = (a: Target, b: Target) => Math.abs(a.start - beat) - Math.abs(b.start - beat)
    const hit = open.filter((t) => this.matches(t, pitch)).sort(byDistance)[0]
    if (hit) {
      const timingError = beat - hit.start
      hit.result = 'correct'
      hit.done = true
      this.score.correct++
      this.score.offset += timingError
      this.score.absoluteOffset += Math.abs(timingError)
      return { note: hit, result: 'correct', offset: timingError }
    }
    const nearest = open.sort(byDistance)[0]
    if (!nearest) {
      this.score.extra++
      return { result: 'extra' }
    }
    nearest.result = 'wrong'
    nearest.played = pitch
    return { note: nearest, result: 'wrong' }
  }

  /** Wait mode: whether a note due by `beat` is still to be played right. */
  waitingFor(beat: number): boolean {
    for (let i = this.finalized; i < this.targets.length; i++) {
      const target = this.targets[i]
      if (target.start > beat) return false
      if (!target.done) return true
    }
    return false
  }

  /** The pitch of the melody note before one (an earlier start), if any. */
  pitchBefore(note: MelodyOccurrence): number | undefined {
    return this.targets.findLast((target) => target.start < note.start - 1e-6)?.pitch
  }

  /** Settle every note whose window has ended by `beat`: those not played right are wrong (`played`: the key pressed for it) or missed. */
  expire(beat: number): { note: MelodyOccurrence; result: NoteResult; played?: number }[] {
    const settled: { note: MelodyOccurrence; result: NoteResult; played?: number }[] = []
    while (this.finalized < this.targets.length && this.targets[this.finalized].to < beat) {
      const target = this.targets[this.finalized++]
      if (target.done) continue
      target.done = true
      const result = target.result ?? 'missed'
      target.result = result
      this.score[result === 'wrong' ? 'wrong' : 'missed']++
      settled.push({ note: target, result, played: target.played })
    }
    return settled
  }

  /** The number of notes judged so far. */
  get judged(): number {
    return this.score.correct + this.score.wrong + this.score.missed
  }

  /** The number of notes in the melody. */
  get total(): number {
    return this.targets.length
  }
}

/** The share of judged notes played right, in percent (null before any note). */
export function accuracy(score: MelodyScore): number | null {
  const judged = score.correct + score.wrong + score.missed
  return judged ? Math.round((score.correct / judged) * 100) : null
}

/** Convert a sum of note timing errors to an average in milliseconds. */
function averageTimingMs(totalBeats: number, count: number, bpm: number): number | null {
  return count && bpm > 0 ? Math.round((totalBeats / count) * (60000 / bpm)) : null
}

/** The signed average timing of correct notes, showing a tendency to rush or drag. */
export function averageOffsetMs(score: MelodyScore, bpm: number): number | null {
  return averageTimingMs(score.offset, score.correct, bpm)
}

/** The average distance of correct notes from their starts, without early and late cancellation. */
export function averageAbsoluteOffsetMs(score: MelodyScore, bpm: number): number | null {
  return averageTimingMs(score.absoluteOffset, score.correct, bpm)
}

/** A chart arranged for the band, with its melody notes as the judge expects them. */
export interface MelodyArrangement {
  arrangement: Arrangement
  notes: MelodyOccurrence[]
}

/**
 * Arrange a lead sheet (or a chart with a lick) to read its melody: the band plays the chords and
 * the melody (its volume is the Mixer's Melody); the notes are where the band places them (with
 * the style's swing, in each chorus's key). A chunk of an endless line (`chunk`) does not end
 * like a song, and only the first one has a count-in.
 */
export function arrangeMelody(chart: Chart, styleId: string, patternId: string | null, transpose: number, choruses: number,
  practice: PracticeSettings, chunk?: { countIn: boolean }): MelodyArrangement {
  const style = getStyle(styleId)
  const options = { ...practiceOptions(practice), ...(chunk ? { ending: false, countIn: chunk.countIn } : {}) }
  const arrangement = arrange(chart, style, transpose, choruses, options, patternId)
  return { arrangement, notes: melodyOccurrences(chart, arrangement.timeline, style.swing, transpose, options) }
}
