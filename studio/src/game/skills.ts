// What makes a chord or a note hard for this player, learned from every one judged, kept on this
// device (after OddKeys' src/app/mind.ts, GPL-3.0, https://github.com/jasperdevs/odd-keys,
// written again for jazz chords and melodies). Two parts:
//
// - A small model, one layer deep: each kind of difficulty (a trait: half-diminished chords, a
//   chord of two beats, a black-key root, a leap in a melody, a note off the beat...) has a weight.
//   Before each chord or note it says how likely it is to be played right; after it, each weight
//   is moved by how wrong that guess was (online logistic regression). A trait whose weight stays
//   clearly below the others is a weak spot; one clearly above, a strong one.
// - What was played instead: a chord missed is compared with the keys held for it (the major third
//   played on a minor chord, the seventh left out...), counted against the chances to make that
//   slip on that kind of chord; a melody note played wrong records the note played for it (B for
//   Bb), and pairs that stand out are mix-ups.
//
// A third part, after Reprise's mistake patterns (Alireza-RS/reprise, its idea only): what a melody
// note played wrong says about how it was read. Its written note (spelled in the key on the staff)
// is set beside the key played: the key signature's flat or sharp left out, an accidental written
// before it missed, a note read one step or a third too high or low on the staff, an octave off.
// And for the notes played right: ahead of the band or behind it, a long note let go too early.
// One explanation for many notes, which "To work on" says in a sentence and a drill can aim at.
//
// game/recall.ts remembers which chords and notes are missed; this remembers why. Both feed the
// home screen's "To work on" (PracticeStats.tsx). Old counts fade, so what is shown is recent.

import { allowedPitchClasses } from '../exercises/sightReading'
import type { Voicing } from '../exercises/sightReading'
import { loadJson, saveJson } from '../library/storage'
import { signature, spellPitch, type Spelled } from '../music/abc'
import { chordTones, type Chord } from '../music/chords'
import { diatonicStep } from '../music/staff'

/** A trait, or a trait with an amount (how fast a tempo is). */
export type Trait = string | [name: string, amount: number]

/** What is known of the player. */
export interface SkillModel {
  weights: Record<string, [weight: number, times: number]>
  slips: Record<string, [count: number, chances: number]> // "<slip>|<chord kind>", fading
  mixed: Record<string, number> // "<written>><played>" pitch classes of melody notes, fading
  patterns?: Record<string, [count: number, chances: number]> // how melody notes are misread (NotePattern), fading
  timing?: [sumMs: number, notes: number] // how early (< 0) or late the notes played right are, fading
  seen: number
  weak: string[] // weak spots now: they stay until clearly better, not for one good bar
}

const KEY = 'eartraining:skill-model'
const START = 1.1 // the guess before anything is known: three in four right
const SLIP_FADE = 0.95 // each chance to make a slip, older ones count this much less
const MIX_FADE = 0.97 // each wrong note, older mix-ups count this much less
const BLACK = new Set([1, 3, 6, 8, 10])
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value))
const squash = (value: number) => 1 / (1 + Math.exp(-value))
const blank = (): SkillModel => ({ weights: {}, slips: {}, mixed: {}, patterns: {}, timing: [0, 0], seen: 0, weak: [] })

/** Whether a stored value is a model. */
const isModel = (value: unknown): value is SkillModel => {
  const v = value as Partial<SkillModel> | null
  return !!v && typeof v === 'object' && !!v.weights && !!v.slips && !!v.mixed && typeof v.seen === 'number'
}

let model: SkillModel | null = null

/** The model of this device (read once). */
export function skillModel(): SkillModel {
  model ??= loadJson(KEY, blank(), isModel)
  model.weak ??= []
  model.patterns ??= {}
  model.timing ??= [0, 0]
  return model
}

/** Forget everything (tests, and a fresh start). */
export function clearSkills(): void {
  model = blank()
  saveJson(KEY, model)
}

const save = () => saveJson(KEY, skillModel())

/** The traits with their amounts, the area's own bias first ("c:" chords, "n:" melody notes). */
const parts = (traits: Trait[]): [string, number][] => {
  const area = (typeof traits[0] === 'string' ? traits[0] : traits[0][0]).slice(0, 2)
  return [[`${area}always`, 1], ...traits.map((one): [string, number] => (typeof one === 'string' ? [one, 1] : one))]
}

/** How likely a chord or note with these traits is played right, from 0 to 1. */
export function chance(m: SkillModel, traits: Trait[]): number {
  let sum = START
  for (const [name, amount] of parts(traits)) sum += (m.weights[name]?.[0] ?? 0) * amount
  return squash(sum)
}

/** A trait that can be a weak or strong spot (not the bias). */
const isSpot = (name: string) => !name.endsWith('always')

/** One chord or note judged: every weight moves by how wrong the guess was. Returns the guess. */
export function learn(m: SkillModel, traits: Trait[], right: boolean): number {
  const all = parts(traits)
  const guess = chance(m, traits)
  const off = (right ? 1 : 0) - guess
  const share = 1 / Math.sqrt(all.length)
  for (const [name, amount] of all) {
    const one = (m.weights[name] ??= [0, 0])
    // The first corrections are big, later ones small, but it never stops learning
    one[0] = between(-4, one[0] + off * amount * share * (0.1 + 0.7 / (1 + one[1] * 0.12)), 4)
    one[1]++
  }
  m.seen++
  const weak = new Set(m.weak)
  for (const [name] of all) {
    if (!isSpot(name)) continue
    const [weight, times] = m.weights[name]
    if (times >= 12 && weight < -0.4 && guess < 0.8) weak.add(name)
    else if (weight > -0.15 || guess > 0.86) weak.delete(name)
  }
  m.weak = [...weak]
  return guess
}

/** The weak spots, the worst first. */
export function weakSpots(m: SkillModel = skillModel()): string[] {
  const weight = (name: string) => m.weights[name]?.[0] ?? 0
  return m.weak.filter((name) => spotWords(name) !== name).sort((a, b) => weight(a) - weight(b))
}

/** The strong spots, the best first. */
export function strongSpots(m: SkillModel = skillModel()): string[] {
  return Object.entries(m.weights)
    .filter(([name, [weight, times]]) => isSpot(name) && spotWords(name) !== name && times >= 25 && weight > 0.45)
    .sort((a, b) => b[1][0] - a[1][0]).map(([name]) => name)
}

// ---- Chords ----

/** The kind of a chord, as players name them (altered dominants apart). */
export function chordKind(chord: Chord): string | null {
  const altered = chord.tensions.some((t) => ['b9', '#9', 'b13', '#5', 'b5', 'alt', '#11'].includes(t))
  switch (chord.quality) {
    case 'dom7': return altered ? 'alt' : 'dom7'
    case 'sus': case 'sus2': case 'sus7': return 'sus'
    case 'power': case 'root': return null
    case 'dimMaj7': return 'dim7'
    default: return chord.quality
  }
}

/** The tempo as a trait's amount: 0 at 120 BPM, 1 at 240, -1 at 60. */
const fast = (bpm: number): number => between(-1.5, Math.log2(bpm / 120), 2)

/** What is hard about a chord: its kind, its root, its length, how the root got there, the voicing asked, the tempo. */
export function chordTraits(chord: Chord, { beats, before, bpm, voicing = 'any' }: { beats: number; before?: Chord; bpm: number; voicing?: Voicing }): Trait[] {
  const kind = chordKind(chord)
  const out: Trait[] = []
  if (kind) out.push(`c:chord:${kind}`)
  if (BLACK.has(chord.root)) out.push('c:black')
  if (beats <= 2) out.push('c:short')
  if (chord.tensions.some((t) => /^(9|11|13|add9)$/.test(t)) || /9|11|13/.test(chord.suffix)) out.push('c:colours')
  if (before) {
    const up = (chord.root - before.root + 12) % 12
    out.push(up === 0 ? 'c:move:same' : up === 5 ? 'c:move:fourth' : up <= 2 || up >= 10 ? 'c:move:step' : 'c:move:other')
  }
  if (voicing !== 'any') out.push(`c:voicing:${voicing}`)
  out.push(['c:fast', fast(bpm)])
  return out
}

/** The slips a chord can be played with, and whether the keys held for it made each one. */
export function chordSlips(chord: Chord, played: ReadonlySet<number>): { slip: string; made: boolean }[] {
  const pcs = new Set([...played].map((note) => note % 12))
  const tones = chordTones(chord)
  const pc = (interval: number) => (chord.root + interval) % 12
  const allowed = allowedPitchClasses(chord)
  const has = (interval: number) => pcs.has(pc(interval))
  const out: { slip: string; made: boolean }[] = []
  const third = tones[1]
  const hasThird = !['sus', 'sus2', 'sus7', 'power', 'root'].includes(chord.quality) && (third === 3 || third === 4)
  if (hasThird) {
    const other = third === 3 ? 4 : 3
    out.push({ slip: third === 3 ? 'third-major' : 'third-minor', made: has(other) && !has(third) && !allowed.has(pc(other)) })
    out.push({ slip: 'third-missing', made: !has(third) && !has(other) })
  }
  const seventh = tones[3]
  if (seventh === 10 || seventh === 11) {
    const other = seventh === 10 ? 11 : 10
    out.push({ slip: seventh === 10 ? 'seventh-major' : 'seventh-minor', made: has(other) && !has(seventh) && !allowed.has(pc(other)) })
    out.push({ slip: 'seventh-missing', made: !has(seventh) && !has(other) })
  }
  if (tones[2] !== undefined && tones[2] !== 7 && chord.quality !== 'power') {
    out.push({ slip: 'fifth-natural', made: has(7) && !has(tones[2]) && !allowed.has(pc(7)) })
  }
  // A key foreign to the chord, when none of the slips above explains the miss
  const foreign = [...pcs].some((note) => !allowed.has(note))
  out.push({ slip: 'foreign', made: foreign && !out.some((one) => one.made) })
  return out
}

/**
 * One chord judged: the model learns from it, and a chord missed with keys held for it (two or
 * more) tells which slips were made. `played`: the keys held for it (a chord played right: those).
 */
export function observeChord(chord: Chord, right: boolean, played: ReadonlySet<number>,
  context: { beats: number; before?: Chord; bpm: number; voicing?: Voicing }, m: SkillModel = skillModel(), store = true): void {
  learn(m, chordTraits(chord, context), right)
  const kind = chordKind(chord)
  const pcs = new Set([...played].map((note) => note % 12))
  if (kind && pcs.size >= 2) {
    for (const { slip, made } of chordSlips(chord, played)) {
      const key = `${slip}|${kind}`
      const [count, chances] = m.slips[key] ?? [0, 0]
      m.slips[key] = [count * SLIP_FADE + (made && !right ? 1 : 0), chances * SLIP_FADE + 1]
    }
  }
  if (store) save()
}

/** The slips made often lately (at least twice, in a third of the chances), the most frequent first. */
export function frequentSlips(m: SkillModel = skillModel()): { slip: string; kind: string; share: number; count: number }[] {
  return Object.entries(m.slips)
    .map(([key, [count, chances]]) => ({ key, count, chances, share: count / Math.max(1, chances) }))
    .filter(({ count, chances, share }) => count >= 1.8 && chances >= 4 && share >= 0.3)
    .sort((a, b) => b.share - a.share)
    .map(({ key, share, count }) => {
      const [slip, kind] = key.split('|')
      return { slip, kind, share, count }
    })
}

// ---- Melody notes ----

/** What is hard about a melody note: the interval from the one before, a black key, off the beat, a triplet, its length, the staff, the tempo. */
export function noteTraits(pitch: number, { at, beats, before, bpm }: { at: number; beats: number; before?: number; bpm: number }): Trait[] {
  const out: Trait[] = []
  if (before !== undefined) {
    const leap = Math.abs(pitch - before)
    out.push(leap <= 2 ? 'n:step' : leap <= 4 ? 'n:skip' : leap <= 9 ? 'n:leap' : 'n:wide')
  }
  if (BLACK.has(pitch % 12)) out.push('n:black')
  const third = Math.abs(at * 3 - Math.round(at * 3)) < 0.01 && Math.abs(at * 2 - Math.round(at * 2)) > 0.01
  if (third) out.push('n:triplet')
  else if (Math.abs(at - Math.round(at)) > 0.01) out.push('n:offbeat')
  if (beats <= 0.5) out.push('n:short')
  if (pitch < 60 || pitch > 81) out.push('n:ledger')
  out.push(['n:fast', fast(bpm)])
  return out
}

/** What is known of a melody note judged: its place, length, the note before, the tempo; where it is written, and whether any octave counts. */
export interface NoteContext {
  at: number
  beats: number
  before?: number
  bpm: number
  staff?: StaffContext // where it is written (no misreading is looked for without it)
  anyOctave?: boolean // a key in another octave counts (the reading settings): an octave off is no mistake then
}

/**
 * One melody note judged: the model learns from it; a note played wrong records what was played
 * for it, and how it was misread (a note on a staff gives its chances to misread it).
 */
export function observeNote(pitch: number, right: boolean, played: number | undefined,
  context: NoteContext, m: SkillModel = skillModel(), store = true): void {
  learn(m, noteTraits(pitch, context), right)
  if (context.staff) {
    const wrong = !right && played !== undefined
    const misread = wrong ? misreading(pitch, played, context.staff, context.anyOctave ?? true) : null
    for (const pattern of chancesOf(pitch, context.staff)) tally(m, pattern, misread === pattern)
    // The misreadings of the staff are counted against the notes played wrong
    if (wrong) for (const pattern of STAFF_PATTERNS) if (pattern !== 'octave' || context.anyOctave === false) tally(m, pattern, misread === pattern)
  }
  if (!right && played !== undefined && played % 12 !== pitch % 12) {
    for (const key of Object.keys(m.mixed)) {
      m.mixed[key] *= MIX_FADE
      if (m.mixed[key] < 0.2) delete m.mixed[key]
    }
    const key = `${pitch % 12}>${played % 12}`
    m.mixed[key] = (m.mixed[key] ?? 0) + 1
  }
  if (store) save()
}

/** Notes played for others lately, often enough to stand out: [written, played] pitch classes, the most frequent first. */
export function mixUps(m: SkillModel = skillModel()): [written: number, played: number, times: number][] {
  const wrong: Record<string, number> = {}
  for (const [key, times] of Object.entries(m.mixed)) {
    const written = key.split('>')[0]
    wrong[written] = (wrong[written] ?? 0) + times
  }
  return Object.entries(m.mixed)
    .map(([key, times]) => [...key.split('>').map(Number), times] as [number, number, number])
    .filter(([written, , times]) => times >= 1.8 && times >= 0.5 * wrong[written])
    .sort((a, b) => b[2] - a[2])
}

// ---- How melody notes are misread ----

/** A way to misread a melody note, or to play it: see PATTERN_WORDS. Ahead of the band and behind it come from `timing`. */
export type NotePattern = 'key-flat' | 'key-sharp' | 'accidental' | 'step-up' | 'step-down' | 'third-up' | 'third-down' | 'octave' | 'short'

/** Where a note is written: the key signature (its major key's tonic), and the tonic of a minor key (its raised 6th and 7th are spelled on their own letters). */
export interface StaffContext { majorPc: number; minorPc: number | null }

/** The misreadings of the staff, counted against the notes played wrong. */
const STAFF_PATTERNS: NotePattern[] = ['step-up', 'step-down', 'third-up', 'third-down', 'octave']
const PATTERN_FADE = 0.96 // each chance, older ones count this much less
const LONG = 1.5 // a note of this many beats or more is to be held
const HELD = 0.6 // ... and let go too early before this share of its length
const TIMING_FADE = 0.985 // each note, older timings count this much less
const TIMING_NOTES = 30 // notes (faded) before ahead or behind is said
const OFF_MS = 40 // ahead or behind by this much on average
const OUTLIER_MS = 250 // a note further off is a slip, not the player's timing

/** Count a chance to make a pattern, and whether it was made. */
function tally(m: SkillModel, pattern: NotePattern, made: boolean): void {
  const patterns = (m.patterns ??= {})
  const [count, chances] = patterns[pattern] ?? [0, 0]
  patterns[pattern] = [count * PATTERN_FADE + (made ? 1 : 0), chances * PATTERN_FADE + 1]
}

/** The patterns a written note can show whether it is played right or not: its key signature's sharp or flat, or the accidental written before it. */
function chancesOf(pitch: number, staff: StaffContext): NotePattern[] {
  const note = spellPitch(pitch, staff.majorPc, staff.minorPc)
  const fromKey = signature(staff.majorPc)[note.letter]
  if (note.accidental !== fromKey) return ['accidental']
  return note.accidental ? [note.accidental < 0 ? 'key-flat' : 'key-sharp'] : []
}

/** A note's diatonic step, as the key spells it. */
const stepOf = (pitch: number, staff: StaffContext): { note: Spelled; step: number } => {
  const note = spellPitch(pitch, staff.majorPc, staff.minorPc)
  return { note, step: diatonicStep(note) }
}

/**
 * How a written note was misread, when a key played for it is explained by one pattern: the letter
 * played without its key signature's sharp or flat, or without the accidental written before it
 * (the key signature's note played instead); a note of the key one step or a third away on the
 * staff; the same note an octave off (only when the octave counts). Null when nothing explains it.
 */
export function misreading(written: number, played: number, staff: StaffContext, anyOctave = true): NotePattern | null {
  if (played === written) return null
  const same = (a: number, b: number) => (anyOctave ? (a - b) % 12 === 0 : a === b)
  const { note, step } = stepOf(written, staff)
  const keySignature = signature(staff.majorPc)
  const natural = written - note.accidental
  if (note.accidental !== 0 && same(played, natural)) return note.accidental !== keySignature[note.letter] ? 'accidental' : note.accidental < 0 ? 'key-flat' : 'key-sharp'
  if (note.accidental !== keySignature[note.letter] && same(played, natural + keySignature[note.letter])) return 'accidental'
  if ((played - written) % 12 === 0) return anyOctave ? null : 'octave'
  // Another letter, as the key signature has it: read on another line or space
  const read = stepOf(played, staff)
  if (read.note.accidental !== keySignature[read.note.letter]) return null
  let steps = read.step - step
  if (anyOctave) steps = (((steps % 7) + 10) % 7) - 3 // the nearest way round: an octave apart does not count
  return ({ 1: 'step-up', [-1]: 'step-down', 2: 'third-up', [-2]: 'third-down' } as Record<number, NotePattern>)[steps] ?? null
}

/** A melody note played right, so many milliseconds after its time (early: below 0): the player's timing learns from it. */
export function observeTiming(offsetMs: number, m: SkillModel = skillModel(), store = true): void {
  if (Math.abs(offsetMs) > OUTLIER_MS) return
  const [sum, notes] = m.timing ?? [0, 0]
  m.timing = [sum * TIMING_FADE + offsetMs, notes * TIMING_FADE + 1]
  if (store) save()
}

/** A long melody note let go: held long enough for its written length, or let go too early. */
export function observeHold(writtenBeats: number, heldBeats: number, m: SkillModel = skillModel(), store = true): void {
  if (writtenBeats < LONG) return
  tally(m, 'short', heldBeats < HELD * writtenBeats)
  if (store) save()
}

/** A pattern seen often lately: its id ('rush' and 'drag' for the timing), how often, and in words. */
export interface PatternSeen { pattern: string; share: number; count: number; words: string }

/**
 * The patterns seen often lately, the most frequent first: a misreading of the staff in at least a
 * third of the notes played wrong, a key signature or accidental left out in a quarter of the
 * notes that have one, long notes let go too early a quarter of the time; ahead of the band or
 * behind it by OFF_MS on average.
 */
export function frequentPatterns(m: SkillModel = skillModel()): PatternSeen[] {
  const out: PatternSeen[] = []
  for (const [pattern, [count, chances]] of Object.entries(m.patterns ?? {})) {
    const share = count / Math.max(1, chances)
    const staff = STAFF_PATTERNS.includes(pattern as NotePattern)
    if (count >= (staff ? 2.5 : 2) && chances >= 5 && share >= (staff ? 0.33 : 0.25)) out.push({ pattern, share, count, words: patternWords(pattern) })
  }
  const [sum, notes] = m.timing ?? [0, 0]
  const mean = notes ? sum / notes : 0
  if (notes >= TIMING_NOTES && Math.abs(mean) >= OFF_MS) {
    const pattern = mean < 0 ? 'rush' : 'drag'
    out.push({ pattern, share: Math.min(1, Math.abs(mean) / 100), count: 2, words: patternWords(pattern, Math.abs(mean)) })
  }
  return out.sort((a, b) => b.count - a.count)
}

/** A pattern in words (`ms`: how far ahead of or behind the band). */
export function patternWords(pattern: string, ms = 0): string {
  switch (pattern) {
    case 'key-flat': return 'You leave out the flats of the key signature (B for B♭ in F major)'
    case 'key-sharp': return 'You leave out the sharps of the key signature (F for F♯ in G major)'
    case 'accidental': return 'You miss the sharps, flats and naturals written before notes'
    case 'step-up': return 'You read notes one step too high on the staff (a line as the space above it)'
    case 'step-down': return 'You read notes one step too low on the staff (a line as the space below it)'
    case 'third-up': return 'You read notes a third too high (a line as the next line up)'
    case 'third-down': return 'You read notes a third too low (a line as the next line down)'
    case 'octave': return 'You play notes an octave off. Count the ledger lines'
    case 'short': return 'You let long notes go too early. Hold each one for its whole length'
    case 'rush': return `You play ahead of the band (${Math.round(ms)} ms early on average)`
    case 'drag': return `You play behind the band (${Math.round(ms)} ms late on average)`
    default: return pattern
  }
}

// ---- In words ----

const KIND_WORDS: Record<string, [plural: string, one: string]> = {
  maj: ['major triads', 'major triads'], maj6: ['major 6 chords', 'major 6 chords'], maj7: ['major 7 chords', 'major 7 chords'],
  dom7: ['dominant 7 chords', 'dominant 7 chords'], alt: ['altered dominants (♭9, ♯9, ♭13…)', 'altered dominants'],
  min: ['minor triads', 'minor triads'], min6: ['minor 6 chords', 'minor 6 chords'], min7: ['minor 7 chords', 'minor 7 chords'],
  minMaj7: ['minor-major 7 chords', 'minor-major 7 chords'], half: ['half-diminished chords (m7♭5)', 'half-diminished chords'],
  dim7: ['diminished 7 chords', 'diminished 7 chords'], dim: ['diminished triads', 'diminished triads'],
  aug: ['augmented chords', 'augmented chords'], sus: ['sus chords', 'sus chords'],
}

// The spots in words (the chord kinds are worded by KIND_WORDS)
const SPOT_WORDS: Record<string, string> = {
  'c:black': 'chords on a black-key root (B♭, E♭, A♭, D♭, G♭)', 'c:short': 'chords lasting 2 beats or less',
  'c:colours': 'chords written with a 9, 11 or 13', 'c:move:same': 'the same root again', 'c:move:fourth': 'roots moving up a fourth (ii–V–I)',
  'c:move:step': 'roots moving by a step', 'c:move:other': 'roots moving by a third or a tritone',
  'c:voicing:shell': 'shell voicings', 'c:voicing:rootless': 'rootless voicings', 'c:voicing:twoHand': 'two-hand voicings',
  'c:voicing:quartal': 'quartal voicings', 'c:fast': 'chords at fast tempos',
  'n:step': 'melody steps', 'n:skip': 'skips of a third', 'n:leap': 'leaps of a fourth to a sixth', 'n:wide': 'leaps wider than a sixth',
  'n:black': 'black-key melody notes', 'n:offbeat': 'notes off the beat', 'n:triplet': 'triplets', 'n:short': 'eighth notes and shorter',
  'n:ledger': 'notes above or below the staff', 'n:fast': 'melodies at fast tempos',
}

/** A spot in words. */
export function spotWords(name: string): string {
  if (name.startsWith('c:chord:')) return KIND_WORDS[name.slice(8)]?.[0] ?? name
  return SPOT_WORDS[name] ?? name
}

/** A slip in words. */
export function slipWords(slip: string, kind: string): string {
  const chords = KIND_WORDS[kind]?.[1] ?? kind
  switch (slip) {
    case 'third-major': return `You play a major third on ${chords}`
    case 'third-minor': return `You play a minor third on ${chords}`
    case 'third-missing': return `You leave out the third of ${chords}`
    case 'seventh-major': return `You play a major seventh on ${chords}, instead of the ♭7`
    case 'seventh-minor': return `You play a ♭7 on ${chords}, instead of the major seventh`
    case 'seventh-missing': return `You leave out the seventh of ${chords}`
    case 'fifth-natural': return `You play a plain fifth on ${chords}, instead of the altered one`
    default: return `You add a note foreign to ${chords}`
  }
}

/** A pitch class as a jazz player spells it (flats). */
export const pitchName = (pc: number): string => FLAT_NAMES[((pc % 12) + 12) % 12]
