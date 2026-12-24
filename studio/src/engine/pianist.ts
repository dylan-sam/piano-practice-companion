// How a jazz pianist's hands move (from OpenStand's engine/pianist.ts, #239). The strokes of the
// whole chorus are known before the first chord is voiced, so the top notes are chosen as one line
// that rises, falls and arrives somewhere, instead of each chord taking the position nearest to the
// last one. The hands stay above the bass, a little behind the beat, their weight drifting.

import { chordTones, rootlessVoicings, type Chord } from '../music/chords'
import { rand } from './events'

export interface Stroke {
  at: number // beats from the start of the tune
  chord: Chord
  phrase: number // strokes of one phrase share a direction
}

const LOWEST = 52 // under this the bass has the room
const HIGHEST_BOTTOM = 62
const TOP: [number, number] = [60, 76]
const PATHS = 12 // hand positions kept for each stroke

const sameChord = (a: Chord, b: Chord) => a.root === b.root && a.quality === b.quality && a.suffix === b.suffix
const top = (notes: number[]) => notes[notes.length - 1]

/** Clean to the ear: no minor ninth, no semitone under the melody, nothing thick low down. */
function clear(notes: number[]): boolean {
  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) if (notes[j] - notes[i] === 13) return false
    if (i && notes[i - 1] < 53 && notes[i] - notes[i - 1] < 3) return false
  }
  return notes.length < 2 || top(notes) - notes[notes.length - 2] > 1
}

const positions = new Map<string, number[][]>()

/** Every position the hands can take on a chord: its rootless notes, turned over, opened up, or one colour short. */
export function handPositions(chord: Chord): number[][] {
  const key = `${chord.root} ${chord.quality} ${chord.suffix}`
  const known = positions.get(key)
  if (known) return known
  const pcs = [...new Set(rootlessVoicings(chord)[0].map((n) => n % 12))]
  const [, third, , seventh] = chordTones(chord)
  const guides = [third, seventh].map((n) => n % 12).filter((n) => pcs.includes(n))
  const sets = [pcs, ...(pcs.length > 3 ? pcs.filter((n) => !guides.includes(n)).map((left) => pcs.filter((n) => n !== left)) : [])]
  const out: number[][] = []
  for (const set of sets) {
    const sorted = [...set].sort((a, b) => a - b)
    sorted.forEach((_, turn) => {
      const close = [...sorted.slice(turn), ...sorted.slice(0, turn).map((n) => n + 12)]
      // Opened: the second voice from the top goes to the bottom
      const open = [close[close.length - 2] - 12, ...close.filter((_, i) => i !== close.length - 2)]
      for (const shape of [close, open]) {
        for (let base = chord.root + 36; base <= chord.root + 72; base += 12) {
          const notes = shape.map((n) => n + base)
          if (notes[0] >= LOWEST && notes[0] <= HIGHEST_BOTTOM && top(notes) >= TOP[0] && top(notes) <= TOP[1] && clear(notes)) out.push(notes)
        }
      }
    })
  }
  positions.set(key, out)
  return out
}

/** The cost of going from one position to the next. */
function motion(from: number[], to: number[], change: boolean, soon: boolean): number {
  const step = Math.abs(top(to) - top(from))
  let cost = 0.25 * step + 0.12 * Math.abs(to[0] - from[0]) + Math.max(0, step - 5) ** 2
  // Plain loops: this runs for every pair of positions at every stroke of the tune
  for (const note of to) {
    let nearest = 99
    for (const n of from) nearest = Math.min(nearest, Math.abs(n - note))
    cost += 0.22 * nearest
  }
  // A quick answer on the same chord may stay where it is; otherwise the melody wants to move
  if (soon && !change) return cost - (step === 0 ? 0.6 : 0)
  return cost + (step === 0 ? 2 : 0)
}

/** The notes of every stroke, chosen as one line (the cheapest path through the hand positions). */
export function voiceLine(strokes: Stroke[], from: number[] = []): number[][] {
  type Path = { notes: number[]; cost: number; still: number; prev?: Path }
  let paths: Path[] = from.length ? [{ notes: from, cost: 0, still: 0 }] : []
  let phrase = -1
  let start = 0
  let centre = 67
  let lift = 4
  const lines: Path[][] = []
  strokes.forEach((stroke, i) => {
    if (stroke.phrase !== phrase) {
      phrase = stroke.phrase
      start = stroke.at
      centre = rand(65.5, 69.5)
      lift = -Math.sign(lift) * rand(2.5, 4.5) // one phrase goes up, the next comes down
    }
    const before = strokes[i - 1]
    const change = !before || !sameChord(before.chord, stroke.chord)
    const soon = !!before && stroke.at - before.at < 1.6
    const aim = centre + lift * Math.sin((Math.PI * Math.min(16, stroke.at - start)) / 16) + rand(-2, 2)
    const options = handPositions(stroke.chord)
      .map((notes) => ({ notes, cost: 0.6 * Math.abs(top(notes) - aim) + 0.15 * Math.abs(notes[0] - 55) + (notes.length === 3 ? 0.9 : 0) + rand(0, 1.6) }))
      .sort((a, b) => a.cost - b.cost)
      .slice(0, PATHS)
    // A chord with no such position (a power chord, say) keeps the plain one, near the middle
    if (!options.length) {
      const plain = rootlessVoicings(stroke.chord)[0].map((n) => n + stroke.chord.root + 48)
      options.push({ notes: plain[0] < LOWEST ? plain.map((n) => n + 12) : plain, cost: 0 })
    }
    paths = options.map(({ notes, cost }) => {
      const best: Path = { notes, cost, still: 0 }
      let bestCost = Infinity
      for (const p of paths) {
        if (p.cost - 0.6 >= bestCost) continue // the move itself can save no more than that
        const still = top(p.notes) === top(notes) ? p.still + 1 : 0
        const c = p.cost + motion(p.notes, notes, change, soon) + (still > 1 ? 3 * (still - 1) : 0)
        if (c < bestCost) {
          bestCost = c
          best.cost = cost + c
          best.still = still
          best.prev = p
        }
      }
      return best
    })
    lines.push(paths)
  })
  const out: number[][] = []
  let end: Path | undefined = lines.at(-1)?.reduce((a, b) => (b.cost < a.cost ? b : a))
  for (let i = strokes.length - 1; i >= 0 && end; i--) {
    out[i] = end.notes
    end = end.prev
  }
  return out
}

/**
 * How long a stroke sounds when there is `space` until the next one: a held chord rings for at
 * least 60% of it, and a stab is let ring a little where nothing follows it (a bit longer than
 * OpenStand's, so the harmony is heard under a solo, but still detached).
 */
export function ring(written: number, space: number): number {
  if (written >= 0.6) return Math.max(0.15, Math.min(space - 0.05, Math.max(written, space * 0.6)))
  const length = space > 1.2 ? Math.min(space * rand(0.55, 0.75), rand(1, 1.8)) : rand(0.55, 0.75)
  return Math.max(0.15, Math.min(space - 0.05, Math.max(written, length)))
}

/** The touch of the hands: they sit a little behind the beat together, and the weight drifts through the phrase. */
export class Touch {
  private pocket = 0
  private shade = 0
  private weight = 0

  /** A new phrase: a new place in the pocket and a new shade of loudness. */
  newPhrase(): void {
    this.pocket = rand(6, 16)
    this.shade = rand(-4, 4)
  }

  /** Ticks late, for the whole chord. */
  late(offBeat: boolean): number {
    const loose = offBeat ? 12 : 5
    return Math.max(0, Math.round(this.pocket + rand(-loose, loose)))
  }

  /** Added to the written velocity. */
  lean(length: number, again: boolean): number {
    this.weight = 0.7 * this.weight + rand(-3.5, 3.5)
    return this.shade + this.weight - (length < 0.6 ? 3 : 0) - (again ? 3 : 0)
  }
}
