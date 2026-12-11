// A screen opened from a lesson step: its song is put on the stand once the screen's songs are
// loaded, with the band the step asks for.

import { useEffect, useRef } from 'react'
import type { LessonBand } from '../exercises/useBand'
import { findByTitle, type LessonLink } from './lessonLink'

/** A song of a screen's list. */
interface Listed { id: string; source?: string; chart: { title: string } }

/**
 * Open a lesson's song once it is in `tunes` (with `open`, the screen's own way). Returns the
 * band a song takes (the step's style, pattern, key and tempo for the lesson's song, nothing for
 * another song) and whether the song is still missing from a loaded list.
 */
export function useLessonSong<T extends Listed, P = string | null>(lesson: Omit<LessonLink, 'route'> | null, tunes: readonly T[],
  open: (tune: T) => void) {
  const opened = useRef<{ lesson: Omit<LessonLink, 'route'>; id: string } | null>(null)
  const openRef = useRef(open)
  useEffect(() => { openRef.current = open }, [open])
  const preferredSource = lesson?.exercise ? 'example' : 'bundled'
  const found = lesson?.song ? findByTitle(tunes, lesson.song, (item) => item.source === preferredSource) : undefined

  useEffect(() => {
    if (!lesson || !found || opened.current?.lesson === lesson) return
    opened.current = { lesson, id: found.id }
    openRef.current(found)
  }, [found, lesson])

  /** The lesson's band for a song being opened. */
  const bandFor = (id: string): LessonBand<P> | undefined => (lesson && opened.current?.lesson === lesson && id === opened.current.id
    ? { style: lesson.style, pattern: lesson.pattern as P | undefined, key: lesson.key, bpm: lesson.bpm, subs: lesson.subs,
      choruses: lesson.choruses, keyStep: lesson.keyStep } : undefined)
  return { bandFor, missing: !!lesson?.song && tunes.length > 0 && !found ? lesson.song : null }
}
