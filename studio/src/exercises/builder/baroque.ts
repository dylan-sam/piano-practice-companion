// Baroque preludes (the Lessons tab's Unit 11, docs/LESSONS.md): the sections a prelude is built
// from, their chords one a bar, the three upper voices the right hand plays over the bass, and the
// figurations that break those voices into a constant pattern, as in J. S. Bach's figuration
// preludes (Mortensen, The Pianist's Guide to Historic Improvisation, ch. 2; Gross, "The
// Improvisation of Figuration Preludes", 2013). Every section is written here in C major or C
// minor; an exercise moves it to its key.
//
//   opener   I, ii7 over the tonic, V7 with its 3rd in the bass, I    C  D-7/C  G7/B  C
//   pedal    the same over a held tonic                               C  D-7/C  G7/C  C
//   march    the diatonic cycle of fifths, 7th chords                  C^7 F^7 Bh7 E-7 A-7 D-7 G7 C
//   cadence  the ii-V-I stretched: I with its 5th in the bass, V7sus4   D-7  C/G  G7sus  G7  C
//   ending   over a tonic pedal: I, I7, IV, V7, I                      C  C7  F/C  G7/C  C
//   close    the cadence, then the ending
//   prelude  opener, four links of the march, cadence and ending (17 bars)
//   falling  the falling bass (Pachelbel, the Romanesca): I V6 vi iii6 IV I6 ii7 V7 I
//   rising   the rising sequence (the Monte): I, V7 of IV, IV, V7 of V, V, V7, I
//   iiVI     the plain ii-V-I, root position, for two voices          C  D-7  G7  C
//   pivot    to the dominant key and back: the tonic heard as IV of the new key, then the march home
//   toKey    the opener, a path to a neighbouring key, the opener in that key (Camus)
//   route    the opener, then a path to each neighbouring key and its opener, and the close at home
//
// A path to a key (toKey, route) is a ii-V-I of the new key, or the march: from the tonic the
// chords fall in fifths on the notes of the new key until they reach its V7 (Camus: think from
// the key you are going to, and bring in its new note as soon as you can).
//
// The right hand's three voices move as little as they can from chord to chord (the notes the
// chords share are held), so the hand keeps one shape: the voice leading the figuration grows from.
// The two-voice textures (swap, passing, four) give the right hand two voices instead: a 3rd on
// each chord turned into a 6th, then passing notes, then four notes aiming at the next chord.

import { chordTones, keyPrefersFlats, NOTE_LETTERS, noteName, parseChord, pitchClassOf, spellOnLetter, type Chord } from '../../music/chords'
import { prettyChordText } from '../../music/chordText'
import { requiredPitchClasses } from '../sightReading'
import { nearest } from './exerciseMusic'
import type { ChordSpan, TimedNote } from './lickCharts'

export type Section = 'opener' | 'pedal' | 'march' | 'cadence' | 'ending' | 'close' | 'prelude' | 'falling' | 'rising' | 'iiVI' | 'pivot' | 'toKey' | 'route'
export type Mode = 'major' | 'minor'
export type Texture = 'block' | 'broken' | 'bach' | 'neighbour' | 'swap' | 'passing' | 'four'
export type Target = 'dominant' | 'subdominant' | 'relative' | 'relativeDominant' | 'relativeSubdominant'
export type Path = 'cadence' | 'march'

// The links of the march between the opener and the cadence in a whole prelude
const PRELUDE_MARCH = { major: 'F^7 Bh7 E-7 A-7', minor: 'F-7 Bb7 Eb^7 Ab^7' }
const CADENCE = { major: 'D-7 C/G G7sus G7 C', minor: 'Dh7 C-/G G7sus G7 C-' }
const ENDING = { major: 'C C7 F/C G7/C C', minor: 'C- C7 F-/C G7/C C' }
const OPENER = { major: 'C D-7/C G7/B C', minor: 'C- Dh7/C G7/B C-' }

/** Joins sections, the last chord of one being the first of the next ("A B C" + "C D" -> "A B C D"). */
const join = (...parts: string[]): string => parts.reduce((all, part) => {
  const words = part.split(' ')
  return all.split(' ').at(-1) === words[0] ? `${all} ${words.slice(1).join(' ')}` : `${all} ${part}`
})

/** Each section: its name (as titles say it), its chords one a bar in C major and C minor (made from a path for toKey and route), and how hard it is (1 to 3). */
export const SECTIONS: Record<Section, { label: string; major: string; minor: string; level: number }> = {
  opener: { label: 'opener', ...OPENER, level: 1 },
  pedal: { label: 'opener over a pedal', major: 'C D-7/C G7/C C', minor: 'C- Dh7/C G7/C C-', level: 1 },
  march: { label: 'march in fifths', major: 'C^7 F^7 Bh7 E-7 A-7 D-7 G7 C', minor: 'C-7 F-7 Bb7 Eb^7 Ab^7 Dh7 G7 C-', level: 2 },
  cadence: { label: 'stretched cadence', ...CADENCE, level: 2 },
  ending: { label: 'ending over a pedal', ...ENDING, level: 2 },
  close: { label: 'cadence and ending', major: join(CADENCE.major, ENDING.major), minor: join(CADENCE.minor, ENDING.minor), level: 2 },
  prelude: {
    label: 'whole prelude',
    major: join(OPENER.major, PRELUDE_MARCH.major, CADENCE.major, ENDING.major),
    minor: join(OPENER.minor, PRELUDE_MARCH.minor, CADENCE.minor, ENDING.minor), level: 3,
  },
  falling: { label: 'falling bass', major: 'C G/B A- E-/G F C/E D-7 G7 C', minor: 'C- G/B Ab Eb/G F- C-/Eb Dh7 G7 C-', level: 2 },
  rising: { label: 'rising sequence', major: 'C C7/E F D7/F# G G7 C', minor: 'C- C7/E F- D7/F# G G7 C-', level: 2 },
  iiVI: { label: 'ii-V-I', major: 'C D-7 G7 C', minor: 'C- Dh7 G7 C-', level: 1 },
  pivot: {
    label: 'trip to the dominant key and back', major: 'C D-7 G7 C A-7 D7 G C^7 F^7 Bh7 E-7 A-7 D-7 G7 C',
    minor: 'C- Dh7 G7 C- Ah7 D7 G- C-7 F-7 Bb7 Eb^7 Ab^7 Dh7 G7 C-', level: 3,
  },
  toKey: { label: 'path to a neighbouring key', major: '', minor: '', level: 2 },
  route: { label: 'journey round the neighbouring keys', major: '', minor: '', level: 3 },
}

/** The neighbouring keys: the keys whose scales differ from the tonic's by one note at most. */
export const TARGETS: Record<Target, string> = {
  dominant: 'the dominant key (V)', subdominant: 'the subdominant key (IV)', relative: 'the relative key',
  relativeDominant: 'the relative of the dominant', relativeSubdominant: 'the relative of the subdominant',
}
export const PATHS: Record<Path, string> = { cadence: 'by a ii-V-I', march: 'by the march in fifths' }

/**
 * Each neighbouring key from C major and from C minor: its tonic, written as in C, and its mode.
 *
 *   C major: G, F, A minor, E minor, D minor    C minor: G minor, F minor, E♭, B♭, A♭
 */
const NEIGHBOURS: Record<Mode, Record<Target, [tonic: string, mode: Mode]>> = {
  major: { dominant: ['G', 'major'], subdominant: ['F', 'major'], relative: ['A', 'minor'], relativeDominant: ['E', 'minor'], relativeSubdominant: ['D', 'minor'] },
  minor: { dominant: ['G', 'minor'], subdominant: ['F', 'minor'], relative: ['Eb', 'major'], relativeDominant: ['Bb', 'major'], relativeSubdominant: ['Ab', 'major'] },
}
// The keys a journey visits, in order, before coming home (Camus: A minor, C, E minor, D minor, F)
const ROUTES: Record<Mode, Target[]> = {
  major: ['dominant', 'relative', 'subdominant', 'relativeSubdominant'],
  minor: ['relative', 'dominant', 'subdominant', 'relativeSubdominant'],
}

// Each degree of a key: its scale step and the 7th chord on it (minor: the natural minor, its V7 major)
const DEGREES: Record<Mode, { steps: number[]; suffixes: string[] }> = {
  major: { steps: [0, 2, 4, 5, 7, 9, 11], suffixes: ['^7', '-7', '-7', '^7', '7', '-7', 'h7'] },
  minor: { steps: [0, 2, 3, 5, 7, 8, 10], suffixes: ['-7', 'h7', '^7', '-7', '7', '^7', '7'] },
}

/** The 7th chord on a degree (0 the tonic) of a key whose tonic is written `tonic`, spelled on the key's letters. */
function degreeChord(tonic: string, mode: Mode, degree: number): string {
  const pc = (pitchClassOf(tonic) + DEGREES[mode].steps[degree]) % 12
  return spellOnLetter(pc, NOTE_LETTERS[(NOTE_LETTERS.indexOf(tonic[0]) + degree) % 7]) + DEGREES[mode].suffixes[degree]
}

/**
 * The neighbouring key a journey goes to from a key (its tonic's pitch class and mode): its
 * tonic's name, spelled in the key, and its mode.
 *
 *   the relative of A minor -> C major    the dominant of E♭ major -> B♭ major
 */
export function neighbourKey(key: number, mode: Mode, target: Target): { name: string; mode: Mode } {
  const [tonic, nextMode] = NEIGHBOURS[mode][target]
  return { name: transposeInKey(tonic, key, mode), mode: nextMode }
}

/** The tonic chord of a key: a triad (C, C-). */
const tonicChord = (tonic: string, mode: Mode): string => `${tonic}${mode === 'minor' ? '-' : ''}`

/**
 * The chords leading from a key's tonic chord to another key's tonic chord (that tonic included,
 * the one it starts from left out). A ii-V-I of the new key; or the march: from the tonic the
 * roots fall in fifths on the notes of the new key, its own 7th chord on each, until its V7 comes
 * (from the new key's 5th degree, the march goes once round). The first tonic must be a note of
 * the new key's scale; a neighbouring key's always is.
 *
 *   A minor to F by the march: D-7 G-7 C7 F    A minor to G by the march: D7 G
 *   A minor to E minor by the march: D7 G^7 C^7 F#h7 B7 E-    C to F by a ii-V-I: G-7 C7 F
 */
export function pathChords(from: string, to: string, toMode: Mode, path: Path): string[] {
  const start = DEGREES[toMode].steps.indexOf((pitchClassOf(from) - pitchClassOf(to) + 12) % 12)
  const chords: string[] = []
  if (path === 'march' && start >= 0) {
    // Down a fifth in the scale is up three of its steps
    let degree = start
    do {
      degree = (degree + 3) % 7
      chords.push(degreeChord(to, toMode, degree))
    } while (degree !== 4)
  } else {
    if (start !== 1) chords.push(degreeChord(to, toMode, 1)) // the ii, unless the first tonic is the ii already
    chords.push(degreeChord(to, toMode, 4))
  }
  return [...chords, tonicChord(to, toMode)]
}

/** A key's opener written as in C: the opener of C major or C minor moved to the key. */
const openerIn = (tonic: string, mode: Mode): string => OPENER[mode].split(' ').map((symbol) => transposeInKey(symbol, pitchClassOf(tonic), mode)).join(' ')

/**
 * The chords of a journey written as in C: the opener at home, then for each key a path to it and
 * its opener (toKey: one key; route: the keys of ROUTES), and a route's close at home.
 */
function journeyChords(section: 'toKey' | 'route', mode: Mode, target: Target, path: Path): string {
  const keys = section === 'toKey' ? [target] : ROUTES[mode]
  let at = 'C' // the tonic the next path starts from, written as in C
  const parts = [OPENER[mode]]
  for (const next of keys) {
    const [tonic, nextMode] = NEIGHBOURS[mode][next]
    parts.push(pathChords(at, tonic, nextMode, path).join(' '), openerIn(tonic, nextMode))
    at = tonic
  }
  if (section === 'route') parts.push(join(CADENCE[mode], ENDING[mode]))
  return join(...parts)
}

export const MODES: Record<Mode, string> = { major: 'Major', minor: 'Minor' }

/** The textures: how the right hand plays its three voices in a bar (the last bar rolls its chord and holds it), or two voices (isTwoVoice), and how hard each is. */
export const TEXTURES: Record<Texture, { label: string; level: number }> = {
  block: { label: 'block chords', level: 1 },
  broken: { label: 'broken chords up and back', level: 1 },
  bach: { label: "Bach's figure", level: 2 },
  neighbour: { label: 'broken chords with a neighbour note', level: 2 },
  swap: { label: 'two voices, a 3rd turned into a 6th', level: 2 },
  passing: { label: 'two voices with passing notes', level: 2 },
  four: { label: 'two voices, four notes to the next chord', level: 3 },
}

const BAR = 4 // every chord lasts a bar of 4/4
const RIGHT_LOW = 53 // the lowest note the right hand's voices go to (F3)...
const RIGHT_HIGH = 84 // ...and the highest (C6)
const BASS_LOW = 36 // the bass between C2...
const BASS_HIGH = 55 // ...and G3
const FIRST_TOP = 74 // the first chord's top voice is its 3rd, nearest D5

/** Where a journey goes (toKey, route), and by which path: the other sections ignore it. */
export interface Journey { target?: Target; path?: Path }

/** A section's chords in C major or C minor, one a bar (a journey's made from its target and path). */
export function sectionChords(section: Section, mode: Mode, journey: Journey = {}): string[] {
  const { target = 'dominant', path = 'cadence' } = journey
  const text = section === 'toKey' || section === 'route' ? journeyChords(section, mode, target, path) : SECTIONS[section][mode]
  return text.split(' ')
}

/** The name of a key's tonic: as its key signature spells it (a minor key as its relative major does). */
export const tonicName = (key: number, mode: Mode): string => noteName(key, keyPrefersFlats(mode === 'major' ? key : key + 3))

/**
 * A chord symbol written in C (major or minor) moved to a key, its notes spelled on the letters of
 * the new key (the leading note of A minor is G♯, not A♭).
 *
 *   E7/G# from G7/B in A minor, Bb7 from C7 in F major
 */
export function transposeInKey(symbol: string, key: number, mode: Mode): string {
  const shift = NOTE_LETTERS.indexOf(tonicName(key, mode)[0])
  const move = (name: string) => spellOnLetter((pitchClassOf(name) + key) % 12, NOTE_LETTERS[(NOTE_LETTERS.indexOf(name[0]) + shift) % 7])
  return symbol.replace(/^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/, (_, root: string, suffix: string, bass?: string) =>
    `${move(root)}${suffix}${bass ? `/${move(bass)}` : ''}`)
}

/** A section's chords moved to a key (the tonic's pitch class), each a bar long. */
export function sectionSpans(section: Section, mode: Mode, key: number, journey: Journey = {}): ChordSpan[] {
  return sectionChords(section, mode, journey).map((symbol) => [transposeInKey(symbol, key, mode), BAR])
}

// The chord qualities that are triads: chordTones gives them a fourth note for the bass lines (a 6th, a 7th), left out here
const TRIAD_QUALITIES = new Set(['maj', 'min', 'dim', 'aug', 'sus', 'sus2'])

/** A chord's notes as pitch classes, from the root: a triad's three, a seventh chord's four (C- -> C E♭ G, not its 7th). */
export function chordPcs(chord: Chord): number[] {
  const tones = chordTones(chord)
  return (TRIAD_QUALITIES.has(chord.quality) ? tones.slice(0, 3) : tones).map((interval) => (chord.root + interval) % 12)
}

/**
 * The ways the right hand can play a chord over its bass, three pitch classes each: what the
 * chord needs besides its bass (requiredPitchClasses: root, 3rd and 7th, the 5th of a triad, the
 * bass of a slash chord), filled up to three with the 5th, the root or the 3rd (the 5th first), or
 * cut down to three by leaving out the 5th, then the root. A seventh chord in root position can
 * take its 5th or double its root: a chain of sevenths alternates them and stays in place.
 *
 *   D-7/C -> [D F A]    G7/C -> [G B F]    C^7 -> [E B G], [E B C]    C -> [E G C]
 */
export function upperOptions(chord: Chord): number[][] {
  const tones = chordPcs(chord)
  const [root, third, fifth] = tones
  const wanted = [...requiredPitchClasses(chord)].filter((pc) => pc !== chord.bass)
  for (const drop of [fifth, root]) if (wanted.length > 3 && wanted.includes(drop)) wanted.splice(wanted.indexOf(drop), 1)
  if (wanted.length >= 3) return [wanted.slice(0, 3)]
  const fills = [fifth, root, third].filter((pc) => !wanted.includes(pc))
  if (wanted.length === 2) return fills.slice(0, tones.length > 3 ? 2 : 1).map((pc) => [...wanted, pc])
  return [[...wanted, ...fills].slice(0, 3)]
}

/** The pitch classes the right hand plays over a chord's bass when nothing comes before it: the first way (upperOptions). */
export const upperPitchClasses = (chord: Chord): number[] => upperOptions(chord)[0]

/** The orders of three items. */
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]

/** A chord's three voices in close position, its top note the pitch class `top` nearest `near`. */
function closeVoicing(pcs: number[], top: number, near: number): number[] {
  const high = nearest(top, near)
  const others = pcs.filter((pc) => pc !== top)
  return [...others.map((pc) => nearest(pc, high, -1)).sort((a, b) => a - b), high]
}

/**
 * The right hand's three voices through some chords, low to high: the first chord in close
 * position with its 3rd on top (near D5), each next chord in the way (upperOptions) and order
 * that moves the voices least, every voice going to the nearest note of the chord, the voices
 * kept in order and in range, the top voice kept near where it began (the top voice moving least
 * on a tie).
 *
 *   C D-7/C G7/B C -> [G4 C5 E5] [A4 D5 F5] [G4 D5 F5] [G4 C5 E5]
 */
export function upperVoices(chords: Chord[]): number[][] {
  const voices: number[][] = []
  for (const chord of chords) {
    const pcs = upperPitchClasses(chord)
    const before = voices.at(-1)
    if (!before) {
      const third = chordPcs(chord)[1]
      voices.push(closeVoicing(pcs, pcs.includes(third) ? third : pcs[2], FIRST_TOP))
      continue
    }
    const home = voices[0][2]
    const options = upperOptions(chord).flatMap((set) => ORDERS.map((order) => order.map((index, voice) => nearest(set[index], before[voice]))))
      .filter((pitches) => pitches[0] < pitches[1] && pitches[1] < pitches[2] && pitches[0] >= RIGHT_LOW && pitches[2] <= RIGHT_HIGH)
    // The movement of the voices, and a little for the top voice straying from where it began
    const cost = (pitches: number[]) => pitches.reduce((sum, pitch, voice) => sum + Math.abs(pitch - before[voice]), 0) + Math.abs(pitches[2] - home) / 4
    options.sort((a, b) => cost(a) - cost(b) || Math.abs(a[2] - before[2]) - Math.abs(b[2] - before[2]))
    voices.push(options[0] ?? closeVoicing(pcs, pcs[2], before[2]))
  }
  return voices
}

/**
 * The bass notes of some chords: each chord's bass (its root, or the note after the slash) as near
 * the one before as the range allows, the first in the octave below middle C.
 *
 *   C^7 F^7 Bh7 E-7 -> C3 F3 B2 E3
 */
export function bassLine(chords: Chord[]): number[] {
  const notes: number[] = []
  for (const chord of chords) {
    let pitch = nearest(chord.bass, notes.at(-1) ?? 48)
    if (pitch > BASS_HIGH) pitch -= 12
    if (pitch < BASS_LOW) pitch += 12
    notes.push(pitch)
  }
  return notes
}

// The scales the neighbour and passing notes are taken from: major, and the three minors (harmonic,
// its 7th raised, for a neighbour note; natural for a line going down; melodic, 6th and 7th raised,
// for a line going up)
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]
const MINOR_STEPS = { harmonic: [0, 2, 3, 5, 7, 8, 11], natural: [0, 2, 3, 5, 7, 8, 10], melodic: [0, 2, 3, 5, 7, 9, 11] }
type Minor = keyof typeof MINOR_STEPS


/** A note of the figuration: when it starts in the bar (beats), how long it lasts, which voice (0 low, 2 top; 3 the neighbour above the top). */
type Cell = [start: number, beats: number, voice: number][]

/** The figuration of one bar, for each texture of three voices. */
const CELLS: Record<'block' | 'broken' | 'bach' | 'neighbour', Cell> = {
  block: [[0, 4, 2]],
  broken: [0, 1, 2, 1, 0, 1, 2, 1].map((voice, i) => [i / 2, 0.5, voice]),
  bach: [0.5, 2.5].flatMap((from) => [0, 1, 2, 0, 1, 2].map((voice, i): [number, number, number] => [from + i / 4, 0.25, voice])),
  neighbour: [0, 1, 2, 3, 2, 1, 0, 1].map((voice, i) => [i / 2, 0.5, voice]),
}
// The last bar: the chord rolled up from its lowest voice and held (the top voice alone in block chords)
const LAST: Cell = [[0, 0.5, 0], [0.5, 0.5, 1], [1, 3, 2]]

/** Whether a texture gives the right hand two voices (a 3rd turned into a 6th on each chord) rather than three. */
export const isTwoVoice = (texture: Texture): texture is 'swap' | 'passing' | 'four' => texture === 'swap' || texture === 'passing' || texture === 'four'

/** A note with its name (letter and accidental) when the music it comes from tells it: a chord's note is named after the chord. */
export type NamedNote = TimedNote & { name?: string }

// Which letter above a chord's root names each of its intervals (the 3rd two letters up, the 7th six...)
const INTERVAL_LETTERS = [0, 1, 1, 2, 2, 3, 4, 4, 4, 5, 6, 6]

/** The root's and the bass's names of a chord symbol as written (E7/G# -> E, G#). */
function symbolNames(symbol: string): { root: string; bass?: string } {
  const [, root, bass] = /^([A-G][b#]?)[^/]*(?:\/([A-G][b#]?))?$/.exec(symbol) ?? []
  return { root: root ?? 'C', bass }
}

/** The name of a pitch as a note of a chord, spelled on the chord's letters (G# in E7, A♭ in F−), or null for a note not in the chord. */
export function chordToneName(pitch: number, symbol: string): string | null {
  const chord = parseChord(symbol)
  if (!chord) return null
  const { root, bass } = symbolNames(symbol)
  const pc = pitch % 12
  if (bass && pc === chord.bass) return bass
  const interval = (pc - chord.root + 12) % 12
  if (!chordPcs(chord).includes(pc)) return null
  return spellOnLetter(pc, NOTE_LETTERS[(NOTE_LETTERS.indexOf(root[0]) + INTERVAL_LETTERS[interval]) % 7])
}

/**
 * The name of a note a step away from a named note: on the next letter up or down (F♯ above E, D
 * below E♭), or on the same letter for a half step that would need a double sharp or flat (G
 * before G♯, not F𝄪).
 */
function stepName(pitch: number, from: string, direction: 1 | -1): string {
  const name = spellOnLetter(pitch % 12, NOTE_LETTERS[(NOTE_LETTERS.indexOf(from[0]) + direction + 7) % 7])
  return /##|bb/.test(name) ? spellOnLetter(pitch % 12, from[0]) : name
}

/**
 * The note a step above or below `pitch` in the key, the chord's own notes taking the place of
 * the scale's (C7 in C major brings B♭), never more than a whole step away (the harmonic minor's
 * augmented 2nd, A♭ to B, becomes A♭ to B♭). In minor, `minor` says which minor scale.
 *
 *   E5 over C in C major, up -> F5    A♭4 over A♭maj7 in C minor, up -> B♭4    A4 over D− in D minor, down -> G4
 *   D5 over Eø7 in D minor, down in the natural minor -> C5 (not C♯)
 */
export function scaleStep(pitch: number, chord: Chord, key: number, mode: Mode, direction: 1 | -1 = 1, minor: Minor = 'harmonic'): number {
  const tones = chordPcs(chord)
  const base = (mode === 'major' ? MAJOR_STEPS : MINOR_STEPS[minor]).map((step) => (key + step) % 12)
  // A chord note outside the scale replaces the scale's note of the same letter a half step away
  const letter = (pc: number) => SPELLING[(pc - key + 12) % 12][0]
  const scale = base.map((pc) => tones.find((tone) => !base.includes(tone) && !tones.includes(pc) &&
    Math.abs(((tone - pc + 18) % 12) - 6) === 1 && letter(tone) === letter(pc)) ?? pc)
  const gap = Math.min(...scale.map((pc) => (((pc - pitch) * direction) % 12 + 12) % 12).filter((distance) => distance > 0))
  return pitch + direction * Math.min(gap, 2)
}

/** The note a step above `pitch` in the key (scaleStep up): the neighbour note of a figuration. */
export const neighbourAbove = (pitch: number, chord: Chord, key: number, mode: Mode): number => scaleStep(pitch, chord, key, mode, 1)

const TWO_LOW = 67 // the upper note of each 3rd between G4...
const TWO_HIGH = 84 // ...and C6, so the 6th's lower note stays above the bass
const TWO_HOME = 74 // and near D5, where the line starts

/**
 * The right hand's two voices through some chords: on each chord a 3rd of two of its notes (the
 * upper voice nearest where the line was, a step away rather than the same note, kept near D5 and
 * the 3rd's upper note between G4 and C6), then the same
 * notes as a 6th, the upper note moved down an octave below the lower (Camus: the 3rd "exchanged"
 * for a 6th). Each chord gives [lower, upper] of the 3rd; the 6th is [upper - 12, lower].
 *
 *   D− in D minor, from D5 -> [F4 A4] or [A4 D5]...: the upper voice goes from the 3rd's upper note to its lower
 */
export function twoVoices(chords: Chord[]): [lower: number, upper: number][] {
  const out: [number, number][] = []
  let line = TWO_HOME // where the upper voice is
  for (const chord of chords) {
    const tones = chordPcs(chord)
    const thirds = tones.flatMap((low) => tones.filter((high) => [3, 4].includes((high - low + 12) % 12)).map((high) => [low, high]))
    const options = thirds.flatMap(([low, high]) => [-12, 0, 12].map((octave) => nearest(high, line) + octave)
      .filter((upper) => upper >= TWO_LOW && upper <= TWO_HIGH).map((upper): [number, number] => [upper - ((high - low + 12) % 12), upper]))
    // The step from where the line is (a repeated note counts as more than a half step), and a little for straying from D5
    const cost = ([, upper]: [number, number]) => (upper === line ? 1.5 : Math.abs(upper - line)) + Math.abs(upper - TWO_HOME) / 3
    options.sort((a, b) => cost(a) - cost(b) || b[1] - a[1])
    const pair = options[0] ?? [line - 3, line]
    out.push(pair)
    line = pair[0] // after the 6th, the upper voice is on the lower note of the 3rd
  }
  return out
}

/**
 * The notes of one bar of two voices, upper and lower, named: the 3rd on beat 1 and the 6th on
 * beat 3, the upper voice alone moving between (passing: the step between its two notes; four: and
 * a note a step from the next chord's upper note, aiming at it). The last bar holds its 3rd.
 */
function twoVoiceBar(texture: 'swap' | 'passing' | 'four', bar: number, pair: [number, number], next: [number, number] | undefined, chord: Chord,
  symbol: string, nextSymbol: string | undefined, key: number, mode: Mode): { upper: NamedNote[]; lower: NamedNote[] } {
  const [low, high] = pair
  const at = bar * BAR
  const highName = chordToneName(high, symbol) ?? undefined
  const lowName = chordToneName(low, symbol) ?? undefined
  if (!next) return { upper: [{ start: at, beats: 4, pitch: high, name: highName }], lower: [{ start: at, beats: 4, pitch: low, name: lowName }] }
  const lower: NamedNote[] = [{ start: at, beats: 2, pitch: low, name: lowName }, { start: at + 2, beats: 2, pitch: high - 12, name: highName }]
  if (texture === 'swap') return { upper: [{ start: at, beats: 2, pitch: high, name: highName }, { start: at + 2, beats: 2, pitch: low, name: lowName }], lower }
  const passing = scaleStep(high, chord, key, mode, -1, 'natural') // a line going down: the natural minor
  const upper: NamedNote[] = [
    { start: at, beats: 1, pitch: high, name: highName },
    { start: at + 1, beats: 1, pitch: passing, name: highName && stepName(passing, highName, -1) },
    { start: at + 2, beats: texture === 'four' ? 1 : 2, pitch: low, name: lowName },
  ]
  if (texture === 'four') {
    // From the lower note of the 3rd, a step from the next upper note on the side the line comes from
    const target = next[1]
    const side: 1 | -1 = target > low ? -1 : 1
    // Coming up to the target, the melodic minor's raised notes; coming down, the natural minor's
    const scaleFor = (direction: 1 | -1): Minor => (direction === -1 ? 'melodic' : 'natural')
    let approach = scaleStep(target, chord, key, mode, side, scaleFor(side))
    if (approach === low) approach = scaleStep(target, chord, key, mode, side === 1 ? -1 : 1, scaleFor(side === 1 ? -1 : 1))
    const targetName = (nextSymbol && chordToneName(target, nextSymbol)) || undefined
    upper.push({ start: at + 3, beats: 1, pitch: approach, name: targetName && stepName(approach, targetName, approach > target ? 1 : -1) })
  }
  return { upper, lower }
}

/** A section's chords in a key and the music of each voice: the right hand's line (what the staff writes), its other voices, the bass. */
interface Voiced { chords: ChordSpan[]; line: NamedNote[]; inner: NamedNote[]; bass: NamedNote[] }

/**
 * A section in one key, every voice written: three voices broken in a figuration (block chords
 * write the top voice only as the line, the other two as inner voices), or two voices (the upper
 * is the line, the lower an inner voice); the bass a note a bar (two in Bach's figure).
 */
function voiceSection(section: Section, mode: Mode, key: number, texture: Texture, journey: Journey): Voiced {
  const chords = sectionSpans(section, mode, key, journey)
  const symbols = chords.map(([symbol]) => symbol!)
  const parsed = symbols.map((symbol) => parseChord(symbol)!)
  const bassNotes = bassLine(parsed)
  const bass = bassNotes.flatMap((pitch, bar): NamedNote[] => {
    const name = chordToneName(pitch, symbols[bar]) ?? undefined
    return texture === 'bach' && bar < bassNotes.length - 1
      ? [{ start: bar * BAR, beats: 2, pitch, name }, { start: bar * BAR + 2, beats: 2, pitch, name }] : [{ start: bar * BAR, beats: BAR, pitch, name }]
  })
  if (isTwoVoice(texture)) {
    const pairs = twoVoices(parsed)
    const bars = pairs.map((pair, bar) => twoVoiceBar(texture, bar, pair, pairs[bar + 1], parsed[bar], symbols[bar], symbols[bar + 1], key, mode))
    return { chords, line: bars.flatMap((bar) => bar.upper), inner: bars.flatMap((bar) => bar.lower), bass }
  }
  const voices = upperVoices(parsed)
  const named = (pitch: number, bar: number) => chordToneName(pitch, symbols[bar]) ?? undefined
  const line = voices.flatMap((voicing, bar) => {
    const last = bar === voices.length - 1 && texture !== 'block'
    return (last ? LAST : CELLS[texture]).map(([start, beats, voice]): NamedNote => {
      if (voice < 3) return { start: bar * BAR + start, beats, pitch: voicing[voice], name: named(voicing[voice], bar) }
      const pitch = neighbourAbove(voicing[2], parsed[bar], key, mode)
      const top = named(voicing[2], bar)
      return { start: bar * BAR + start, beats, pitch, name: top && stepName(pitch, top, 1) }
    })
  })
  const inner = texture === 'block'
    ? voices.flatMap((voicing, bar) => voicing.slice(0, 2).map((pitch): NamedNote => ({ start: bar * BAR, beats: BAR, pitch, name: named(pitch, bar) }))) : []
  return { chords, line, inner, bass }
}

/**
 * A section in one key: its chords, and the right hand's line in a texture (block chords and the
 * two-voice textures write the top voice only). Starts at beat 0; a bar a chord.
 */
export function preludeUnit(section: Section, mode: Mode, key: number, texture: Texture, journey: Journey = {}): { chords: ChordSpan[]; notes: NamedNote[]; beats: number } {
  const { chords, line } = voiceSection(section, mode, key, texture, journey)
  return { chords, notes: line, beats: chords.length * BAR }
}

// ---------- The section on a grand staff, for the lesson pages ----------

// How each pitch class is written above C when nothing names it: its letter and accidental (flats, F♯); in another key, the same steps above its tonic
const SPELLING: [string, number][] = [['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]]
// The scale whose notes make a key signature: major, and the natural minor
const SIGNATURE_STEPS: Record<Mode, number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] }

/** The accidental each letter takes in a key's signature (A minor: none; E minor: F♯; C minor: B♭ E♭ A♭). */
function keySignature(key: number, mode: Mode): Record<string, number> {
  const tonic = NOTE_LETTERS.indexOf(tonicName(key, mode)[0])
  return Object.fromEntries(SIGNATURE_STEPS[mode].map((step, degree) => {
    const letter = NOTE_LETTERS[(tonic + degree) % 7]
    return [letter, semitones(spellOnLetter((key + step) % 12, letter))]
  }))
}

/** The accidental of a note name, in semitones (F# 1, Bb -1, B 0). */
const semitones = (name: string): number => [...name.slice(1)].reduce((sum, sign) => sum + (sign === '#' ? 1 : -1), 0)

/** The name of a pitch no chord names: the note so many steps above the key's tonic, on the letter it has above C (D♭, F♯...). */
function keyName(pitch: number, key: number, mode: Mode): string {
  const [letter] = SPELLING[(pitch - key + 12) % 12]
  return spellOnLetter(pitch % 12, NOTE_LETTERS[(NOTE_LETTERS.indexOf(letter) + NOTE_LETTERS.indexOf(tonicName(key, mode)[0])) % 7])
}

const ABC_ACCIDENTALS: Record<number, string> = { [-2]: '__', [-1]: '_', 0: '=', 1: '^', 2: '^^' }

/** One event of a bar on the staff: notes sounding together (none: a rest), its length in sixteenths. */
interface StaffEvent { notes: { pitch: number; name?: string }[]; units: number }

/**
 * Notes in ABC for a key's signature, each accidental written once a bar (as a printed score
 * does), each note spelled by its name, or as a note of the key when it has none, the eighths and
 * sixteenths of each beat beamed together: `bars` lists each bar's events.
 */
function abcBars(bars: StaffEvent[][], key: number, mode: Mode): string {
  const signature = keySignature(key, mode)
  return bars.map((events) => {
    const carried = new Map<string, number>() // the accidental of each letter and octave so far in the bar
    return events.map(({ notes, units }) => {
      const written = notes.map(({ pitch, name }) => {
        const spelled = name ?? keyName(pitch, key, mode)
        const letter = spelled[0]
        const accidental = semitones(spelled)
        const octave = Math.floor((pitch - accidental) / 12) - 1
        const place = `${letter}${octave}`
        const shown = carried.get(place) ?? signature[letter] ?? 0
        carried.set(place, accidental)
        const note = octave >= 5 ? letter.toLowerCase() + "'".repeat(octave - 5) : letter + ','.repeat(4 - octave)
        return (shown === accidental ? '' : ABC_ACCIDENTALS[accidental]) + note
      })
      const body = notes.length ? (written.length > 1 ? `[${written.join('')}]` : written[0]) : 'z'
      return { text: `${body}${units === 1 ? '' : units}`, units }
    }).reduce((bar, event, i, all) => {
      // Notes shorter than a beat in the same beat are written together, so they are beamed (a space ends a beam)
      const at = all.slice(0, i).reduce((sum, item) => sum + item.units, 0)
      const before = all[i - 1]
      const together = before && before.units < 4 && event.units < 4 && Math.floor((at - before.units) / 4) === Math.floor(at / 4)
      return `${bar}${i && !together ? ' ' : ''}${event.text}`
    }, '')
  }).join(' | ')
}

/** Notes laid into bars of events, with rests where nothing sounds; notes starting together (block chords) are one event. */
function staffBars(notes: NamedNote[], bars: number): StaffEvent[][] {
  return Array.from({ length: bars }, (_, bar) => {
    const inBar = notes.filter((note) => note.start >= bar * BAR - 1e-6 && note.start < (bar + 1) * BAR - 1e-6)
    const events: StaffEvent[] = []
    let at = bar * BAR
    for (const start of [...new Set(inBar.map((note) => note.start))].sort((a, b) => a - b)) {
      const together = inBar.filter((note) => note.start === start)
      if (start > at + 1e-6) events.push({ notes: [], units: Math.round((start - at) * 4) })
      events.push({ notes: together.map(({ pitch, name }) => ({ pitch, name })).sort((a, b) => a.pitch - b.pitch), units: Math.round(together[0].beats * 4) })
      at = start + together[0].beats
    }
    return events
  })
}

/**
 * A section written on a grand staff in a key (C unless asked), with the key's signature: the
 * right hand in the texture asked, its chord symbols over it (two voices on one staff for the
 * two-voice textures, the upper stems up), the bass in the left hand (two half notes a bar in
 * Bach's figure, as he writes it), 4 bars a system in block chords and in two voices, 2 in eighth
 * notes and 1 in sixteenths. Each note is spelled as a note of its chord (the F♯ of E minor).
 * `bars`: only the first bars (a lesson page's picture of a long section).
 */
export function preludeAbc(section: Section, mode: Mode, texture: Texture, journey: Journey = {}, key = 0, bars = Infinity): string {
  const { chords, line, inner, bass } = voiceSection(section, mode, key, texture, journey)
  const two = isTwoVoice(texture)
  const write = (notes: NamedNote[]) => abcBars(staffBars(notes, chords.length), key, mode).split(' | ').slice(0, bars)
  const named = write(two ? line : [...line, ...inner]).map((bar, i) => `"${chordName(chords[i][0]!)}"${bar}`)
  const lower = two ? write(inner) : []
  const low = write(bass)
  // A system of 4 bars of block chords or two voices, 2 bars of eighth notes or 1 of sixteenths, so the notes keep their room on a phone
  const perLine = texture === 'block' || two ? 4 : texture === 'bach' ? 1 : 2
  const systems = Array.from({ length: Math.ceil(named.length / perLine) }, (_, at) => {
    const bars = (list: string[]) => list.slice(at * perLine, (at + 1) * perLine).join(' | ')
    const close = (at + 1) * perLine >= named.length ? ' |]' : ' |'
    return [`[V:RH] ${bars(named)}${close}`, ...(two ? [`[V:RH2] ${bars(lower)}${close}`] : []), `[V:LH] ${bars(low)}${close}`]
  }).flat()
  const staves = two ? ['%%staves {(RH RH2) LH}', 'V:RH clef=treble stem=up', 'V:RH2 clef=treble stem=down', 'V:LH clef=bass']
    : ['%%staves {RH LH}', 'V:RH clef=treble', 'V:LH clef=bass']
  return ['X:1', 'L:1/16', 'M:4/4', `K:${tonicName(key, mode)}${mode === 'minor' ? 'm' : ''}`, ...staves, ...systems].join('\n') + '\n'
}

/**
 * A chord symbol as the lesson pages write it (the Roman numerals are read from it): Cmaj7, D−7/C,
 * Bø7, and the minor triad C− (prettyChordText leaves it as C-).
 */
export const chordName = (symbol: string): string => prettyChordText(symbol).replace(/([A-G][♭♯]?)-(?=\/|$)/, '$1−')
