// The lead sheet of a lesson step's song, for the picture of its first bars on the step's page
// (songExcerpt.ts): the bundled lead sheets are loaded once, the first time a song step is opened.

import { useEffect, useState } from 'react'
import { loadBundledLeadSheets } from '../library/bundled'
import type { Chart } from '../music/chart'
import type { Tune } from '../music/songs'
import { findByTitle } from './lessonLink'
import type { LessonStep } from './program'

let leadSheets: Promise<Tune[]> | null = null

/** The step's song, when the step plays a song at a stage or listens to its pattern, once loaded. */
export function useStepSong(step: LessonStep | undefined): Chart | null {
  const title = step && (step.kind === 'song' || step.kind === 'listen') ? step.link?.song : undefined
  const [loaded, setLoaded] = useState<{ title: string; chart: Chart | null } | null>(null)
  useEffect(() => {
    if (!title) return
    let live = true
    leadSheets ??= loadBundledLeadSheets()
    void leadSheets.then((tunes) => {
      if (live) setLoaded({ title, chart: findByTitle(tunes, title)?.chart ?? null })
    })
    return () => { live = false }
  }, [title])
  return title && loaded?.title === title ? loaded.chart : null
}
