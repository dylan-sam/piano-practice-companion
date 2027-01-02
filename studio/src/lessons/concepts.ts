// What each step of the program teaches and what it uses, read from the step itself: the
// exercise it builds, the voicings it drills, the pattern it lets you hear, the song it plays and
// how. tests/lessonOrder.test.ts walks the program in order with it, and fails when a step uses
// something no earlier step has taught (a chord played before it was drilled, a pattern played
// before it was heard, a substitution before it was shown).

import type { Chart } from '../music/chart'
import { parseChord, type Chord } from '../music/chords'
import { buildExercise, readSpec, type ExerciseSpec } from '../exercises/builder/exerciseBuilder'
import { ROUTES } from '../router'
import type { LessonStep } from './program'

/** Something a step teaches or uses, as "family:name" ("chord:min7", "voicing:rootless"). */
export type Concept = string

/** What a step teaches, and what it uses of the earlier steps. */
export interface StepConcepts { teaches: Concept[]; uses: Concept[] }

/** A step that uses something no earlier step taught. */
export interface OrderGap { step: string; week: number; concept: Concept }

/** The voicing each left-hand pattern plays: it must be drilled before the pattern is played. */
export const PATTERN_VOICING: Record<string, string> = {
  type_a_shells: 'shell', type_a_charleston: 'shell', rootless_charleston: 'rootless', rootless_held: 'rootless',
  fourths_from_ninth: 'quartal',
}

// The words of a Free Improvisation step that asks the left hand to keep the song's pattern
const KEEPS_PATTERN = /Keep the pattern in your left hand/

/**
 * The kind of chord a chord is, as the program teaches them: the triads, the 7th chords, and the
 * dominant with an altered tension (♭9, ♯9, ♭13, alt) apart. A chord that needs nothing (a bare
 * root, a power chord) gives none.
 *
 *   C -> major triad      C6, Cmaj7 -> maj7      C7 -> dom7      C7b9 -> dom7 altered      Co7 -> dim7
 */
export function chordKind(chord: Chord): string | null {
  switch (chord.quality) {
    case 'maj': return 'major triad'
    case 'min': return 'minor triad'
    case 'maj7': case 'maj6': return 'maj7'
    case 'min7': case 'min6': return 'min7'
    case 'dom7': return chord.tensions.some((t) => ['b9', '#9', 'b13', 'alt', '#5'].includes(t)) ? 'dom7 altered' : 'dom7'
    case 'minMaj7': return 'minMaj7'
    case 'half': return 'half-diminished'
    case 'dim7': case 'dim': return 'diminished'
    case 'sus7': case 'sus': case 'sus2': return 'sus'
    case 'aug': return 'augmented'
    default: return null
  }
}

/** The kinds of chord of a chart, each once. */
export function chordKinds(chart: Chart): string[] {
  const kinds = new Set<string>()
  for (const bar of chart.bars) for (const { symbol } of bar.chords) {
    const chord = symbol ? parseChord(symbol) : null
    const kind = chord && chordKind(chord)
    if (kind) kinds.add(`chord:${kind}`)
  }
  return [...kinds]
}

/** The parts of a Baroque prelude exercise: its section, figuration, mode and path. */
function preludeConcepts(spec: ExerciseSpec): Concept[] {
  return [`prelude:${spec.section}`, `texture:${spec.texture}`, ...(spec.mode === 'minor' ? ['prelude:minor'] : []),
    ...(spec.path === 'march' ? ['path:march'] : [])]
}

/** What a step's exercise, built from its settings, holds: its chords, or the prelude's parts. */
function exerciseConcepts(text: string): Concept[] {
  const spec = readSpec(text)
  if (!spec) return []
  if (spec.family === 'prelude') return preludeConcepts(spec)
  if (spec.family === 'rhythm') return [`rhythm:${spec.figure}`]
  return chordKinds(buildExercise(spec))
}

/**
 * What a step teaches and uses. `chartOf` gives the chart of a song by the title its link names.
 *
 * - A hands-together drill teaches the chords of the exercise it builds (or a prelude's parts,
 *   a rhythm's figure), and a Chord Sightreading drill its voicing.
 * - A listen step teaches the pattern it lets you hear and the substitutions it plays.
 * - A song step that plays chords in the left hand (its stage 2 or 3) uses the song's chords;
 *   stage 3 uses its pattern and the voicing the pattern is made of. Substitutions are used by
 *   any step that plays them, a prelude's parts by any step that plays one without drilling it.
 * - Improvising uses the pattern only when the left hand keeps it (the step's words say so).
 */
export function conceptsOf(step: LessonStep, chartOf: (title: string) => Chart | undefined): StepConcepts {
  const link = step.link
  if (!link) return { teaches: [], uses: [] }
  const teaching = step.kind === 'hands' || step.kind === 'listen'
  const teaches: Concept[] = []
  const uses: Concept[] = []
  const exercise = link.exercise ? exerciseConcepts(link.exercise) : []
  if (teaching) teaches.push(...exercise)
  else uses.push(...exercise.filter((concept) => !concept.startsWith('chord:')))
  if (link.route === ROUTES.chordSightreading && link.voicing) teaches.push(`voicing:${link.voicing}`)
  const subs = (link.subs ?? []).map((sub) => `sub:${sub}`)
  const pattern = link.pattern ? [`pattern:${link.pattern}`, ...(PATTERN_VOICING[link.pattern] ? [`voicing:${PATTERN_VOICING[link.pattern]}`] : [])] : []
  if (step.kind === 'listen') teaches.push(...subs, ...(link.pattern ? [`pattern:${link.pattern}`] : []))
  else uses.push(...subs)
  const chart = link.song && !link.exercise ? chartOf(link.song) : undefined
  const playsChords = link.leftHand === 'beats' || link.leftHand === 'pattern'
  if (step.kind !== 'listen' && link.leftHand === 'pattern') uses.push(...pattern)
  if (step.kind === 'improvise' && step.what.some((line) => KEEPS_PATTERN.test(line))) uses.push(...pattern)
  if (!teaching && chart && (playsChords || (step.kind === 'improvise' && step.what.some((line) => KEEPS_PATTERN.test(line))))) {
    uses.push(...chordKinds(chart))
  }
  return { teaches: [...new Set(teaches)], uses: [...new Set(uses)] }
}

/**
 * Walk the steps in the program's order, and list each use of something no earlier step (nor an
 * earlier step of the same week) has taught.
 */
export function orderGaps(weeks: readonly { week: number; steps: readonly LessonStep[] }[],
  chartOf: (title: string) => Chart | undefined): OrderGap[] {
  const taught = new Set<Concept>()
  const gaps: OrderGap[] = []
  for (const { week, steps } of weeks) {
    for (const step of steps) {
      const { teaches, uses } = conceptsOf(step, chartOf)
      for (const concept of teaches) taught.add(concept)
      for (const concept of uses) if (!taught.has(concept)) gaps.push({ step: step.id, week, concept })
    }
  }
  return gaps
}
