// Free Improvisation: the keys played over the band, written out as a line on the chart and
// coloured by how each note sits on its chord (toneColors.ts). Everything here is worked out
// again from the keys at each change, so a note can still turn into an approach tone when the
// next key resolves it.

import { barAtBeat, chordAfter, slotAtBeat, type Bar, type Slot, type Timeline } from '../engine/timeline'
import type { Chord } from '../music/chords'
import type { MelodyNote } from '../music/melody'
import type { KeyCentre } from '../music/roman'
import type { Hand } from './handSplit'
import { NO_TONES, resolvesApproach, toneColor, type ToneColor, type ToneCounts } from './toneColors'

/** A key played over the band: its sounding pitch, and when it went down and up (beats of the timeline). */
export interface PlayedKey {
  pitch: number
  start: number
  end: number | null // still held
  hand?: Hand // handSplit.ts: the left hand's keys are not written (no hand: written)
}

/** The keys of a chorus written out: the notes (written key, time order), their colours and how many of each. */
export interface WrittenLine {
  notes: MelodyNote[]
  colors: ToneColor[]
  counts: ToneCounts
}

const SWUNG = 0.55 // a style whose off-beat eighth is later than this is written in swung eighths

/**
 * A time within a bar moved onto the written grid: sixteenths in a straight style; in a swung
 * style, the beat or its swung "and", written as an eighth.
 *
 *   straight: 1.3 -> 1.25        swing 0.66: 1.6 -> 1.5, 1.9 -> 2
 */
export function writtenPosition(at: number, swing: number): number {
  const beat = Math.floor(at + 1e-6)
  const offset = at - beat
  if (swing <= SWUNG) return beat + Math.round(offset * 4) / 4
  const [, written] = [[0, 0], [swing, 0.5], [1, 1]].reduce((best, option) =>
    (Math.abs(option[0] - offset) < Math.abs(best[0] - offset) ? option : best))
  return beat + written
}

/** The shortest note written: a sixteenth, or an eighth when swung. */
const shortest = (swing: number) => (swing <= SWUNG ? 0.25 : 0.5)

/** A beat of the timeline moved onto the written grid of its bar, with that bar (none outside the chart's bars). */
function placed(timeline: Timeline, beat: number, swing: number): { beat: number; bar: Bar } | null {
  const bar = barAtBeat(timeline, beat)
  if (!bar || bar.measure < 0) return null
  const at = bar.start + writtenPosition(beat - bar.start, swing)
  const moved = barAtBeat(timeline, at)
  return moved && moved.measure >= 0 ? { beat: at, bar: moved } : null
}

/**
 * The chord sounding at a beat of the song, written in its bar or carried over from an earlier
 * bar (a bar left blank keeps its chord); none during the count-in, a N.C. or the ending.
 */
function chordSlotAt(timeline: Timeline, beat: number): Slot | undefined {
  const slot = slotAtBeat(timeline, beat)
  return slot && slot.measure >= 0 && beat < slot.start + slot.beats ? slot : undefined
}

/**
 * The notes suggested over a chord of a written bar (in sounding pitch classes; its key in force
 * given in the sounding key), or null where nothing is suggested (suggestedNotes.ts).
 */
export type Suggest = (measure: number, chord: Chord, next: Chord | null, key: KeyCentre | undefined) => Set<number> | null

/** Whether a note starts on a strong beat of its bar (1 and 3 in 4/4, the downbeat otherwise) and lasts a beat or more. */
const longOnStrongBeat = (at: number, beats: number, barBeats: number) =>
  beats >= 1 - 1e-6 && Math.abs(at - Math.round(at)) < 1e-6 && (barBeats === 4 ? Math.round(at) % 2 === 0 : Math.round(at) === 0)

/**
 * The keys played in one chorus, written out as a line in the written key (`transpose`: the
 * sounding key's distance from it). Keys struck together keep only the highest (the line
 * on top); each note lasts until its key goes up (`now` for a key still held) or the next note
 * starts, and at least a sixteenth (an eighth when swung). A bar played twice in the chorus
 * (repeats) shows its last pass. Each note is coloured on the chord sounding where it starts,
 * the chord after it and the key of its bar (`keys`: the written key of each bar, barKeyCentres); a
 * short outside note followed by a half step onto a chord or colour tone is an approach tone,
 * a long one on a strong beat stays outside. With `suggest` (Lesson scales only) a note that
 * is not a chord tone is green only when it is one of the notes suggested there, outside otherwise
 * (an approach tone stays one); where nothing is suggested the general colours apply.
 */
export function writeLine(keys: readonly PlayedKey[], timeline: Timeline, chorus: number, transpose: number, swing: number,
  now: number, barKey: readonly KeyCentre[] = [], suggest?: Suggest): WrittenLine {
  // The right hand's keys of this chorus on the grid, the highest of keys struck together
  const starts = new Map<number, { key: PlayedKey; bar: Bar; barIndex: number }>()
  for (const key of keys) {
    if (key.start < timeline.countIn || key.hand === 'left') continue
    const at = placed(timeline, key.start, swing)
    if (!at || at.bar.chorus !== chorus) continue
    const known = starts.get(at.beat)
    if (!known || key.pitch > known.key.pitch) starts.set(at.beat, { key, bar: at.bar, barIndex: timeline.bars.indexOf(at.bar) })
  }
  // A written bar shows the last pass through it
  const lastPass = new Map<number, number>()
  for (const { bar, barIndex } of starts.values()) lastPass.set(bar.measure, Math.max(lastPass.get(bar.measure) ?? -1, barIndex))
  const line = [...starts].filter(([, { bar, barIndex }]) => lastPass.get(bar.measure) === barIndex).sort((a, b) => a[0] - b[0])

  const chorusEnd = Math.max(...timeline.bars.filter((bar) => bar.chorus === chorus && bar.measure >= 0).map((bar) => bar.start + bar.beats))
  const notes: MelodyNote[] = []
  const colors: ToneColor[] = []
  const long: boolean[] = [] // long outside notes on strong beats never become approach tones
  line.forEach(([start, { key, bar }], index) => {
    const up = key.end ?? now
    const end = Math.min(placed(timeline, up, swing)?.beat ?? up, line[index + 1]?.[0] ?? chorusEnd, chorusEnd)
    const beats = Math.max(Math.min(shortest(swing), chorusEnd - start), end - start)
    notes.push({ bar: bar.measure, at: start - bar.start, beats, pitch: key.pitch - transpose })
    long.push(longOnStrongBeat(start - bar.start, beats, bar.beats))
    const slot = chordSlotAt(timeline, start)
    const written = barKey[bar.measure]
    const inForce = written && { tonic: (written.tonic + transpose + 12) % 12, minor: written.minor }
    const next = slot ? chordAfter(timeline, slot) : null
    let color: ToneColor = slot ? toneColor(key.pitch, slot.chord, { next, key: inForce }) : 'outside'
    const suggested = slot && suggest ? suggest(bar.measure, slot.chord, next ?? null, inForce) : null
    if (suggested && (color === 'color' || color === 'outside')) color = suggested.has(((key.pitch % 12) + 12) % 12) ? 'color' : 'outside'
    colors.push(color)
  })
  // A short outside note resolved a half step onto a chord or colour tone was an approach
  for (let i = 0; i + 1 < colors.length; i++) {
    if (colors[i] === 'outside' && !long[i] && resolvesApproach(notes[i].pitch, notes[i + 1].pitch, colors[i + 1])) colors[i] = 'approach'
  }
  const counts = { ...NO_TONES }
  for (const color of colors) counts[color]++
  return { notes, colors, counts }
}
