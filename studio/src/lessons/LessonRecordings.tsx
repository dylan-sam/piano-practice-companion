// The recordings of a lesson step's page (LessonStepPage.tsx). A step that asks for a recording
// lists the takes made on its screen (the Rec button, library/recordings.ts), the takes of its
// song first, and keeps the one chosen as the step's own (lesson progress, `kept`). A step that
// compares sets the takes kept on earlier steps beside it, each with Listen, or says which step
// has none kept yet, with a way to open it.

import { useEffect, useState } from 'react'
import { listRecordings, type Recording } from '../library/recordings'
import { lessonStepPath, navigate } from '../router'
import { TakeListen, TakeListenState } from '../ui/TakeListen'
import { clock, useListening } from '../ui/useTakeListening'
import { ALL_STEPS, placeOf, type LessonStep } from './program'

const SHOWN = 8 // the takes listed to choose from, newest first

/** A take's date and length, as the list shows them. */
const when = (recording: Recording) =>
  `${new Date(recording.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · ${clock(recording.seconds)}`

/** Where a step is in the program, as a reader names it: "Week 11, Record a blues". */
function stepName(id: string): string {
  const step = ALL_STEPS.find((item) => item.id === id)
  const place = step ? placeOf(step) : null
  return step ? `${place ? `Week ${place.week}, ` : ''}${step.title}` : id
}

/** The takes to choose from for a step: those of its song first (all takes when it has none), newest first. */
function takesFor(step: LessonStep, recordings: readonly Recording[]): Recording[] {
  const song = step.link?.song
  const own = song ? recordings.filter((recording) => recording.song === song) : []
  return (own.length ? own : recordings).slice(0, SHOWN)
}

/** The step's recording to keep, and the kept recordings of the steps it compares with. */
export function LessonRecordings({ step, kept, onKeep }: { step: LessonStep; kept: Record<string, string>; onKeep: (id: string, recording: string | null) => void }) {
  const [recordings, setRecordings] = useState<Recording[] | null>(null)
  const listening = useListening()
  const { bind, ended } = listening
  // The takes are read once the page opens (it opens again on coming back from the screen)
  useEffect(() => {
    let live = true
    void listRecordings().then((list) => { if (live) setRecordings(list) }).catch(() => { if (live) setRecordings([]) })
    return () => { live = false }
  }, [])
  if (!step.record && !step.compare?.length) return null
  if (!recordings) return null

  /** A take with its Listen button. */
  const take = (recording: Recording) => (
    <span className="recording-row">
      <span className="recording-name"><span>{recording.name}</span><small>{when(recording)}</small></span>
      <TakeListen recording={recording} listening={listening} />
    </span>
  )
  const ownId = kept[step.id]
  const own = recordings.find((recording) => recording.id === ownId)
  const choices = takesFor(step, recordings)
  return (
    <section className="lesson-panel lesson-recordings" aria-labelledby="lesson-recordings">
      <audio ref={bind} onEnded={ended} hidden />
      <h2 id="lesson-recordings">{step.record ? 'Your recording' : 'Compare your recordings'}</h2>
      {step.record && <>
        {choices.length === 0
          ? <p>No take yet. Press <b>Understood, start</b>, then <b>Rec</b> in the screen's bar; your takes appear here.</p>
          : <>
            <p>Choose the take to keep as this step's recording: later lessons compare with it.</p>
            <ul className="lesson-takes" aria-label="Takes to keep">
              {choices.map((recording) => (
                <li key={recording.id}>
                  <label className="lesson-take-keep">
                    <input type="radio" name={`keep-${step.id}`} checked={ownId === recording.id} onChange={() => onKeep(step.id, recording.id)} />
                    <span className="visually-hidden">Keep {recording.name}</span>
                  </label>
                  {take(recording)}
                  <TakeListenState recording={recording} listening={listening} />
                </li>
              ))}
            </ul>
            {ownId && !own && <p className="sight-hint">The take kept for this step was deleted: choose another.</p>}
            {own && <button className="chip" onClick={() => onKeep(step.id, null)}>Keep none</button>}
          </>}
      </>}
      {!!step.compare?.length && <>
        {step.record && <h3>Compare with</h3>}
        <ul className="lesson-takes" aria-label="Recordings to compare with">
          {step.compare.map((id) => {
            const earlier = recordings.find((recording) => recording.id === kept[id])
            return (
              <li key={id}>
                <span className="lesson-take-step">{stepName(id)}</span>
                {earlier
                  ? <>{take(earlier)}<TakeListenState recording={earlier} listening={listening} /></>
                  : <span className="sight-hint">
                    No recording kept for this step yet.{' '}
                    <button className="chip" onClick={() => navigate(lessonStepPath(id))}>Open that step</button>
                  </span>}
              </li>
            )
          })}
        </ul>
      </>}
    </section>
  )
}
