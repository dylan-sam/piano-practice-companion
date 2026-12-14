// Technique: the pianist's standard rudiments, written out by the exercise builder in any key, for
// one hand at a time. Adapted from Etude's technique.ts (src/practice/technique.ts,
// https://github.com/knervous/Etude, MIT No Attribution), which writes them as two-staff scores:
//
//   five       the five-finger pattern 1-2-3-4-5-4-3-2, twice
//   scale      major, natural, harmonic or melodic minor (rising with its 6th and 7th raised,
//              falling natural), one or two octaves, up and back down
//   chromatic  the chromatic scale from the key's note, one or two octaves, up and down
//   arpeggio   the root-position triad of the key, one or two octaves, up and down
//   broken     the triad broken through its inversions (1 3 5 3, 3 5 8 5...), up and down
//   hanon      Hanon's first exercise (The Virtuoso Pianist, 1873), in the major key
//   trills     trills between neighbouring fingers, 1-2, 2-3, 3-4 and 4-5, a bar each
//
// No fingers are written: the hand finds its own. Etude's cadence (I-IV-I-V-I) is left out.

import type { TimedNote } from './lickCharts'

export type TechniqueKind = 'five' | 'scale' | 'chromatic' | 'arpeggio' | 'broken' | 'hanon' | 'trills'
export type TechniqueVariant = 'major' | 'natural' | 'harmonic' | 'melodic'
export type Hand = 'right' | 'left'

/** The rudiments: their name in a menu and how hard each is (1 to 3). */
export const TECHNIQUES: Record<TechniqueKind, { label: string; level: number }> = {
  five: { label: 'Five-finger pattern', level: 1 },
  scale: { label: 'Scale', level: 1 },
  arpeggio: { label: 'Arpeggio', level: 2 },
  broken: { label: 'Broken chords through the inversions', level: 2 },
  chromatic: { label: 'Chromatic scale', level: 2 },
  hanon: { label: 'Hanon No. 1', level: 2 },
  trills: { label: 'Trills between neighbouring fingers', level: 2 },
}

/** The scale of the key: major, or one of the three minors (the patterns of chords take the natural minor). */
export const VARIANTS: Record<TechniqueVariant, string> = {
  major: 'Major', natural: 'Natural minor', harmonic: 'Harmonic minor', melodic: 'Melodic minor',
}

export const HANDS: Record<Hand, string> = { right: 'Right hand', left: 'Left hand' }

const STEPS: Record<TechniqueVariant, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  natural: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  melodic: [0, 2, 3, 5, 7, 9, 11],
}

/** Whether a kind uses the key's minor or major (the chromatic scale and Hanon have no minor). */
export const hasVariant = (kind: TechniqueKind) => kind !== 'chromatic' && kind !== 'hanon'

/** The scale a kind plays in: a pattern of chords or fingers in minor takes the natural minor. */
function scaleOf(kind: TechniqueKind, variant: TechniqueVariant): TechniqueVariant {
  if (!hasVariant(kind)) return 'major'
  return kind === 'scale' || variant === 'major' ? variant : 'natural'
}

/** Degree d of a scale (0 the tonic; past 6 or below 0 in the next octaves) above a tonic pitch. */
function degree(tonic: number, steps: number[], d: number): number {
  const octave = Math.floor(d / 7)
  return tonic + steps[d - 7 * octave] + 12 * octave
}

// ---------- The notes ----------

/**
 * The tonic each hand starts from: the right hand's near middle C (from A flat up an octave lower,
 * so it stays central), the left hand's an octave lower, or between C2 and B2 for two octaves going up.
 */
export function startPitch(tonicPc: number, hand: Hand, octaves: number, kind: TechniqueKind): number {
  const right = 60 + tonicPc - (tonicPc >= 8 ? 12 : 0)
  // Hanon over two octaves climbs two and a half: the right hand starts from C3 to B3
  if (hand === 'right') return kind === 'hanon' && octaves === 2 ? 48 + tonicPc : right
  const climbs = kind === 'scale' || kind === 'arpeggio' || kind === 'chromatic' || kind === 'hanon'
  return climbs && octaves === 2 ? 36 + tonicPc : right - 12 // two octaves up from C2 to B2
}

/** The pitches of a rudiment for one hand, and the tonic held at the end. */
export function techniqueNotes(kind: TechniqueKind, variant: TechniqueVariant, tonicPc: number, hand: Hand, octaves: 1 | 2):
  { notes: number[]; end: number } {
  const steps = STEPS[scaleOf(kind, variant)]
  const tonic = startPitch(tonicPc, hand, octaves, kind)
  const at = (d: number) => degree(tonic, steps, d)
  switch (kind) {
    case 'five': {
      const pattern = [0, 1, 2, 3, 4, 3, 2, 1]
      return { notes: [...pattern, ...pattern].map(at), end: tonic }
    }
    case 'trills': {
      // In five-finger position on the tonic: the 1st and 2nd steps, the 2nd and 3rd, the 3rd and
      // 4th, the 4th and 5th (fingers 1-2, 2-3, 3-4, 4-5 in the right hand), a bar of sixteen each
      const notes: number[] = []
      for (let pair = 0; pair < 4; pair++) for (let k = 0; k < 16; k++) notes.push(at(pair + (k % 2)))
      return { notes, end: tonic }
    }
    case 'hanon': {
      // Up from each step of the scale (1 3 4 5 6 5 4 3), then down from the top (6 4 3 2 1 2 3 4)
      const up = [0, 2, 3, 4, 5, 4, 3, 2]
      const down = [0, -2, -3, -4, -5, -4, -3, -2]
      const notes: number[] = []
      const span = 7 * octaves
      for (let s = 0; s < span; s++) notes.push(...up.map((d) => at(s + d)))
      for (let s = span + 4; s > 4; s--) notes.push(...down.map((d) => at(s + d)))
      return { notes, end: tonic }
    }
    case 'chromatic': {
      const top = tonic + 12 * octaves
      return { notes: [...Array.from({ length: top - tonic }, (_, i) => tonic + i), ...Array.from({ length: top - tonic }, (_, i) => top - i)], end: tonic }
    }
    case 'scale': {
      // Up to the top note once and back down to the step above the tonic; melodic minor falls natural
      const top = 7 * octaves
      const fall = variant === 'melodic' ? STEPS.natural : steps
      const notes: number[] = []
      for (let d = 0; d <= top; d++) notes.push(at(d))
      for (let d = top - 1; d >= 1; d--) notes.push(degree(tonic, fall, d))
      return { notes, end: tonic }
    }
    case 'arpeggio': {
      const ladder: number[] = []
      for (let o = 0; o < octaves; o++) ladder.push(7 * o, 7 * o + 2, 7 * o + 4)
      ladder.push(7 * octaves)
      const up = ladder.map(at)
      return { notes: [...up, ...up.slice(1, -1).reverse()], end: tonic }
    }
    case 'broken': {
      // The triad in root position, first and second inversion, and root position an octave up
      const shapes = [[0, 2, 4, 2], [2, 4, 7, 4], [4, 7, 9, 7], [7, 9, 11, 9]]
      const degrees = [...shapes.flat(), ...[...shapes].reverse().flatMap((shape) => [...shape].reverse())]
      degrees.pop() // the last tonic is the one held
      return { notes: degrees.map(at), end: tonic }
    }
  }
}

/** Note lengths of each rhythm, in quarter notes (the dotted and snapped ones by pairs). */
export const TECHNIQUE_LENGTHS: Record<string, number[]> = {
  quarter: [1], eighth: [0.5], triplet: [1 / 3], sixteenth: [0.25], dotted: [0.75, 0.25], snap: [0.25, 0.75],
}

/**
 * One key of a technique exercise, timed in the rhythm asked: its notes, the tonic held to the end
 * of the next bar line, and its length in beats.
 */
export function techniqueLine(kind: TechniqueKind, variant: TechniqueVariant, tonicPc: number, hand: Hand, octaves: 1 | 2, rhythm: string):
  { notes: TimedNote[]; beats: number } {
  const { notes, end } = techniqueNotes(kind, variant, tonicPc, hand, octaves)
  const lengths = TECHNIQUE_LENGTHS[rhythm] ?? [0.5]
  const timed: TimedNote[] = []
  let time = 0
  notes.forEach((note, i) => {
    const beats = lengths[i % lengths.length]
    timed.push({ start: time, beats, pitch: note })
    time += beats
  })
  const stop = Math.ceil(Math.round((time + 1) * 1e6) / 1e6 / 4 - 1e-9) * 4
  const at = Math.round(time * 1e6) / 1e6
  timed.push({ start: at, beats: stop - at, pitch: end })
  return { notes: timed, beats: stop }
}

/** The chord the band holds under one key: the tonic triad, none under the chromatic scale and Hanon. */
export function techniqueChord(kind: TechniqueKind, variant: TechniqueVariant, rootName: string): string | null {
  if (!hasVariant(kind)) return null
  return variant === 'major' ? rootName : `${rootName}-`
}

/** How hard a technique exercise is (1 to 3): the rudiment, then two octaves or fast notes. */
export function techniqueLevel(kind: TechniqueKind, octaves: number, rhythm: string): number {
  return Math.min(3, TECHNIQUES[kind].level + (octaves === 2 && kind !== 'five' && kind !== 'trills' && kind !== 'broken' ? 1 : 0) + (rhythm === 'sixteenth' ? 1 : 0))
}
