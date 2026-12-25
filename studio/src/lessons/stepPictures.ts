// The pictures of what to do on a lesson step's page (LessonStepPage.tsx), right under its list of
// actions: the first bars of the step's song at its stage (songExcerpt.ts), of its exercise as the
// step asks to play it (both hands an octave apart, the right hand alone, or over the roots), or
// of its prelude section in the texture it is played in. They are written in the key the step is
// played in, with chord names; the theory above them is shown in that key first (stepKey).

import { buildExercise, readSpec, type ExerciseSpec } from '../exercises/builder/exerciseBuilder'
import { preludeAbc, type Texture } from '../exercises/builder/baroque'
import type { Chart } from '../music/chart'
import { ROUTES } from '../router'
import { FRAMES } from './introEndings'
import type { LessonStep } from './program'
import { exerciseAbc, excerptPicture, STAGE_OF, type Excerpt, type ExerciseHands } from './songExcerpt'

/** A picture of what to do: a staff in the step's key, its title and what it shows. */
export type StepPicture = Excerpt

/** The exercise a step plays (exerciseBuilder.ts settings), if any. */
const exerciseOf = (step: LessonStep): ExerciseSpec | null => (step.link?.exercise ? readSpec(step.link.exercise) : null)

/**
 * The key a step is played in (a pitch class): the one its link asks for, else its intro and
 * ending's song, its song's own, or its exercise's first key; C when nothing says.
 */
export function stepKey(step: LessonStep, song: Chart | null): number {
  const frame = step.link?.frame ? (FRAMES as Record<string, { key: number }>)[step.link.frame] : undefined
  return step.link?.key ?? frame?.key ?? song?.key ?? exerciseOf(step)?.key ?? 0
}

// How many bars of a prelude section a picture shows, by its texture (sixteenths take more room)
const PRELUDE_BARS: Record<Texture, number> = { block: 4, broken: 4, bach: 2, neighbour: 2, swap: 4, passing: 4, four: 4 }

/** The picture of a prelude step: its section in the texture played (block chords when the figuration or the voices are your own). */
function preludePicture(step: LessonStep, spec: ExerciseSpec): StepPicture {
  const own = step.link?.route === ROUTES.freeImprovisation ? 'voices' : step.link?.check === 'chords' && step.link.leftHand === 'beats' ? 'figuration' : null
  const texture: Texture = own ? 'block' : spec.texture
  const words = own === 'voices' ? 'The chords of the first bars, in block chords. Build your two voices on their notes, over the bass of the bottom staff.'
    : own === 'figuration' ? 'The chords of the first bars, in block chords. Break them in a pattern of your own, over the bass of the bottom staff.'
      : step.kind === 'listen' ? 'What you hear. The right hand on the top staff, the bass on the bottom staff.'
        : 'Your right hand on the top staff, the bass of your left hand on the bottom staff.'
  return {
    id: 'prelude', title: own ? 'The chords to start from' : step.kind === 'listen' ? 'The first bars you hear' : 'The first bars, as you play them', text: [words],
    abc: preludeAbc(spec.section, spec.mode, texture, { target: spec.target, path: spec.path }, spec.key, PRELUDE_BARS[texture]),
  }
}

/** How the hands play a step's exercise, by what the step checks. */
function handsOf(step: LessonStep, spec: ExerciseSpec): ExerciseHands {
  const check = step.link?.check
  if (check === 'melody') return 'right'
  if (check === 'both') return spec.family === 'line' && spec.line === 'guide2' ? 'roots' : 'guide'
  return 'octave'
}

// What an exercise's picture shows, by the hands
const HANDS_WORDS: Record<ExerciseHands, string> = {
  octave: 'Both hands play the same notes, an octave apart. The bottom staff is your left hand.',
  right: 'Play the notes on the staff with your right hand; a rest is a beat you feel but do not play.',
  roots: 'Top staff. Your right hand. Bottom staff. Your left hand, the root of each chord, struck when the chord starts.',
  guide: 'Top staff. Your right hand. Bottom staff. Your left hand, the root of each chord with the guide tone your right hand is not playing.',
}

/** The pictures of what to do for a step (none for a step with nothing to read, such as ear training). */
export function stepPictures(step: LessonStep, song: Chart | null, bars: number): StepPicture[] {
  const spec = exerciseOf(step)
  if (spec?.family === 'prelude') return [preludePicture(step, spec)]
  if (spec && step.link?.route === ROUTES.exerciseSightreading) {
    const hands = handsOf(step, spec)
    return [{ id: 'exercise', title: spec.family === 'rhythm' ? 'The rhythm to play' : 'The first bars, as you play them',
      text: [HANDS_WORDS[hands], 'The exercise goes on the same way.'], abc: exerciseAbc(buildExercise(spec), hands, bars) }]
  }
  const stage = step.kind === 'listen' ? 3 : (step.link?.leftHand ? STAGE_OF[step.link.leftHand] : undefined)
  if (song && stage && (step.kind === 'song' || step.kind === 'listen')) {
    return [excerptPicture(song, stage, step.link?.pattern, step.kind === 'listen', step.link?.key ?? song.key, bars)]
  }
  return []
}
