// Which hand played a key: the right hand plays the melody, the left hand the bass and the chords.
// Only the melody is written on the staff (Free Improvisation) or judged as melody (the melody
// screens); the left hand's keys go to the chords. A split point that follows the music, as in
// PianoBooster (whose split point between the hands is middle C unless set), is mixed with what
// each hand is doing:
//
//   the melody note due     a key that is the melody note due (the melody screens) is the right hand's
//   the hands' keys held    a key above every key the right hand holds is the melody's new top; below
//                           every key the left hand holds, the new bass. A hand spans a 10th at most
//                           (16 half steps) from the keys it holds, so a key out of a hand's reach
//                           goes to the other hand
//   the split point         below it the left hand, above it the right, more surely the further away
//   where each hand is      the last melody note and the last bass note: a key goes more likely to
//                           the hand nearest it
//   the chord               the chord's bass note low down is the left hand's; a note of the chord
//                           a 3rd, 7th or 10th above the bass (the left hand's lowest key held, or
//                           its last note) is the left hand's voicing more often, surely so while
//                           the left hand holds the bass. A note of the
//                           chord, or a colour note, under the melody is not: the right hand plays
//                           those too
//
// The split point starts at middle C (Free Improvisation) or just under the written melody (the
// melody screens), and moves to the middle between where the two hands are, a little at each key,
// never past the hands themselves.

import { chordTones, type Chord } from '../music/chords'

export type Hand = 'left' | 'right'

const REACH = 16 // the widest a hand spans: a 10th
const MIDDLE_C = 60
const SPLIT_RANGE: [number, number] = [43, 72] // the split point stays between G2 and C5
const FOLLOW = 0.2 // how far the split point moves towards the middle of the hands at each key
const VOICING_INTERVALS = [3, 4, 10, 11, 15, 16] // a 3rd, a 7th or a 10th above the bass: the left hand's shells

/** What the music says about a key: the chord sounding, and the melody notes due (if written). */
export interface HandContext {
  chord?: Chord | null
  melodyDue?: readonly number[] // the melody screens: the written melody notes due now
}

/** The tracker of one performance: the split point and where each hand is. */
export class HandSplit {
  split: number
  private left: number // the last bass or left-hand note
  private right: number // the last melody note
  private held = new Map<number, Hand>() // the keys down, and the hand of each

  /** A tracker starting with its split point at `split` (middle C by default). */
  constructor(split = MIDDLE_C) {
    this.split = clampSplit(split)
    this.left = this.split - 12
    this.right = this.split + 12
  }

  /** A tracker for a written melody: the split point just under its lowest notes, at middle C at most. */
  static forMelody(pitches: readonly number[]): HandSplit {
    if (!pitches.length) return new HandSplit()
    const sorted = [...pitches].sort((a, b) => a - b)
    const low = sorted[Math.floor(sorted.length * 0.1)] // a few very low notes do not drag it down
    return new HandSplit(Math.min(MIDDLE_C, low - 2))
  }

  /** The hand of a key pressed now (remembered until it is released), and the tracker follows it. */
  press(pitch: number, context: HandContext = {}): Hand {
    const hand = this.decide(pitch, context)
    this.held.set(pitch, hand)
    if (hand === 'right') this.right = pitch
    else this.left = pitch
    // The split point follows the middle of the hands, never past either of them
    const middle = (this.left + this.right) / 2
    let next = this.split + FOLLOW * (middle - this.split)
    if (this.left < this.right) next = Math.min(Math.max(next, this.left + 0.5), this.right - 0.5)
    this.split = clampSplit(next)
    return hand
  }

  /** A key released. */
  release(pitch: number): void {
    this.held.delete(pitch)
  }

  /** The hand of a key held, if it is. */
  handOf(pitch: number): Hand | undefined {
    return this.held.get(pitch)
  }

  /** Which hand a key belongs to (see the module comment), without remembering it. */
  decide(pitch: number, { chord, melodyDue }: HandContext = {}): Hand {
    if (melodyDue?.includes(pitch)) return 'right'
    const rightKeys = [...this.held].filter(([, hand]) => hand === 'right').map(([key]) => key)
    const leftKeys = [...this.held].filter(([, hand]) => hand === 'left').map(([key]) => key)
    // Out of a hand's reach: the other hand
    const leftCan = !leftKeys.length || pitch - Math.min(...leftKeys) <= REACH
    const rightCan = !rightKeys.length || Math.max(...rightKeys) - pitch <= REACH
    if (leftCan !== rightCan) return leftCan ? 'left' : 'right'
    // Above the right hand's keys: the melody's new top; below the left hand's: the new bass
    if (rightKeys.length && pitch > Math.max(...rightKeys)) return 'right'
    if (leftKeys.length && pitch < Math.min(...leftKeys)) return 'left'
    // The evidence, for the right hand when positive
    let score = clamp((pitch - this.split) / 5, -2, 2)
    score += clamp((Math.abs(pitch - this.left) - Math.abs(pitch - this.right)) / 12, -1, 1)
    if (chord) {
      const bass = leftKeys.length ? Math.min(...leftKeys) : this.left
      const aboveBass = pitch - bass
      const inChord = chordPitchClasses(chord).has(((pitch % 12) + 12) % 12)
      if (pitch % 12 === chord.bass && pitch < this.split + 5) score -= 1 // the bass, low down
      // A 3rd, 7th or 10th above the bass: surely the left hand's while it holds the bass
      else if (inChord && VOICING_INTERVALS.includes(aboveBass)) score -= leftKeys.length ? 2 : 0.75
    }
    if (melodyDue?.length && melodyDue.some((due) => pitch > due)) score += 0.5 // above the melody due: still the right hand's
    return score > 0 ? 'right' : 'left'
  }
}

/** The pitch classes of a chord: its tones and its bass. */
function chordPitchClasses(chord: Chord): Set<number> {
  return new Set([...chordTones(chord).map((tone) => (chord.root + tone) % 12), chord.bass])
}

/** A number kept between two bounds. */
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** The split point kept in its range. */
const clampSplit = (split: number) => clamp(split, SPLIT_RANGE[0], SPLIT_RANGE[1])
