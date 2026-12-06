// Adapt the tempo (Practice > Adapt the tempo, on the screens that judge a MIDI keyboard): at the
// end of each chorus the tempo goes up a little when it was played well, and down when it was hard.
// The rule is PianoTeacher's adaptive tempo (https://github.com/raxp122/PianoTeacher, MIT License,
// Copyright (c) 2026 raxp122): 92% right or more speeds up by 5%, under 70% slows down by 5%.

import { useEffect, useRef } from 'react'

const SPEED_UP_FROM = 0.92 // a share of right answers in a chorus
const SLOW_DOWN_UNDER = 0.7
const STEP = 0.05 // of the tempo
const MIN_JUDGED = 4 // a chorus with fewer chords and notes judged changes nothing

/** Right answers and all those judged, counted since the play-through started. */
export interface Answers { right: number; judged: number }
export const NO_ANSWERS: Answers = { right: 0, judged: 0 }

/**
 * The tempo after a chorus with `right` of `judged` answers right: 5% faster (92% right or more),
 * 5% slower (under 70%) or the same, by 2 bpm at least, within `range`.
 *
 *   adaptedBpm(120, 19, 20, [40, 300]) -> 126   adaptedBpm(120, 10, 20, [40, 300]) -> 114
 */
export function adaptedBpm(bpm: number, right: number, judged: number, range: [number, number]): number {
  if (judged < MIN_JUDGED) return bpm
  const share = right / judged
  const direction = share >= SPEED_UP_FROM ? 1 : share < SLOW_DOWN_UNDER ? -1 : 0
  if (!direction) return bpm
  const step = Math.max(2, Math.round(bpm * STEP))
  return Math.max(range[0], Math.min(range[1], bpm + direction * step))
}

/**
 * While `on` and playing, set a new tempo when a chorus ends (`chorus` grows), from the answers of
 * that chorus (`answers` counts them since the start). After a pause, counting starts again at the
 * next chorus.
 */
export function useAdaptiveTempo({ on, playing, chorus, answers, bpm, setBpm, range }: {
  on: boolean
  playing: boolean
  chorus: number
  answers: Answers
  bpm: number
  setBpm: (bpm: number) => void
  range: [number, number]
}): void {
  // The chorus last seen while playing and the answers when it started (null: not playing then)
  const seen = useRef<{ chorus: number; at: Answers } | null>(null)
  useEffect(() => {
    if (!playing) {
      seen.current = null // a pause or a stop: counted again from where the band starts
      return
    }
    const last = seen.current
    if (last && chorus === last.chorus) return
    seen.current = { chorus, at: answers }
    // Only a chorus played to its end counts (not the start, a restart or the first chorus heard after a pause)
    if (!on || !last || chorus < last.chorus) return
    const { at } = last
    const next = adaptedBpm(bpm, answers.right - at.right, answers.judged - at.judged, range)
    if (next !== bpm) setBpm(next)
  }, [on, playing, chorus, answers, bpm, setBpm, range])
}
