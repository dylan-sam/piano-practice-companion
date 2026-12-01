import { pick } from './events'

export { isCompound } from '../music/chart'

// Fitting a style to the meter of each bar.
//
// Styles are written for 4/4 (the jazz waltz for 3/4). In another simple meter the beats of a
// style's bar are rearranged so the accents stay where they belong: a 3/4 bar plays beats 1, 2
// and 4 of a 4/4 bar, so a rock beat becomes boom-chick-chick and a swing ride keeps its hi-hat
// on the weak beats. Compound meters (6/8, 9/8, 12/8) move in dotted quarters with straight
// eighths, so they get their own patterns (see styles/compound.ts) instead.

// A compound meter's pulse: a dotted quarter, in quarter-note beats
export const PULSE = 1.5

// For each beat of the target bar, the beat of the source bar it plays
export function beatMap(source: number, target: number): number[] {
  const n = Math.ceil(target - 1e-9)
  if (n === source) return Array.from({ length: n }, (_, i) => i)
  const known: Record<number, Record<number, number[]>> = {
    4: { 1: [0], 2: [0, 1], 3: [0, 1, 3], 5: [0, 1, 3, 2, 3], 6: [0, 1, 3, 2, 1, 3] },
    3: { 1: [0], 2: [0, 1], 4: [0, 1, 2, 1], 6: [0, 1, 2, 0, 1, 2] },
  }
  return known[source]?.[n] ?? Array.from({ length: n }, (_, i) => i % source)
}

export interface Timed {
  at: number
  dur: number
}

// A pattern written for `source` beats, played over `target` beats
export function remap<T extends Timed>(pattern: T[], source: number, target: number): T[] {
  if (Math.abs(source - target) < 1e-9) return pattern
  const out: T[] = []
  beatMap(source, target).forEach((from, beat) => {
    for (const item of pattern) {
      if (item.at < from || item.at >= from + 1) continue
      const at = beat + (item.at - from)
      if (at < target - 1e-9) out.push({ ...item, at, dur: Math.min(item.dur, target - at) })
    }
  })
  return out
}

/**
 * A 4/4 pattern played in a compound bar of `target` beats (6/8: 3, 9/8: 4.5, 12/8: 6): each half
 * of the 4/4 bar goes on one dotted-quarter pulse, its offsets shrunk to the pulse and set on its
 * eighths (when two hits of different times land on the same eighth, the first one stays).
 *
 *   4/4 stride: bass 1, chord 2, bass 3, chord 4  ->  6/8: bass 1, chord on the 3rd eighth, bass 4, chord 6
 */
export function remapToPulses<T extends Timed>(pattern: T[], target: number): T[] {
  const out: T[] = []
  const takenBy = new Map<number, number>() // eighth (in beats) -> the 4/4 time that took it
  const pulses = Math.round(target / PULSE)
  for (let pulse = 0; pulse < pulses; pulse++) {
    const half = (pulse % 2) * 2
    for (const item of pattern) {
      if (item.at < half - 1e-9 || item.at >= half + 2 - 1e-9) continue
      const at = pulse * PULSE + Math.round(((item.at - half) * PULSE / 2) / 0.5) * 0.5
      const taker = takenBy.get(at)
      if (at >= target - 1e-9 || (taker !== undefined && Math.abs(taker - item.at) > 1e-9)) continue
      takenBy.set(at, item.at)
      out.push({ ...item, at, dur: Math.min(item.dur * PULSE / 2, target - at) })
    }
  }
  return out
}

/**
 * The groups of beats a long chord (more than 4 whole beats) is played in: 5 as 3+2, 6 as 3+3,
 * 7 as 4+3, longer ones in bars of 4 and the rest. Null for 4 beats or fewer, or a fraction.
 */
export function longGroups(length: number): number[] | null {
  if (length <= 4 || !Number.isInteger(length)) return null
  const known: Record<number, number[]> = { 5: [3, 2], 6: [3, 3], 7: [4, 3] }
  if (known[length]) return known[length]
  const out: number[] = []
  let left = length
  while (left > 7) { out.push(4); left -= 4 }
  return [...out, ...(known[left] ?? [left])]
}

// The pattern for a chord lasting `length` beats, from patterns listed by chord length
export function patternFor<T extends Timed>(patterns: Partial<Record<string, T[][]>>, length: number, compound: boolean, fallback: T): T[] {
  const exact = patterns[String(length)]
  if (exact?.length) return pick(exact)

  if (compound) {
    // Whole 6/8 bars, then single pulses
    const out: T[] = []
    for (let offset = 0; offset < length - 1e-9;) {
      const room = length - offset
      const unit = room >= 2 * PULSE - 1e-9 && patterns['3']?.length ? 2 * PULSE : PULSE
      const pattern = patterns[String(unit)]?.length ? pick(patterns[String(unit)]!) : [fallback]
      for (const item of pattern) {
        if (item.at < Math.min(unit, room) - 1e-9) out.push({ ...item, at: offset + item.at, dur: Math.min(item.dur, room - item.at) })
      }
      offset += unit
    }
    return out
  }

  // A chord longer than a bar of 4 (a bar of 5/4, 6/4 or 7/4) is played in groups, as the
  // drums divide those bars (3+2, 3+3, 4+3), each group with its own pattern: a 6/4 ballad bass
  // plays its root again on beat 4
  const groups = longGroups(length)
  if (groups) {
    const out: T[] = []
    let offset = 0
    for (const group of groups) {
      for (const item of patternFor(patterns, group, false, fallback)) out.push({ ...item, at: offset + item.at })
      offset += group
    }
    return out
  }

  // The longest pattern available, rearranged to the chord's length
  const source = [4, 3, 2, 1].find((l) => patterns[String(l)]?.length)
  if (!source) return [{ ...fallback, dur: Math.min(fallback.dur, length) }]
  return remap(pick(patterns[String(source)]!), source, length)
}
