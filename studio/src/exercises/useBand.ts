// The band of a sightreading screen: its style, pattern, key, tempo, choruses and Practice
// settings, and how a new song sets them.

import { useState } from 'react'
import type { Chart } from '../music/chart'
import type { SubstitutionId } from '../music/substitutions'
import { NO_PRACTICE, type PracticeSettings } from '../music/practice'
import { getStyle, STYLES, styleForChart } from '../styles'
import { transposeTo } from '../lessons/lessonLink'
import { STYLE_QUERY } from '../router'
import { transposeFor, type KeyChoice } from './nameProgression'

/** What a lesson step asks of the band for its song (lessonLink.ts): anything left out comes from the song. */
export interface LessonBand<P> {
  style?: string
  pattern?: P
  key?: number // pitch class of the key to play in
  bpm?: number
  subs?: SubstitutionId[] // chord substitutions, played every chorus
  choruses?: number // how many times through
  keyStep?: number // the key moving by this many semitones each time
}

/** What the band plays a song with (all but the tempo, which only changes the playback rate). */
export interface BandChoice<P> {
  styleId: string
  patternId: P
  transpose: number
  choruses: number
  practice: PracticeSettings
}

/**
 * The band's settings. `defaultPattern` gives a style's pattern (piano or bass); `bpmRange` bounds
 * the tempo a song brings.
 */
export function useBand<P>(defaultPattern: (styleId: string) => P, bpmRange: [number, number]) {
  const [styleId, setStyleId] = useState('swing')
  const [patternId, setPatternId] = useState<P>(() => defaultPattern('swing'))
  const [keyChoice, setKeyChoice] = useState<KeyChoice>('song')
  const [transpose, setTranspose] = useState(0)
  const [bpm, setBpm] = useState(100)
  const [choruses, setChoruses] = useState(1)
  const [practice, setPractice] = useState<PracticeSettings>(NO_PRACTICE)

  /** Change some of the band's choices; returns them all, for arranging at once. */
  const set = (change: Partial<BandChoice<P>>): BandChoice<P> => {
    const next = { styleId, patternId, transpose, choruses, practice, ...change }
    setStyleId(next.styleId)
    setPatternId(next.patternId)
    setTranspose(next.transpose)
    setChoruses(next.choruses)
    setPractice(next.practice)
    return next
  }

  /**
   * A song goes on the stand: its style (with that style's pattern), its tempo, the chosen key, no
   * Practice; a lesson step can ask for another style, pattern, key or tempo, substitutions, a
   * number of times through and a key moving each time.
   */
  const takeSong = (chart: Chart, lesson: LessonBand<P> = {}) => {
    // A style asked for in the address (a style saved in the Pattern Creator, SongTools.tsx) comes first
    const asked = new URLSearchParams(window.location.search).get(STYLE_QUERY)
    const known = (id: string | null | undefined): id is string => !!id && (STYLES.some((item) => item.id === id) || getStyle(id).id === id)
    const style = known(asked) ? asked : known(lesson.style) ? lesson.style : styleForChart(chart)
    set({
      styleId: style, patternId: lesson.pattern ?? defaultPattern(style),
      transpose: transposeTo(chart.key, lesson.key) ?? transposeFor(keyChoice, chart),
      ...(lesson.choruses ? { choruses: lesson.choruses } : {}),
      practice: {
        ...NO_PRACTICE,
        ...(lesson.keyStep ? { keyStep: lesson.keyStep } : {}),
        ...(lesson.subs?.length ? { subs: { ids: lesson.subs, when: { kind: 'always' as const }, seed: 1 } } : {}),
      },
    })
    setBpm(Math.max(bpmRange[0], Math.min(bpmRange[1], lesson.bpm ?? chart.bpm)))
  }

  /**
   * A style chosen before the song starts brings its own tempo; once the song plays or is paused
   * (`started`), the tempo stays as it is.
   */
  const styleTempo = (id: string, started: boolean) => {
    if (!started) setBpm(Math.max(bpmRange[0], Math.min(bpmRange[1], getStyle(id).tempo.default)))
  }

  return {
    styleId, patternId, keyChoice, setKeyChoice, transpose, setTranspose, bpm, setBpm, choruses, setChoruses,
    practice, setPractice, set, takeSong, styleTempo,
  }
}
