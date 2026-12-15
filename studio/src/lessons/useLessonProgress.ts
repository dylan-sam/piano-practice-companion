// Progress through the Lessons tab, kept on this device: the steps marked done, the boxes ticked
// in self-checks, and the recording kept for each step that asks for one (its take's id in the
// recordings, library/recordings.ts). Progress only suggests the next step; nothing is ever locked.

import { useCallback, useState } from 'react'
import { loadJson, saveJson } from '../library/storage'
import type { LessonStep } from './program'

export interface LessonProgress {
  done: string[] // ids of the steps marked done
  ticked: Record<string, number[]> // a self-check step's ticked boxes, by step id
  kept?: Record<string, string> // the recording kept for a step (by step id), as a take's id
}

const KEY = 'eartraining:lessons:progress'
const EMPTY: LessonProgress = { done: [], ticked: {} }

/** Whether a stored value is lesson progress. */
export function isLessonProgress(value: unknown): value is LessonProgress {
  const v = value as Partial<LessonProgress> | null
  return !!v && Array.isArray(v.done) && v.done.every((id) => typeof id === 'string') && !!v.ticked &&
    typeof v.ticked === 'object' && Object.values(v.ticked).every((boxes) => Array.isArray(boxes) && boxes.every(Number.isInteger)) &&
    (v.kept === undefined || (!!v.kept && typeof v.kept === 'object' && Object.values(v.kept).every((id) => typeof id === 'string')))
}

/** The progress kept on this device. */
export const loadLessonProgress = (): LessonProgress => loadJson(KEY, EMPTY, isLessonProgress)

/** Mark a step done from another screen (its target was reached), keeping the rest of the progress. */
export function markStepDone(id: string): void {
  const progress = loadLessonProgress()
  if (progress.done.includes(id)) return
  saveJson(KEY, { ...progress, done: [...progress.done, id] })
  void stepFinished()
}

/** Count a step finished for the game's missions and achievements (loaded when first needed). */
async function stepFinished(): Promise<void> {
  const { recordGame } = await import('../game/gameCheck')
  recordGame('lessonStep')
}

/** The first step not done yet, in the program's order (the suggestion), or null when all are done. */
export function nextStep(steps: readonly LessonStep[], progress: LessonProgress): LessonStep | null {
  return steps.find((item) => !progress.done.includes(item.id)) ?? null
}

const LAST_KEY = 'eartraining:lessons:last' // the step whose page was open last, for this visit

/** Note the step whose page is open, so the Lessons tab can show it again (kept for the visit). */
export function rememberStep(id: string): void {
  try { sessionStorage.setItem(LAST_KEY, id) } catch { /* not kept: the Lessons tab opens as it was */ }
}

/** The step whose page was open last, forgotten once read (null when none). */
export function takeRememberedStep(): string | null {
  try {
    const id = sessionStorage.getItem(LAST_KEY)
    sessionStorage.removeItem(LAST_KEY)
    return id
  } catch {
    return null
  }
}

/** The progress kept on this device, with ways to mark a step done and tick a box. */
export function useLessonProgress() {
  const [progress, setProgress] = useState<LessonProgress>(loadLessonProgress)

  /** Change the progress and keep it. */
  const update = useCallback((change: (current: LessonProgress) => LessonProgress) => {
    setProgress((current) => {
      const next = change(current)
      saveJson(KEY, next)
      return next
    })
  }, [])

  /** Mark a step done, or not done any more (a step newly done counts for the game). */
  const toggleDone = useCallback((id: string) => {
    if (!loadLessonProgress().done.includes(id)) void stepFinished()
    update((current) => ({
      ...current, done: current.done.includes(id) ? current.done.filter((item) => item !== id) : [...current.done, id],
    }))
  }, [update])

  /** Mark a step done (or not) by hand. */
  const markDone = useCallback((id: string) => toggleDone(id), [toggleDone])

  /** Tick or untick a box of a self-check. */
  const toggleTick = useCallback((id: string, box: number) => update((current) => {
    const boxes = current.ticked[id] ?? []
    return { ...current, ticked: { ...current.ticked, [id]: boxes.includes(box) ? boxes.filter((b) => b !== box) : [...boxes, box] } }
  }), [update])

  /** Keep a take as a step's recording, or keep none (null). */
  const keepRecording = useCallback((id: string, recording: string | null) => update((current) => {
    const kept = { ...current.kept }
    if (recording) kept[id] = recording
    else delete kept[id]
    return { ...current, kept }
  }), [update])

  /** Forget all progress. */
  const reset = useCallback(() => update(() => EMPTY), [update])

  return { progress, toggleDone, markDone, toggleTick, keepRecording, reset }
}
