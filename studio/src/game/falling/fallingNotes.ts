// The falling notes: what is drawn falling onto the keyboard (the melody for the right hand, the
// left hand of a lesson's stage, or both hands of a scale), the keyboard's range, and the grade of
// each key hit (Perfect, Good) by how close it lands to its note.

import type { MelodyOccurrence } from '../../engine/melody'
import type { Timeline } from '../../engine/timeline'
import type { Chord } from '../../music/chords'
import { handEvents, STAGE_OF } from '../../lessons/songExcerpt'
import type { LeftHandStage } from '../../exercises/sightReading'
import type { CheckMode } from '../../exercises/melodyReading'

export type Hand = 'right' | 'left'

/** A note to play: its start and end in beats (the band's beats), its key and its hand. */
export interface FallingNote {
  start: number
  end: number
  pitch: number
  hand: Hand
}

export type HitGrade = 'perfect' | 'good'

// How close a key must land to its note for each grade, in beats
export const PERFECT_WITHIN = 0.1
export const GOOD_WITHIN = 0.25
const MIN_KEYS = 25 // the keyboard shows two octaves at least (C to C)

/**
 * Why the falling notes cannot show what is checked, or null when they can: every note must be
 * known, so the chords in any voicing and rhythm (the whole chord, any rhythm) are left out.
 */
export function fallingUnavailable(check: CheckMode, stage: LeftHandStage): string | null {
  if (check === 'melody' || check === 'together') return null
  if (STAGE_OF[stage]) return null
  return 'Falling notes need every note to be known. Choose Melody only, or a left hand other than the whole chord in any rhythm (Reading).'
}

/**
 * The notes that fall: the melody (right hand; checking hands together, its lower copy is the
 * left hand), and when the chords are checked at a stage, the left hand of that stage over the
 * band's timeline (the pattern with the band's swing).
 */
export function fallingNotes(melody: readonly MelodyOccurrence[], check: CheckMode, stage: LeftHandStage,
  timeline: Timeline | null, pattern: string | null, swing: number): FallingNote[] {
  const notes: FallingNote[] = []
  if (check !== 'chords') {
    for (const note of melody) {
      notes.push({ start: note.start, end: note.end, pitch: note.pitch, hand: 'right' })
      if (check === 'together') notes.push({ start: note.start, end: note.end, pitch: note.pitch - 12, hand: 'left' })
    }
  }
  const excerptStage = STAGE_OF[stage]
  if ((check === 'chords' || check === 'both') && excerptStage && timeline) {
    for (const event of handEvents(timeline, excerptStage, pattern ?? undefined, swing, false)) {
      for (const pitch of event.pitches) notes.push({ start: event.at, end: event.at + event.beats, pitch, hand: 'left' })
    }
  }
  return notes.sort((a, b) => a.start - b.start || a.pitch - b.pitch)
}

/** The white key below a key (going down from it), or above it (going up). */
function nextWhite(pitch: number, step: -1 | 1): number {
  let key = pitch + step
  while (isBlack(key)) key += step
  return key
}

/** How many white keys a range of keys has. */
export function whiteKeys(low: number, high: number): number {
  let count = 0
  for (let pitch = low; pitch <= high; pitch++) if (!isBlack(pitch)) count++
  return count
}

// A phone's keyboard shows this many white keys at least, so a song of a few notes is not drawn huge
const MIN_FITTED_WHITES = 10

/**
 * The keyboard of a phone: only the song's notes, from the white key below the lowest to the one
 * above the highest (MIN_FITTED_WHITES at least), so its keys are as wide as the screen allows.
 */
export function fittedRange(notes: readonly FallingNote[]): [low: number, high: number] {
  if (!notes.length) return [48, 72]
  let low = nextWhite(Math.min(...notes.map((n) => n.pitch)), -1)
  let high = nextWhite(Math.max(...notes.map((n) => n.pitch)), 1)
  while (whiteKeys(low, high) < MIN_FITTED_WHITES) {
    if (low > 21 && (high >= 108 || whiteKeys(low, 60) <= whiteKeys(60, high))) low = nextWhite(low, -1)
    else high = nextWhite(high, 1)
  }
  return [Math.max(21, low), Math.min(108, high)]
}

/**
 * The keyboard's lowest and highest keys: the notes' range from C to C, `octaves` at least (two;
 * a wide screen asks for more), the notes kept in the middle and never past the piano's 88 keys.
 */
export function keyboardRange(notes: readonly FallingNote[], octaves = 2): [low: number, high: number] {
  if (!notes.length) return [60 - Math.floor(octaves / 2) * 12, 60 + Math.ceil(octaves / 2) * 12]
  let low = Math.floor(Math.min(...notes.map((n) => n.pitch)) / 12) * 12
  let high = Math.ceil((Math.max(...notes.map((n) => n.pitch)) + 1) / 12) * 12
  const keys = Math.max(MIN_KEYS, Math.min(7, octaves) * 12 + 1)
  // Octaves are added on the side nearer the notes' middle, so the notes stay in the centre
  const middle = (Math.min(...notes.map((n) => n.pitch)) + Math.max(...notes.map((n) => n.pitch))) / 2
  while (high - low + 1 < keys) {
    if (low > 21 && (high >= 108 || (high - middle) >= (middle - low))) low -= 12
    else high += 12
  }
  return [Math.max(21, low), Math.min(108, high)]
}

/**
 * The note a right key pressed at a beat lands on, with its grade: the nearest note of that key
 * (in any octave, when allowed) not hit yet, Perfect within PERFECT_WITHIN beats, else Good.
 * Null when no note of that key is near (a chord tone that is right but not drawn: Good).
 */
export function gradeHit(notes: readonly FallingNote[], hit: ReadonlySet<FallingNote>, beat: number, pitch: number,
  anyOctave: boolean): { note: FallingNote | null; grade: HitGrade } {
  let best: FallingNote | null = null
  for (const note of notes) {
    if (note.start - beat > GOOD_WITHIN * 2) break
    if (hit.has(note) || Math.abs(note.start - beat) > GOOD_WITHIN * 2) continue
    const same = anyOctave ? (note.pitch - pitch) % 12 === 0 : note.pitch === pitch
    if (same && (!best || Math.abs(note.start - beat) < Math.abs(best.start - beat))) best = note
  }
  const off = best ? Math.abs(best.start - beat) : GOOD_WITHIN
  return { note: best, grade: off <= PERFECT_WITHIN ? 'perfect' : 'good' }
}

/** Whether a key is black. */
export const isBlack = (pitch: number): boolean => [1, 3, 6, 8, 10].includes(((pitch % 12) + 12) % 12)

/**
 * Where the chord changes on a timeline, and to what: a chord held over the next bar, or played
 * again right after itself, is not a change.
 */
export function chordChanges(timeline: Timeline): { at: number; chord: Chord }[] {
  const changes: { at: number; chord: Chord }[] = []
  let last = ''
  let end = -1
  for (const slot of timeline.slots) {
    const name = `${slot.chord.root} ${slot.chord.suffix} ${slot.chord.bass}`
    if (name !== last || slot.start > end + 1e-6) changes.push({ at: slot.start, chord: slot.chord })
    last = name
    end = slot.start + slot.beats
  }
  return changes
}
