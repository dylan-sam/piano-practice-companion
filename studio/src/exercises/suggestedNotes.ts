// Free Improvisation, "Lesson scales only": the notes an improvising step suggests at each
// moment. A lesson song's scale map (lessons/scaleMaps.ts) names scales for parts of the song,
// some for every chord of a part, some for one chord ("{7}7 chord tones" over "the {7}7 bars");
// the notes of the ideas that apply to the chord sounding are the suggested ones. An exercise with
// no map (a Baroque prelude's chords) suggests the scale of the key in force. With the check on,
// only these notes (and the chord's own) are counted good; with it off the general colours apply.

import type { Chord } from '../music/chords'
import type { KeyCentre } from '../music/roman'
import { sectionAt, type ScaleIdea, type ScaleMap } from '../lessons/scaleMaps'

// Scales by the names the maps use, longest names first (so "minor pentatonic" is not read as "minor")
const SCALES: [string, number[]][] = [
  ['mixolydian b9 b13', [0, 1, 4, 5, 7, 8, 10]],
  ['major pentatonic', [0, 2, 4, 7, 9]],
  ['minor pentatonic', [0, 3, 5, 7, 10]],
  ['harmonic minor', [0, 2, 3, 5, 7, 8, 11]],
  ['melodic minor', [0, 2, 3, 5, 7, 9, 11]],
  ['diminished scale', [0, 2, 3, 5, 6, 8, 9, 11]],
  ['bebop dominant', [0, 2, 4, 5, 7, 9, 10, 11]],
  ['blues scale', [0, 3, 5, 6, 7, 10]],
  ['major scale', [0, 2, 4, 5, 7, 9, 11]],
  ['mixolydian', [0, 2, 4, 5, 7, 9, 10]],
  ['dorian', [0, 2, 3, 5, 7, 9, 10]],
  ['minor', [0, 2, 3, 5, 7, 8, 10]],
]
const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const HARMONIC_MINOR = [0, 2, 3, 5, 7, 8, 11]
const TOKEN = /\{(\d+)(?:\.\d)?\}/g

/** The steps of the scale a piece of text names ("blues scale", "Dorian, or..."), if any. */
function scaleNamed(text: string): number[] | null {
  const folded = text.trim().toLowerCase()
  return SCALES.find(([name]) => folded.startsWith(name))?.[1] ?? null
}

/** Whether a chord is a dominant (the "Mixolydian of each" ideas are for those). */
const isDominant = (chord: Chord) => chord.quality === 'dom7' || chord.quality === 'sus7'

/**
 * The notes (pitch classes) an idea's scale text names, in a key: each "{n} name" is that scale on
 * the note n semitones above the key, a name after "or" or "then" with no note of its own takes the
 * note before it, "chord tones ({7} {11} ...)" are those notes, and "Mixolydian of each" (or "each
 * chord's Mixolydian") is the sounding chord's own Mixolydian. Null when it names no notes ("long notes").
 *
 *   ('{0} major pentatonic, or {0} blues scale', key F) -> F G A C D Ab B
 */
export function ideaNotes(scale: string, keyPc: number, chord: Chord): Set<number> | null {
  const notes = new Set<number>()
  const add = (root: number, steps: number[]) => steps.forEach((step) => notes.add((root + step) % 12))
  if (/of each|each chord/i.test(scale)) {
    if (!isDominant(chord)) return null
    add(chord.root, scaleNamed('mixolydian')!)
    return notes
  }
  const tones = /chord tones \(([^)]*)\)/i.exec(scale)
  if (tones) {
    for (const match of tones[1].matchAll(TOKEN)) notes.add((keyPc + Number(match[1])) % 12)
    return notes.size ? notes : null
  }
  // The text between the notes: "{0} major pentatonic, or {0} blues scale", "{2} minor pentatonic or blues scale"
  const parts = scale.split(TOKEN)
  let root: number | null = null
  for (let index = 1; index < parts.length; index += 2) {
    root = (keyPc + Number(parts[index])) % 12
    for (const piece of parts[index + 1].split(/,|\bor\b|\bthen\b|\(|=/)) {
      const steps = scaleNamed(piece)
      if (steps && root !== null) add(root, steps)
    }
  }
  return notes.size ? notes : null
}

/**
 * Whether an idea is for the chord sounding: an idea "over the whole part" (no chord named) is for
 * every chord of its part; one naming chords ("{7}7", "the {2}- bars", "{2}-7 {7}7 (ii-V)") is for
 * chords on those roots, and "{7}7 going to {2}-" only when the next chord is on that root.
 */
export function ideaApplies(over: string, keyPc: number, chord: Chord, next: Chord | null): boolean {
  const [chords, goingTo] = over.split(/\bgoing to\b/)
  const roots = [...chords.matchAll(TOKEN)].map((match) => (keyPc + Number(match[1])) % 12)
  if (!roots.length) return true
  if (!roots.includes(chord.root)) return false
  const target = goingTo ? [...goingTo.matchAll(TOKEN)].map((match) => (keyPc + Number(match[1])) % 12)[0] : undefined
  return target === undefined || next === null || next.root === target
}

/** The notes the ideas of a map suggest over a chord of a written bar (null: none apply there). */
export function mapSuggestion(map: ScaleMap, mapKey: number, bar: number, chord: Chord, next: Chord | null): Set<number> | null {
  const ideas: ScaleIdea[] = sectionAt(map, bar)?.ideas.filter((idea) => ideaApplies(idea.over, mapKey, chord, next)) ?? []
  const notes = new Set<number>()
  for (const idea of ideas) for (const pc of ideaNotes(idea.scale, mapKey, chord) ?? []) notes.add(pc)
  return notes.size ? notes : null
}

/** The scale of a key (major, or harmonic minor for a minor key: the Baroque minor). */
export function keyScaleNotes(key: KeyCentre): Set<number> {
  return new Set((key.minor ? HARMONIC_MINOR : MAJOR).map((step) => (key.tonic + step) % 12))
}
