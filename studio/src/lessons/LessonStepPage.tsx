// A lesson step's page, opened by its Start button (Lessons tab, Today's lesson), in the order a
// student needs it: the music theory behind the step with staves and progressions (theory.ts),
// shown in the key the step is played in (a menu moves pictures and texts to another key); then
// what to do, a numbered list of actions with the pictures of what to play right under it
// (stepPictures.ts), advice on how to work and when it is done; what to try if you get stuck; the
// recording to keep and the earlier ones to compare with (LessonRecordings.tsx); the song's story,
// why, the song's scale ideas for an improvising step, the self-check, and the books it comes
// from. A step with no theory has no theory section. Its "Understood, start" button opens the
// exercise, set up for the step; the exercise's back button and top-bar title come back here
// (router.ts backRoute).
import { useEffect, useState } from 'react'
import { navigate, ROUTES } from '../router'
import { Wordmark } from '../ui/AppLink'
import { Icon } from '../ui/Icon'
import { noteName, prettyNoteName } from '../music/chords'
import { lessonUrl } from './lessonLink'
import { ALL_STEPS, placeOf, type LessonStep } from './program'
import { ScaleMapCard } from './ScaleMap'
import { scaleMapFor } from './scaleMaps'
import { KIND_ICONS, KIND_LABELS } from './stepKinds'
import { referencesOf, theoryFor, tipsFor } from './theory'
import { StepPictureView, TheoryCardView } from './TheoryPictures'
import { stopListening } from './listen'
import { keyText, transposeFor } from './theoryMusic'
import { rememberStep, useLessonProgress } from './useLessonProgress'
import { EXCERPT_BARS, PHONE_EXCERPT_BARS } from './songExcerpt'
import { stepKey, stepPictures } from './stepPictures'
import { useNarrowScreen } from '../ui/useNarrowScreen'
import { useStepSong } from './useStepSong'
import { LessonRecordings } from './LessonRecordings'

/** The step named by the page's address (?id=), or undefined. */
function stepOfUrl(): LessonStep | undefined {
  const id = new URLSearchParams(window.location.search).get('id')
  return ALL_STEPS.find((item) => item.id === id)
}

/** Show a step's instructions, music, and unit context before opening its exercise. */
export function LessonStepPage() {
  const step = stepOfUrl()
  const { progress, markDone, toggleTick, keepRecording } = useLessonProgress()
  // The key the theory is shown in, pictures and texts (the step's key first), with chord names or Roman numerals
  const [keyPc, setKeyPc] = useState<number | null>(null)
  const [roman, setRoman] = useState(false)
  // The step's song, for the picture of its first bars and the key of its theory
  const song = useStepSong(step)
  const narrow = useNarrowScreen()
  // The Lessons tab shows this step again when it is opened next
  useEffect(() => {
    if (step) rememberStep(step.id)
  }, [step])
  // Leaving the page stops an example playing
  useEffect(() => stopListening, [])

  if (!step) {
    return (
      <div className="app lessons">
        <header className="topbar"><Wordmark>Lessons</Wordmark><span className="topbar-spacer" /></header>
        <main className="lessons-page lesson-page">
          <h1>This step is not in the lessons</h1>
          <p><button className="button button-primary" onClick={() => navigate(ROUTES.lessons)}>Back to the lessons</button></p>
        </main>
      </div>
    )
  }

  const place = placeOf(step)
  const firstInUnit = place?.unit.weekList[0].steps[0] === step
  const lastWeek = place?.unit.weekList.at(-1)
  const lastInUnit = lastWeek?.steps.at(-1) === step
  const done = progress.done.includes(step.id)
  const ticked = progress.ticked[step.id] ?? []

  const map = step.kind === 'improvise' && step.link?.song ? scaleMapFor(step.link.song) : undefined
  const references = referencesOf(step)
  const playKey = stepKey(step, song)
  const pictureKey = keyPc ?? playKey
  const cards = theoryFor(step)
  const tips = tipsFor(step)
  const pictures = stepPictures(step, song, narrow ? PHONE_EXCERPT_BARS : EXCERPT_BARS)
  const view = { keyPc: pictureKey, transpose: transposeFor(pictureKey), roman }
  const where = place ? `Unit ${place.unit.number} · Week ${place.week}` : ''

  return (
    <div className="app lessons">
      <header className="topbar">
        <Wordmark>Lessons</Wordmark>
        <span className="topbar-spacer" />
      </header>
      <main className={`lessons-page lesson-page lesson-step-${step.kind}`}>
        <header className="lesson-page-head">
          <span className="lesson-step-icon" aria-hidden="true"><Icon name={done ? 'check' : KIND_ICONS[step.kind]} /></span>
          <div>
            <span className="lesson-kind">{where} · {KIND_LABELS[step.kind]}</span>
            <h1>{step.title}</h1>
          </div>
        </header>

        {place && firstInUnit && <section className="lesson-panel" aria-labelledby="lesson-unit-intro">
          <h2 id="lesson-unit-intro">In this unit</h2>
          <p>{place.unit.introduction}</p>
        </section>}

        {cards.length > 0 && <section className="lesson-theory" aria-labelledby="lesson-theory">
          <div className="lesson-theory-head">
            <h2 id="lesson-theory">The theory</h2>
            <label className="lesson-theory-key">
              Key
              <select className="select" value={pictureKey} onChange={(e) => setKeyPc(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, pc) => <option key={pc} value={pc}>{prettyNoteName(pc)}</option>)}
              </select>
            </label>
            <div className="lesson-theory-names" role="group" aria-label="Chords written as">
              <button className="chip" aria-pressed={!roman} onClick={() => setRoman(false)}>Chord names</button>
              <button className="chip" aria-pressed={roman} onClick={() => setRoman(true)}>Roman numerals</button>
            </div>
          </div>
          <p className="sight-hint">{pictureKey === playKey
            ? `Shown in ${prettyNoteName(playKey)}, the key of this step. Choose another key to see the same theory there.`
            : `Shown in ${prettyNoteName(pictureKey)}. This step is played in ${prettyNoteName(playKey)}.`}</p>
          {cards.map((card) => <TheoryCardView key={card.id} card={card} view={view} />)}
        </section>}

        <section className="lesson-panel" aria-labelledby="lesson-todo">
          <h2 id="lesson-todo">What to do</h2>
          <ol className="lesson-what">{step.what.map((line) => <li key={line}>{line}</li>)}</ol>
          {pictures.map((picture) => <StepPictureView key={picture.id} picture={picture} />)}
          {tips.length > 0 && <div className="lesson-tips">
            {tips.map((tip) => <div key={tip.id} className="lesson-tip">
              <h3>{tip.title}</h3>
              {tip.text.map((paragraph) => <p key={paragraph}>{keyText(paragraph, playKey)}</p>)}
            </div>)}
          </div>}
          <dl className="lesson-meta">
            <div><dt>Done when</dt><dd>{step.done}</dd></div>
            <div><dt>How long</dt><dd>{step.minutes[0]} to {step.minutes[1]} minutes</dd></div>
            {step.link?.bpm && <div><dt>Tempo</dt><dd>{step.link.bpm} BPM (start slower if you need to)</dd></div>}
            {step.link?.key !== undefined && <div><dt>Key</dt><dd>{noteName(step.link.key, true)}</dd></div>}
          </dl>
        </section>

        {step.stuck && <section className="lesson-panel" aria-labelledby="lesson-stuck">
          <h2 id="lesson-stuck">If you get stuck</h2>
          <dl className="lesson-stuck">
            {step.stuck.map(([problem, remedy]) => <div key={problem}><dt>{problem}</dt><dd>{remedy}</dd></div>)}
          </dl>
        </section>}

        <LessonRecordings step={step} kept={progress.kept ?? {}} onKeep={keepRecording} />

        {step.about && <section className="lesson-panel" aria-labelledby="lesson-about">
          <h2 id="lesson-about">About the song</h2>
          {step.about.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>}

        <section className="lesson-panel" aria-labelledby="lesson-why">
          <h2 id="lesson-why">Why</h2>
          <p>{step.why}</p>
        </section>

        {place && lastInUnit && <section className="lesson-panel" aria-labelledby="lesson-unit-recap">
          <h2 id="lesson-unit-recap">Unit recap</h2>
          <p>{place.unit.recap}</p>
        </section>}

        {map && <ScaleMapCard map={map} keyPc={step.link?.key ?? map.tonic} />}

        {step.selfCheck && <section className="lesson-panel" aria-labelledby="lesson-check">
          <h2 id="lesson-check">Check yourself</h2>
          <ul className="lesson-checks" aria-label="Self-check">
            {step.selfCheck.map((text, box) => (
              <li key={text}>
                <label><input type="checkbox" checked={ticked.includes(box)} onChange={() => toggleTick(step.id, box)} /> {text}</label>
              </li>
            ))}
          </ul>
        </section>}


        {references.length > 0 && <section className="lesson-refs" aria-labelledby="lesson-refs">
          <h2 id="lesson-refs">References</h2>
          <ul>{references.map((source) => <li key={source}>{source}</li>)}</ul>
        </section>}

        <div className="lesson-page-actions">
          {step.link && <button className="button button-primary" onClick={() => navigate(lessonUrl(step.link!))}>
            <Icon name="start" /> Understood, start
          </button>}
          <button className="chip" aria-pressed={done} onClick={() => markDone(step.id)}>{done ? 'Done' : 'Mark done'}</button>
          <button className="chip" onClick={() => navigate(ROUTES.lessons)}>Back to the lessons</button>
        </div>
      </main>
    </div>
  )
}
