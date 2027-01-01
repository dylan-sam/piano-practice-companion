import type { Chart } from '../music/chart'
import { JAZZ_WALTZ, WALTZ_DOWNBEAT_BASS } from '../styles/jazzWaltz'
import { compoundStyle } from '../styles/compound'
import { headDrums } from '../styles/headDrums'
import type { StyleDefinition } from '../styles/types'
import { breathe, generateBass } from './bass'
import { generateBassPattern, type BassPatternId } from './bassPatterns'
import { generateComp, pedalChanges } from './comp'
import { generatePianoPattern, PIANO_PATTERNS, usesWalkingBass } from './pianoPatterns'
import type { PianoPattern } from './pianoPatterns'
import { PPQ, toTicks, type NoteEvent } from './events'
import { COUNT_IN_CHANNEL, DRUM_CHANNEL, generateDrums } from './drums'
import { writeMidi, type TrackSpec } from './midiWriter'
import { buildTimeline, type PracticeOptions, type Timeline } from './timeline'
import { melodyEvents } from './melody'
import { melodyInstrumentProgram } from '../audio/melodyInstrument'

// Channel layout, shared with the mixer (channel 2 is the live MIDI keyboard's piano, player.ts)
export const CHANNELS = { bass: 0, comp: 1, melody: 3, drums: DRUM_CHANNEL } as const
export type Part = keyof typeof CHANNELS

// Playback rate is set relative to this tempo, so tempo changes don't regenerate the MIDI
export const BASE_BPM = 120

export interface Arrangement {
  midi: Uint8Array
  timeline: Timeline
  pianoOnsets: number[] // the beats the band's piano (its pattern, or its comping) strikes, for the left-hand rhythm
  tracks: TrackSpec[] // the parts written in `midi`, to write a file for download (exportTrack.ts)
}

/**
 * The distinct beats some notes start on, sorted; the notes of a rolled or grace-noted chord
 * (within 0.1 beat) count once.
 *
 *   notes at ticks 0, 12, 480, 960 -> [0, 1, 2]
 */
export function attackBeats(events: readonly NoteEvent[]): number[] {
  const beats = [...new Set(events.map((event) => event.tick))].sort((a, b) => a - b).map((tick) => tick / PPQ)
  return beats.filter((beat, index) => index === 0 || beat - beats[index - 1] > 0.1)
}

// Ticks of humanizing a note may move it before its bar's start: a bar is counted from a little earlier
const BAR_EDGE = PPQ / 16

/** Use the chosen pattern as bass where appropriate and avoid doubling low figures. */
export function bassEventsForStyle(
  timeline: Timeline, style: StyleDefinition, compound: StyleDefinition,
  pattern: PianoPattern | undefined, patternEvents: NoteEvent[] | null,
): NoteEvent[] {
  if (pattern && usesWalkingBass(pattern)) {
    return patternEvents!.filter((event) => event.channel === CHANNELS.bass)
  }
  if (!pattern && style.id === 'swing') {
    // Swing chord comping walks with the scored walking bass figure; bars in a compound meter
    // (6/8, 9/8, 12/8) play the compound bass instead, whose eighths stay straight (a walking
    // line's swung approach notes would fall between them)
    const walking = PIANO_PATTERNS.find((candidate) => candidate.id === 'walking_bass')
    if (!walking) throw new Error('Swing walking bass pattern is missing')
    // Whether a tick falls in a compound bar (counted from a little before each bar's start)
    const compoundBar = (tick: number) => timeline.bars.some((bar) => bar.compound && tick >= toTicks(bar.start) - BAR_EDGE && tick < toTicks(bar.start + bar.beats) - BAR_EDGE)
    // The band's own line breathes (bass.ts breathe); a pattern the player studies stays as written
    const walked = breathe(generatePianoPattern(timeline, walking, style.swing)
      .filter((event) => event.channel === CHANNELS.bass && !compoundBar(event.tick)), timeline.slots, style.swing)
    const compoundSlots = timeline.slots.filter((slot) => slot.compound)
    return compoundSlots.length ? [...walked, ...generateBass(compoundSlots, compound.bass, style.swing)].sort((a, b) => a.tick - b.tick) : walked
  }
  if (pattern && (style.id === 'blues' || style.id === 'straight pop/rock')) return []
  // Under a Jazz Waltz piano pattern (chords on 2 and 3) the bass holds each chord's root
  if (pattern && style.id === JAZZ_WALTZ.id) return generateBass(timeline.slots, WALTZ_DOWNBEAT_BASS, style.swing)
  return generateBass(timeline.slots, style.bass, style.swing, compound.bass, style.family === 'jazz')
}

/**
 * The drum kit's tracks from its events: the drums, and the count-in on a percussion channel of
 * its own, so muting the drums in the Mixer still leaves the band counted in.
 */
export function drumTracks(style: StyleDefinition, reverb: number, events: NoteEvent[]): TrackSpec[] {
  const clicks = events.filter((event) => event.channel === COUNT_IN_CHANNEL)
  return [
    { name: 'Drums', channel: CHANNELS.drums, program: style.drums.kit, pan: 64, reverb, events: events.filter((event) => event.channel !== COUNT_IN_CHANNEL) },
    ...(clicks.length ? [{ name: 'Count-in', channel: COUNT_IN_CHANNEL, program: style.drums.kit, drums: true, pan: 64, reverb, events: clicks }] : []),
  ]
}

/**
 * Render a chart into separate bass, comp and drum MIDI tracks, plus its melody when it has one
 * (unless `parts.melody` is false: the chord screens, where the player plays over the chords).
 */
export function arrange(
  chart: Chart,
  style: StyleDefinition,
  transpose: number,
  choruses: number,
  practice: PracticeOptions = {},
  patternId: string | null = null,
  parts: { comp?: boolean; bassPatternId?: BassPatternId; melody?: boolean } = {},
): Arrangement {
  const timeline = buildTimeline(chart, transpose, choruses, practice)
  const { swing } = style
  // The same band in 6/8, for bars in a compound meter
  const compound = timeline.bars.some((b) => b.compound) ? compoundStyle(style) : style
  const selectedPattern = PIANO_PATTERNS.find((pattern) => pattern.id === patternId)
  const patternEvents = selectedPattern ? generatePianoPattern(timeline, selectedPattern, swing) : null
  const comp = parts.comp === false ? [] : selectedPattern
    ? patternEvents!.filter((event) => event.channel === CHANNELS.comp)
    : generateComp(timeline.slots, style.comp, swing, timeline.countIn, compound.comp)
  const selectedBass = parts.bassPatternId
    ? generateBassPattern(timeline, style, parts.bassPatternId) : null
  const bass = selectedBass?.events ?? bassEventsForStyle(timeline, style, compound, selectedPattern, patternEvents)
  // The room (each track's reverb send): the piano and the melody ring in it, the bass a little,
  // the drums hardly at all, so the count-in and the ride stay crisp
  const tracks: TrackSpec[] = [
    {
      name: 'Bass',
      channel: CHANNELS.bass,
      program: selectedBass?.program ?? style.bass.program,
      pan: 60,
      reverb: 30,
      events: bass,
    },
    {
      name: 'Comp',
      channel: CHANNELS.comp,
      program: style.comp.program,
      pan: 74,
      reverb: 80,
      events: comp,
      pedal: style.comp.pedal ? pedalChanges(comp, timeline.slots) : undefined,
    },
    ...drumTracks(style, 12,
      // With more than one chorus, a swing drummer keeps the head on the hi-hat and the solos on the ride
      generateDrums(timeline.bars, style.drums, swing, timeline.clicks, compound.drums, choruses > 1 ? headDrums(style) : undefined)),
    ...(chart.melody?.notes.length && parts.melody !== false ? [{
      name: 'Melody',
      channel: CHANNELS.melody,
      program: melodyInstrumentProgram(), // the instrument chosen in the Mixer
      pan: 54,
      reverb: 75,
      events: melodyEvents(chart, timeline, CHANNELS.melody, swing, transpose, practice),
    }] : []),
  ]
  return { midi: writeMidi(BASE_BPM, tracks), timeline, pianoOnsets: attackBeats(patternEvents ?? comp), tracks }
}
