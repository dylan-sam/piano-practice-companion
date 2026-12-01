// The first bars of a lesson song as its step asks to play them: the melody on the treble staff,
// and under it the left hand of the step's stage on the bass staff, with the count under each
// left-hand note (1, 2&...). Written in C like every theory picture (the page draws it in the
// step's key). The left hand is made by the same rules the app judges it by:
//
//   stage 1  the bass note of each chord (sightReading.ts LeftHandStage 'bass'), struck when the
//            chord starts and held until the next one
//   stage 2  the chord's notes that the judge requires (requiredPitchClasses: for a 7th chord the
//            root, the 3rd and the 7th), struck on every beat, each chord in the inversion nearest
//            the one before
//   stage 3  the song's pattern, as the band's piano plays it (pianoPatterns.ts), straight

import { melodyToAbc, spelledNote, spellPitch, type Spelled } from '../music/abc'
import { chartFromMeasures, type Chart } from '../music/chart'
import type { Chord } from '../music/chords'
import { buildTimeline, type Timeline } from '../engine/timeline'
import { generatePianoPattern, PIANO_PATTERNS } from '../engine/pianoPatterns'
import { PPQ } from '../engine/events'
import { requiredPitchClasses, type LeftHandStage } from '../exercises/sightReading'
import { DEFAULT_DISPLAY } from '../ui/display'

export const EXCERPT_BARS = 4 // the bars drawn (a pickup bar comes on top)
export const PHONE_EXCERPT_BARS = 2 // on an upright phone, where four bars of a grand staff would be too small to read
const UNIT = 4 // ABC units per quarter note (L:1/16, as the lead sheet writer)
const LENGTHS = [16, 12, 8, 6, 4, 3, 2, 1] // note lengths one symbol writes, in units, longest first
const BASS_RANGE: [number, number] = [40, 51] // E2 to E♭3: where a bass note is written
const CHORD_FLOOR = 45 // A2: the lowest note of a left-hand chord
const CHORD_CEILING = 65 // F4: the highest
const STRAIGHT = 0.5 // the swing ratio of straight eighths (the off-beat halfway through the beat)

/** The left hand's stage: the bass, the chord on every beat, or the song's pattern. */
export type ExcerptStage = 1 | 2 | 3

/** A left-hand event: when it starts (beats from the excerpt's start), how long it lasts, its keys, and its chord. */
export interface HandEvent { at: number; beats: number; pitches: number[]; chord?: Chord }

/**
 * The first bars of a chart (`bars` of them, and the pickup before them: a short first bar, or a
 * first bar without chords), without repeats, endings or marks.
 */
export function excerptChart(chart: Chart, bars = EXCERPT_BARS): Chart {
  const played = chart.bars.map((bar, index) => ({ bar, index })).filter(({ bar }) => !bar.spacer)
  const first = played[0]?.bar
  const pickup = !!first && (!!first.partial || first.chords.every((chord) => !chord.symbol))
  const count = bars + (pickup ? 1 : 0)
  const kept = played.slice(0, count)
  const old = new Map(kept.map(({ index }, i) => [index, i]))
  return {
    ...chart,
    bars: kept.map(({ bar }) => ({ chords: bar.chords, cells: bar.cells, time: bar.time, partial: bar.partial, keys: bar.keys })),
    melody: chart.melody && {
      ...chart.melody,
      notes: chart.melody.notes.filter((note) => old.has(note.bar)).map((note) => ({ ...note, bar: old.get(note.bar)! })),
    },
  }
}

/** The pitch of a pitch class nearest `target` (ties go down). */
const nearest = (pc: number, target: number): number => target + ((((pc - target) % 12) + 18) % 12) - 6

/** The octave of a bass note within the bass range, nearest the bass note before. */
function bassNote(pc: number, before: number | null): number {
  let pitch = nearest(pc, before ?? (BASS_RANGE[0] + BASS_RANGE[1]) / 2)
  while (pitch < BASS_RANGE[0]) pitch += 12
  while (pitch > BASS_RANGE[1]) pitch -= 12
  return pitch
}

/**
 * A chord's required notes in close position, in the inversion nearest the chord before (the
 * least total movement), or in root position near C3 for the first chord; kept in the left
 * hand's range.
 */
export function closestVoicing(chord: Chord, before: number[] | null): number[] {
  const pcs = [...requiredPitchClasses(chord)]
  // Each inversion: its notes stacked upwards from one of them, in every octave that fits
  const candidates: number[][] = []
  for (const bottom of pcs) {
    const others = pcs.filter((pc) => pc !== bottom).map((pc) => ((pc - bottom + 12) % 12)).sort((a, b) => a - b)
    for (let low = CHORD_FLOOR; low < CHORD_FLOOR + 12; low++) {
      if (low % 12 !== bottom) continue
      for (const base of [low, low + 12]) {
        const voicing = [base, ...others.map((interval) => base + interval)]
        if (voicing.at(-1)! <= CHORD_CEILING) candidates.push(voicing)
      }
    }
  }
  /** How far a voicing moves from the chord before: each note to its nearest old note. */
  const movement = (voicing: number[]) => before
    ? voicing.reduce((sum, pitch) => sum + Math.min(...before.map((old) => Math.abs(old - pitch))), 0)
    : (voicing[0] % 12 === chord.bass ? 0 : 100) + Math.abs(voicing[0] - 48)
  return candidates.sort((a, b) => movement(a) - movement(b))[0] ?? pcs.map((pc) => nearest(pc, 52)).sort((a, b) => a - b)
}

/** The chords of the excerpt's timeline, in order, from its first bar (no count-in, no ending chord). */
const slotsOf = (timeline: Timeline) => timeline.slots.filter((slot) => slot.measure >= 0)

/** The excerpt's timeline, moved by `transpose` semitones: its bars and chords from the first bar, no count-in. */
const excerptTimeline = (chart: Chart, transpose: number) => buildTimeline(chart, transpose, 1, { countIn: false, ending: false })

/**
 * What the left hand plays in a chart at a stage (`pattern`: the song's pattern, for stage 3),
 * moved by `transpose` semitones.
 */
export function leftHand(chart: Chart, stage: ExcerptStage, pattern?: string, transpose = 0): HandEvent[] {
  return handEvents(excerptTimeline(chart, transpose), stage, pattern)
}

/** The excerpt stage of a lesson's left-hand check (the whole chord in any rhythm has none). */
export const STAGE_OF: Partial<Record<LeftHandStage, ExcerptStage>> = { bass: 1, beats: 2, pattern: 3 }

/**
 * What the left hand plays over a timeline at a stage: the excerpt's rules, also used by the
 * falling notes over the band's own timeline. Stage 3 plays the pattern with the band's `swing`;
 * `onGrid` puts its attacks on the eighth-note grid (the staff), else they stay as the band plays.
 */
export function handEvents(timeline: Timeline, stage: ExcerptStage, pattern?: string, swing = STRAIGHT, onGrid = true): HandEvent[] {
  if (stage === 1) {
    let before: number | null = null
    return slotsOf(timeline).map((slot) => {
      before = bassNote(slot.chord.bass, before)
      return { at: slot.start, beats: slot.beats, pitches: [before], chord: slot.chord }
    })
  }
  if (stage === 2) {
    let before: number[] | null = null
    return slotsOf(timeline).flatMap((slot) => {
      const voicing = closestVoicing(slot.chord, before)
      before = voicing
      return Array.from({ length: Math.ceil(slot.beats - 0.001) }, (_, k) =>
        ({ at: slot.start + k, beats: Math.min(1, slot.beats - k), pitches: voicing, chord: slot.chord }))
    })
  }
  const found = PIANO_PATTERNS.find((candidate) => candidate.id === pattern)
  if (!found) return []
  // The pattern's attacks; keys struck together are one chord
  const snap = (beats: number) => (onGrid ? Math.round(beats * 2) / 2 : Math.round(beats * 1000) / 1000)
  const byStart = new Map<number, HandEvent>()
  for (const event of generatePianoPattern(timeline, found, swing)) {
    const at = snap(event.tick / PPQ)
    const beats = Math.max(onGrid ? 0.5 : 0.1, snap(event.duration / PPQ))
    const chord = byStart.get(at)
    if (chord) {
      if (!chord.pitches.includes(event.note)) chord.pitches.push(event.note)
      chord.beats = Math.max(chord.beats, beats)
    } else {
      const slot = slotsOf(timeline).find((candidate) => at >= candidate.start - 0.001 && at < candidate.start + candidate.beats - 0.001)
      byStart.set(at, { at, beats, pitches: [event.note], chord: slot?.chord })
    }
  }
  return [...byStart.values()].sort((a, b) => a.at - b.at).map((event) => ({ ...event, pitches: event.pitches.sort((a, b) => a - b) }))
}

/**
 * The major key a chord's notes are spelled in, the key it most belongs to: a dominant chord is
 * the V of its key, a minor 7th the ii, a half-diminished or diminished chord the vii, a major
 * chord the I (A♭7 is spelled in D♭: G♭, not F♯).
 */
export function chordKey(chord: Chord): number {
  if (['dom7', 'sus7', 'aug'].includes(chord.quality)) return (chord.root + 5) % 12
  if (['min7', 'min6', 'min', 'minMaj7'].includes(chord.quality)) return (chord.root + 10) % 12
  if (['half', 'dim7', 'dim', 'dimMaj7'].includes(chord.quality)) return (chord.root + 1) % 12
  return chord.root
}

const LETTERS = 'CDEFGAB'
const LETTER_PCS = [0, 2, 4, 5, 7, 9, 11]

/**
 * How many letters above the root a note of a chord is written, by its distance in half steps:
 * a ♭9 or a ♯9 on the next letter, a 3rd two letters up, a ♭5 or ♯11 by the chord, a ♭13 five
 * letters up, the ♭♭7 of a diminished 7th six.
 */
function lettersAbove(interval: number, chord: Chord): number {
  const majorThird = ['dom7', 'sus7', 'maj', 'maj7', 'maj6', 'aug'].includes(chord.quality)
  const diminished = ['half', 'dim7', 'dim', 'dimMaj7'].includes(chord.quality)
  switch (interval) {
    case 0: return 0
    case 1: case 2: return 1
    case 3: return majorThird ? 1 : 2
    case 4: return 2
    case 5: return 3
    case 6: return diminished ? 4 : 3
    case 7: return 4
    case 8: return chord.quality === 'aug' ? 4 : 5
    case 9: return chord.quality === 'dim7' ? 6 : 5
    default: return 6
  }
}

/** A note of a chord spelled as its degree of the chord (the ♭9 of A7 is B♭, not A♯), the root as in the chord's key. */
export function spellInChord(pitch: number, chord: Chord): Spelled {
  const root = spellPitch(60 + chord.root, chordKey(chord))
  const letterIndex = (LETTERS.indexOf(root.letter) + lettersAbove((pitch - chord.root + 120) % 12, chord)) % 7
  let accidental = (((pitch - LETTER_PCS[letterIndex]) % 12) + 18) % 12 - 6
  if (Math.abs(accidental) > 2) return spellPitch(pitch, chordKey(chord))
  accidental = Math.round(accidental)
  return { letter: LETTERS[letterIndex], accidental, octave: Math.floor((pitch - accidental) / 12) - 1 }
}

/**
 * How a strike is counted, as it is said out loud: the beat's number on the beat ("1"), "&" on
 * an off-beat, between two beats ("1 & 3 4 &": no number for a beat that is not played).
 */
export function countOf(beatInBar: number): string {
  const beat = Math.floor(beatInBar + 0.001)
  return beatInBar - beat < 0.25 ? String(beat + 1) : '&'
}

/** A length in units cut into lengths one symbol writes, longest first (tied together). */
function pieces(units: number): number[] {
  const out: number[] = []
  let left = units
  while (left > 0) {
    const next = LENGTHS.find((length) => length <= left) ?? left
    out.push(next)
    left -= next
  }
  return out
}

/**
 * The left hand written as ABC (bars of the excerpt's lengths, in a key whose major is
 * `majorPc`), with its count: a lyric under each struck note, none under a tied continuation.
 */
function handAbc(events: HandEvent[], barStarts: number[], barLengths: number[], majorPc: number,
  symbols: { at: number; text: string }[] = []): { notes: string; count: string } {
  const notes: string[] = []
  const count: string[] = []
  barLengths.forEach((length, bar) => {
    const start = barStarts[bar]
    const end = start + length
    // Each event clipped to the bar and to the next event (one voice)
    const inBar = events.filter((event) => event.at >= start - 0.001 && event.at < end - 0.001)
    const inForce = new Map<string, number>()
    const tokens: string[] = []
    let time = start
    inBar.forEach((event, i) => {
      if (event.at > time + 0.001) tokens.push(...pieces(Math.round((event.at - time) * UNIT)).map((units) => `z${units}`))
      const stop = Math.min(event.at + event.beats, inBar[i + 1]?.at ?? end, end)
      const written = event.pitches.map((pitch) =>
        spelledNote(event.chord ? spellInChord(pitch, event.chord) : spellPitch(pitch, majorPc), majorPc, inForce)).join('')
      const parts = pieces(Math.round((stop - event.at) * UNIT))
      const symbol = symbols.find((item) => Math.abs(item.at - event.at) < 0.001)
      parts.forEach((units, k) => {
        const keys = event.pitches.length > 1 ? `[${written}]` : written
        tokens.push(`${k === 0 && symbol ? `"${symbol.text}"` : ''}${keys}${units}${k < parts.length - 1 ? '-' : ''}`)
        count.push(k === 0 ? countOf(event.at - start) : '*')
      })
      time = stop
    })
    if (end > time + 0.001) tokens.push(...pieces(Math.round((end - time) * UNIT)).map((units) => `z${units}`))
    notes.push(tokens.join(' '))
  })
  return { notes: notes.join(' | ') + ' |]', count: count.join(' ') }
}

/**
 * The excerpt as ABC on a grand staff, written in the key `keyPc` (the song's tonic moved there,
 * the nearest way) so that each hand sits where it is played: the melody with its chord symbols
 * (or Roman numerals) on top, the left hand of the stage under it with its count.
 */
export function excerptAbc(chart: Chart, stage: ExcerptStage, pattern?: string, keyPc = chart.key, roman = false, bars = EXCERPT_BARS): string {
  const excerpt = excerptChart(chart, bars)
  const transpose = ((((keyPc - chart.key) % 12) + 18) % 12) - 6
  const majorPc = ((chart.minor ? keyPc + 3 : keyPc) % 12 + 12) % 12
  const lead = melodyToAbc(excerpt, transpose, { ...DEFAULT_DISPLAY, roman }, excerpt.bars.length + 1, { clef: 'treble' })
  const lines = lead.abc.trim().split('\n')
  const header = lines.filter((line) => /^[ML]:/.test(line))
  const key = lines.find((line) => line.startsWith('K:'))!.replace(/\s*clef=\w+/, '')
  const melody = lines.filter((line) => !/^[A-Z]:|^%%/.test(line)).join(' ')
  // The left hand under it, bar for bar
  const played = excerptTimeline(excerpt, transpose).bars.filter((bar) => bar.measure >= 0)
  const hand = handAbc(leftHand(excerpt, stage, pattern, transpose), played.map((bar) => bar.start), played.map((bar) => bar.beats), majorPc)
  return ['X:1', ...header, key, '%%staves {RH LH}', 'V:RH clef=treble', 'V:LH clef=bass',
    `[V:RH] ${melody}`, `[V:LH] ${hand.notes}`, `w: ${hand.count}`].join('\n') + '\n'
}

/**
 * A left-hand pattern on a staff of its own, over some chords (one a bar, as chart symbols:
 * "D-7"), written in C with the chord symbols over it and the count under it: the picture of a
 * pattern's theory card, made from the pattern itself so that it shows what the band plays.
 */
export function patternAbc(pattern: string, symbols: string[]): string {
  const chart = chartFromMeasures({ title: pattern, key: 0, bpm: 120, style: 'swing' }, symbols.map((symbol) => [symbol]))
  const bars = excerptTimeline(chart, 0).bars.filter((bar) => bar.measure >= 0)
  const hand = handAbc(leftHand(chart, 3, pattern), bars.map((bar) => bar.start), bars.map((bar) => bar.beats), 0,
    symbols.map((text, i) => ({ at: bars[i].start, text })))
  return ['X:1', 'M:4/4', `L:1/${UNIT * 4}`, 'K:C clef=bass', hand.notes, `w: ${hand.count}`].join('\n') + '\n'
}

// What the excerpt shows at each stage, and how to practise it
const EXCERPT_WORDS: Record<ExcerptStage, string[]> = {
  1: ['The top staff is the melody, the bottom staff your left hand; the number under each left-hand note is the beat it is struck on. At stage 1 the left hand plays only the bass note of each chord, struck when the chord starts and held until the chord changes.',
    'Read the melody alone first. Then add the bass notes, slowly, counting the beats out loud.'],
  2: ['The bottom staff is your left hand at stage 2: the chord struck on every beat, counted 1 2 3 4, with three notes for a 7th chord (the root, the 3rd and the 7th). See how little the hand moves from chord to chord: the notes two chords share stay where they are, and the others move to the nearest key.',
    'Play the left hand alone through these bars first, counting out loud; then add the melody.'],
  3: ['The bottom staff is the song\'s pattern as the band\'s piano plays it, counted under each strike as you say it out loud: a number is a beat, and "&" is the "and" between two beats, halfway through the beat (a little later when the band swings). Count every beat in your head, even the ones you do not play.',
    'Learn it hands apart: the left hand alone until it runs by itself, then the melody over it, slowly.'],
}

/**
 * The card of a lesson song's first bars (its title, its paragraphs, its picture), for a step at
 * a stage, or for the step that listens to the pattern (`listening`), drawn in `keyPc` with chord
 * names or Roman numerals (`inKey`: the page does not move it again), `bars` long.
 */
export function excerptCard(chart: Chart, stage: ExcerptStage, pattern: string | undefined, listening: boolean, keyPc: number, roman: boolean,
  bars = EXCERPT_BARS):
  { id: string; title: string; text: string[]; abc: string; inKey: true } {
  return {
    inKey: true,
    id: `excerpt-${stage}`,
    title: listening ? `The pattern in the first bars of ${chart.title}` : `The first bars of ${chart.title}, stage ${stage}`,
    text: listening ? [EXCERPT_WORDS[3][0]] : EXCERPT_WORDS[stage],
    abc: excerptAbc(chart, stage, pattern, keyPc, roman, bars),
  }
}
