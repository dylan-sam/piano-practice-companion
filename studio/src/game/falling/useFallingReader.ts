// The falling-notes reader of a melody sightreader (Lead Sheet, Exercises and Lick Sightreading):
// whether it can show what is checked, whether it is on (Display), and the notes and bars it
// draws from the arrangement, with the chord changes playing (or the one about to play).

import { useCallback, useMemo, type RefObject } from 'react'
import type { Player } from '../../audio/player'
import { BASE_BPM } from '../../engine/arrange'
import type { MelodyOccurrence } from '../../engine/melody'
import type { Timeline } from '../../engine/timeline'
import type { Chord } from '../../music/chords'
import { checkMode, leftHandStage, type ReadingSettings } from '../../exercises/useMelodyJudging'
import { useDisplay } from '../../ui/display'
import { chordChanges, fallingNotes, fallingUnavailable, type FallingNote } from './fallingNotes'

export interface FallingReader {
  unavailable: string | null // why the falling notes cannot be shown (Display says so)
  on: boolean // shown instead of the sheet
  notes: FallingNote[]
  bars: number[] // the beats where bars start
  chords: { at: number; chord: Chord }[] // where the chord changes, and to what
  beat: () => number // the band's heard beat
}

/**
 * The falling notes of a screen: `melody` and `timeline` are the arrangement's (playing, or about
 * to play), `pattern` and `swing` the band's piano pattern and swing (for a left hand at stage 3).
 */
export function useFallingReader(settings: ReadingSettings, melody: readonly MelodyOccurrence[], timeline: Timeline | null,
  pattern: string | null, swing: number, playerRef: RefObject<Player | null>): FallingReader {
  const display = useDisplay()
  const check = checkMode(settings)
  const stage = leftHandStage(settings)
  const unavailable = fallingUnavailable(check, stage)
  const on = display.fallingNotes && !unavailable
  const notes = useMemo(() => (on ? fallingNotes(melody, check, stage, timeline, pattern, swing) : []),
    [on, melody, check, stage, timeline, pattern, swing])
  const bars = useMemo(() => timeline?.bars.map((bar) => bar.start) ?? [], [timeline])
  const chords = useMemo(() => (timeline ? chordChanges(timeline) : []), [timeline])
  const beat = useCallback(() => (playerRef.current?.heardPosition ?? 0) * BASE_BPM / 60, [playerRef])
  return { unavailable, on, notes, bars, chords, beat }
}
