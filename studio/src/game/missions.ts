// The three daily missions: one about time, one about right answers and one that sends the
// person somewhere else in the app, picked from the day's date (the same three all day). Each is
// measured from the practice log and the game events of the day, so practice done before the
// home screen is opened counts too. One mission a day can be swapped for another.

import type { PracticeDay } from '../library/practiceLog'
import type { GameEvent } from './gameState'

export const MISSION_COINS = 15
export const ALL_MISSIONS_BONUS = 25

type Kind = 'time' | 'answers' | 'variety'

export interface Mission {
  id: string
  kind: Kind
  text: string
  target: number
  /** How far the day has got, in the mission's unit. */
  progress: (day: PracticeDay | undefined, events: Partial<Record<GameEvent, number>>) => number
}

/** Seconds in some areas of a day, in minutes. */
const minutes = (day: PracticeDay | undefined, areas?: (keyof PracticeDay['seconds'])[]) =>
  Math.floor(Object.entries(day?.seconds ?? {}).filter(([area]) => !areas || areas.includes(area as never))
    .reduce((sum, [, n]) => sum + (n ?? 0), 0) / 60)

/** Right answers in some areas of a day (all areas when none are given). */
const right = (day: PracticeDay | undefined, areas?: (keyof PracticeDay['right'])[]) =>
  Object.entries(day?.right ?? {}).filter(([area]) => !areas || areas.includes(area as never))
    .reduce((sum, [, n]) => sum + (n ?? 0), 0)

export const MISSIONS: Mission[] = [
  { id: 'minutes10', kind: 'time', text: 'Practise for 10 minutes', target: 10, progress: (d) => minutes(d) },
  { id: 'minutes20', kind: 'time', text: 'Practise for 20 minutes', target: 20, progress: (d) => minutes(d) },
  { id: 'lessons10', kind: 'time', text: 'Spend 10 minutes on lesson steps', target: 10, progress: (d) => minutes(d, ['lessons']) },
  { id: 'right30', kind: 'answers', text: 'Get 30 answers right', target: 30, progress: (d) => right(d) },
  { id: 'right60', kind: 'answers', text: 'Get 60 answers right', target: 60, progress: (d) => right(d) },
  { id: 'reading25', kind: 'answers', text: 'Play 25 chords or notes right in Sightreading', target: 25, progress: (d) => right(d, ['sightreading', 'lessons']) },
  { id: 'ear10', kind: 'answers', text: 'Get 10 answers right in Ear Training', target: 10, progress: (d) => right(d, ['ear']) },
  { id: 'perfect20', kind: 'answers', text: 'Land 20 Perfect hits', target: 20, progress: (_, e) => e.perfect ?? 0 },
  { id: 'invaders15', kind: 'answers', text: 'Shoot down 15 invaders', target: 15, progress: (_, e) => e.invadersHit ?? 0 },
  { id: 'survival30', kind: 'answers', text: 'Destroy 30 enemies in Survival', target: 30, progress: (_, e) => e.survivalKill ?? 0 },
  { id: 'combo3', kind: 'answers', text: 'Set off 3 progression combos in Survival', target: 3, progress: (_, e) => e.combo ?? 0 },
  { id: 'step', kind: 'variety', text: 'Finish a lesson step', target: 1, progress: (_, e) => e.lessonStep ?? 0 },
  { id: 'improvise5', kind: 'variety', text: 'Improvise for 5 minutes', target: 5, progress: (d) => minutes(d, ['improvisation']) },
  { id: 'play5', kind: 'variety', text: 'Play along with the band for 5 minutes', target: 5, progress: (d) => minutes(d, ['play']) },
  { id: 'ear5', kind: 'variety', text: 'Train your ear for 5 minutes', target: 5, progress: (d) => minutes(d, ['ear']) },
  { id: 'invaders2', kind: 'variety', text: 'Clear 2 waves of Invaders', target: 2, progress: (_, e) => e.invadersWave ?? 0 },
  { id: 'runner1', kind: 'variety', text: 'Finish a Runner run', target: 1, progress: (_, e) => e.runnerRun ?? 0 },
  { id: 'survival1', kind: 'variety', text: 'Survive a minute in Survival', target: 1, progress: (_, e) => e.survivalRun ?? 0 },
  { id: 'falling1', kind: 'variety', text: 'Play a piece to the end with falling notes', target: 1, progress: (_, e) => e.fallingRun ?? 0 },
]

const KINDS: Kind[] = ['time', 'answers', 'variety']

/** A mission by id (undefined for one no longer offered). */
export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id)

/** A number from a text (FNV-1a), the same on every device. */
function hash(text: string): number {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return h
}

/** The day's three missions: one of each kind, chosen by the date. */
export function missionsOf(date: string): string[] {
  return KINDS.map((kind) => {
    const pool = MISSIONS.filter((m) => m.kind === kind)
    return pool[hash(`${date}:${kind}`) % pool.length].id
  })
}

/** Another mission of the same kind as `id`, not among `today`, for the day's one swap. */
export function swapFor(id: string, today: string[], date: string): string {
  const kind = missionById(id)?.kind ?? 'variety'
  const pool = MISSIONS.filter((m) => m.kind === kind && !today.includes(m.id))
  return pool.length ? pool[hash(`${date}:swap`) % pool.length].id : id
}
