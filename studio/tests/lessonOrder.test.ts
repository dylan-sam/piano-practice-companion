// The program's order: no step uses what no earlier step has taught. Each step says what it
// teaches and uses through lessons/concepts.ts: the chords of the exercise a drill builds, the
// voicings drilled in Chord Sightreading, the pattern and substitutions a listen step lets you
// hear, and the chords, pattern and substitutions a song or improvising step plays.

import { describe, expect, test } from 'vitest'
import bundled from '../public/leadsheets/catalog.json'
import lessonSongs from '../public/leadsheets/lessons.json'
import bachParts from '../public/leadsheets/bach-parts.json'
import { chordKind, conceptsOf, orderGaps, type OrderGap } from '../src/lessons/concepts'
import { findByTitle } from '../src/lessons/lessonLink'
import { PROGRAM, type LessonStep } from '../src/lessons/program'
import { parseChord } from '../src/music/chords'
import type { Chart } from '../src/music/chart'

type File = { playlists: { charts: unknown[] }[] }
const songs = [lessonSongs, bundled, bachParts].flatMap((file) => (file as File).playlists.flatMap((list) => list.charts.map((chart) => ({ chart: chart as Chart }))))
const chartOf = (title: string) => findByTitle(songs, title)?.chart
const WEEKS = PROGRAM.flatMap((unit) => unit.weekList)

// The gaps the program has today, each with why it is left: a new gap fails the test, and so does
// one of these once it is closed (then take it off the list). By concept for every step, or by step.
const KNOWN: { concept: string; steps?: string[]; why: string }[] = [
  { concept: 'chord:dom7', steps: ['w2-avalon2'], why: 'Avalon\'s whole chords in week 2 come before the dominant 7th arpeggios of week 3' },
  { concept: 'chord:min7', steps: ['w2-avalon2'], why: 'Avalon\'s whole chords in week 2 come before the Dorian scale over C−7 of week 3' },
  { concept: 'chord:augmented', why: 'an augmented chord (Oh Lady Be Good, I Got Rhythm, Embraceable You) is never drilled' },
  { concept: 'chord:sus', why: 'a sus chord (Honeysuckle Rose, Embraceable You) is never drilled' },
]
const known = (gap: OrderGap) => KNOWN.some((entry) => entry.concept === gap.concept && (!entry.steps || entry.steps.includes(gap.step)))

describe('the order of the program', () => {
  test('no step uses what no earlier step has taught, beyond the gaps known', () => {
    const gaps = orderGaps(WEEKS, chartOf)
    expect(gaps.filter((gap) => !known(gap)).map((gap) => `week ${gap.week}, ${gap.step}: ${gap.concept}`)).toEqual([])
    // A known gap closed is taken off the list
    for (const entry of KNOWN) expect(gaps.some((gap) => gap.concept === entry.concept), entry.why).toBe(true)
  })

  test('every song the program plays is found, and every drill teaches something', () => {
    for (const { steps } of WEEKS) for (const step of steps) {
      if (step.link?.song && !step.link.exercise && step.link.route.includes('lead-sheets')) expect(chartOf(step.link.song), step.link.song).toBeDefined()
      if (step.kind === 'hands' && step.link) expect(conceptsOf(step, chartOf).teaches.length, step.id).toBeGreaterThan(0)
    }
  })
})

describe('what a step teaches and uses', () => {
  const kind = (symbol: string) => chordKind(parseChord(symbol)!)

  test('chords by their kind, the altered dominants apart', () => {
    expect(['C', 'C-', 'C^7', 'C6', 'C7', 'C7b9', 'C7alt', 'C-7', 'Ch7', 'Co7', 'C-^7', 'C7sus', 'C+'].map(kind)).toEqual([
      'major triad', 'minor triad', 'maj7', 'maj7', 'dom7', 'dom7 altered', 'dom7 altered', 'min7', 'half-diminished', 'diminished', 'minMaj7', 'sus', 'augmented'])
    expect(kind('C5')).toBeNull()
  })

  const step = (id: string, kind: LessonStep['kind'], link: LessonStep['link'], what: string[] = []): LessonStep =>
    ({ id, kind, title: id, what, why: '', minutes: [1, 2], done: '', link })
  const blues = chartOf('Study Blues')!

  test('a pattern played before it is heard, or a voicing before it is drilled, is a gap', () => {
    const song = step('song', 'song', { route: '/sightreading/lead-sheets', song: 'Study Blues', leftHand: 'pattern', pattern: 'rootless_charleston' })
    const heard = step('hear', 'listen', { route: '/sightreading/lead-sheets', song: 'Study Blues', pattern: 'rootless_charleston' })
    const drilled = step('drill', 'hands', { route: '/sightreading/chords', voicing: 'rootless' })
    const chords = step('chords', 'hands', { route: '/sightreading/exercises', exercise: 'line;progression=jazz blues' })
    const concepts = (gaps: OrderGap[]) => gaps.map((gap) => gap.concept)
    expect(concepts(orderGaps([{ week: 1, steps: [song, heard, drilled, chords] }], chartOf))).toEqual(
      expect.arrayContaining(['pattern:rootless_charleston', 'voicing:rootless', 'chord:dom7']))
    expect(orderGaps([{ week: 1, steps: [chords, drilled] }, { week: 2, steps: [heard, song] }], chartOf)).toEqual([])
    expect(blues).toBeDefined()
  })

  test('improvising uses the pattern only when the left hand keeps it', () => {
    const link = { route: '/improvisation/free', song: 'Study Blues', pattern: 'charleston' }
    expect(conceptsOf(step('a', 'improvise', link, ['Play the roots with your left hand.']), chartOf).uses).toEqual([])
    expect(conceptsOf(step('b', 'improvise', link, ['Keep the pattern in your left hand; go back to roots.']), chartOf).uses).toContain('pattern:charleston')
  })
})
