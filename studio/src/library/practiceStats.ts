// The home screen's statistics, worked out from what the app keeps on this device: the practice
// log (time and answers by day and area), the items missed and got right (game/recall.ts: chords,
// melody notes, progressions, the games' items), the answers of Name the progression and the
// lessons' progress; and the skill chart beside them (skills).

import { dayKey, PRACTICE_AREAS, type PracticeArea, type PracticeLog } from './practiceLog'
import { noteName } from '../music/chords'
import { progressionName } from '../exercises/progressionNames'

const DAY_MS = 86_400_000
export const PRACTISED_SECONDS = 60 // a day counts in the streak with this much practice

/** Seconds practised on a day, all areas together. */
export const daySeconds = (log: PracticeLog, key: string): number =>
  Object.values(log[key]?.seconds ?? {}).reduce((sum, n) => sum + (n ?? 0), 0)

/** The day `back` days before `today` (local dates). */
export const dayBefore = (today: Date, back: number) => dayKey(new Date(today.getTime() - back * DAY_MS))

/** Whether a day of the log counts in the streak: practised a minute, or kept by a streak freeze. */
export const keptDay = (log: PracticeLog, key: string, frozen: ReadonlySet<string> = new Set()): boolean =>
  daySeconds(log, key) >= PRACTISED_SECONDS || frozen.has(key)

/**
 * Days in a row with practice, up to today (today not practised yet keeps yesterday's run), and
 * the longest run in the log. Days kept by a streak freeze (`frozen`, game/streak.ts) count too.
 */
export function streaks(log: PracticeLog, today = new Date(), frozen: ReadonlySet<string> = new Set()): { current: number; best: number } {
  const practised = (key: string) => keptDay(log, key, frozen)
  let current = 0
  for (let back = practised(dayKey(today)) ? 0 : 1; practised(dayBefore(today, back)); back++) current++
  let best = 0
  let run = 0
  let previous: number | null = null
  for (const key of [...new Set([...Object.keys(log), ...frozen])].filter(practised).sort()) {
    const time = new Date(`${key}T12:00:00`).getTime()
    run = previous !== null && Math.round((time - previous) / DAY_MS) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = time
  }
  return { current, best: Math.max(best, current) }
}

/** The last 7 days, oldest first: their short weekday name and minutes practised. */
export function lastWeek(log: PracticeLog, today = new Date()): { day: string; minutes: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today.getTime() - (6 - i) * DAY_MS)
    return { day: date.toLocaleDateString(undefined, { weekday: 'narrow' }), minutes: Math.round(daySeconds(log, dayKey(date)) / 60) }
  })
}

/** Minutes practised in each area over the last `days` days. */
export function minutesByArea(log: PracticeLog, days: number, today = new Date()): Record<PracticeArea, number> {
  const out = Object.fromEntries(PRACTICE_AREAS.map((area) => [area, 0])) as Record<PracticeArea, number>
  for (let back = 0; back < days; back++) {
    for (const area of PRACTICE_AREAS) out[area] += log[dayBefore(today, back)]?.seconds[area] ?? 0
  }
  for (const area of PRACTICE_AREAS) out[area] = Math.round(out[area] / 60)
  return out
}

/** Total hours practised in the log. */
export const totalHours = (log: PracticeLog): number =>
  Math.round(Object.keys(log).reduce((sum, key) => sum + daySeconds(log, key), 0) / 360) / 10

/**
 * The share right in an area over 7 days ending `endBack` days ago (0: this week, 7: the week
 * before), or null with nothing judged.
 */
export function accuracy(log: PracticeLog, area: PracticeArea, today = new Date(), endBack = 0): number | null {
  let right = 0
  let judged = 0
  for (let back = endBack; back < endBack + 7; back++) {
    const day = log[dayBefore(today, back)]
    right += day?.right[area] ?? 0
    judged += day?.judged[area] ?? 0
  }
  return judged ? right / judged : null
}

// The chord screens keep their missed chords by root and family ("1:minor": C# or Db, minor)
const FAMILY_NAMES: Record<string, string> = { major: 'major', minor: 'minor', other: 'diminished or other' }

/** The chords missed most often (by weight: recall.ts), as names ("Db minor", with a flat sign), most missed first. */
export function weakestChords(mistakes: Record<string, number>, count = 3): { name: string; misses: number }[] {
  return Object.entries(mistakes)
    .filter(([key, misses]) => /^\d+:\w+$/.test(key) && misses > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key, misses]) => {
      const [root, family] = key.split(':')
      return { name: `${noteName(Number(root), true).replace('b', '♭')} ${FAMILY_NAMES[family] ?? family}`, misses }
    })
}

interface ProgressionResult { asked: number; correct: number; confusedWith: Record<string, number> }

/**
 * The progression of Name the progression heard right least often (asked 3 times or more), and
 * the one most often chosen in its place.
 */
export function hardestProgression(results: Record<string, ProgressionResult>): { name: string; share: number; takenFor: string | null } | null {
  const asked = Object.entries(results).filter(([, r]) => r && r.asked >= 3)
  if (!asked.length) return null
  const [id, result] = asked.sort((a, b) => a[1].correct / a[1].asked - b[1].correct / b[1].asked)[0]
  const share = result.correct / result.asked
  if (share >= 1) return null
  const confused = Object.entries(result.confusedWith ?? {}).sort((a, b) => b[1] - a[1])[0]
  return { name: progressionName(id), share, takenFor: confused ? progressionName(confused[0]) : null }
}

/** A melody note's name with its octave, middle C being C4: "F#4", "Bb3" (with sharp and flat signs). */
export function noteWithOctave(pitch: number): string {
  return `${noteName(pitch % 12, ![1, 6].includes(pitch % 12)).replace('b', '♭').replace('#', '♯')}${Math.floor(pitch / 12) - 1}`
}

/** The skills of the chart, in its order round the circle. */
export const SKILLS = ['Reading', 'Chords', 'Melody notes', 'Ear', 'Improvisation', 'Lessons'] as const
export type Skill = (typeof SKILLS)[number]

/** Answers judged and right in an area over the whole log. */
function areaTotals(log: PracticeLog, area: PracticeArea): { right: number; judged: number } {
  let right = 0
  let judged = 0
  for (const day of Object.values(log)) {
    right += day.right[area] ?? 0
    judged += day.judged[area] ?? 0
  }
  return { right, judged }
}

/**
 * A skill from answers: the share right (to the power 1.5, so a low share counts for less) times
 * the experience, which grows with the number of answers (63% of the way after 150), 0 to 100.
 */
export function skillScore(right: number, judged: number): number {
  if (!judged) return 0
  return Math.round(100 * (right / judged) ** 1.5 * (1 - Math.exp(-judged / 150)))
}

/**
 * The skills now, 0 to 100 each: reading (Sightreading's answers), chords and melody notes (each
 * chord and note played right or missed, recall.ts), the ear (ear training's answers),
 * improvisation (the notes inside the harmony) and lessons (steps done, 63% of the way after 40).
 */
export function skillsNow(log: PracticeLog, recall: { chords: { right: number; judged: number }; notes: { right: number; judged: number } },
  lessonSteps: number): Record<Skill, number> {
  const area = (name: PracticeArea) => {
    const { right, judged } = areaTotals(log, name)
    return skillScore(right, judged)
  }
  return {
    Reading: area('sightreading'),
    Chords: skillScore(recall.chords.right, recall.chords.judged),
    'Melody notes': skillScore(recall.notes.right, recall.notes.judged),
    Ear: area('ear'),
    Improvisation: area('improvisation'),
    Lessons: Math.round(100 * (1 - Math.exp(-lessonSteps / 40))),
  }
}

/** The skills shown: the best each has reached (a skill never shrinks), with the skills now. */
export function keptSkills(best: Partial<Record<Skill, number>>, now: Record<Skill, number>): Record<Skill, number> {
  return Object.fromEntries(SKILLS.map((skill) => [skill, Math.max(best[skill] ?? 0, now[skill])])) as Record<Skill, number>
}
