// The streak, kept forgiving: a day counts with one minute of practice (practiceStats.ts), and a
// day missed is kept by a streak freeze when one is held (one to start with, one more for every
// 7 days in a row, at most three; more can be bought in the studio). A streak lost is never
// lost loudly: the home screen just offers to start a new one.

import { dayBefore, keptDay, streaks } from '../library/practiceStats'
import type { PracticeLog } from '../library/practiceLog'
import { addCoins, MAX_FREEZES, type GameState } from './gameState'

// Coins for days in a row; after the last, every 50 days more give the last bonus again
export const STREAK_BONUSES: [days: number, coins: number][] = [[3, 20], [7, 50], [14, 80], [30, 150], [50, 200], [100, 400]]
const FREEZE_EVERY = 7 // days in a row that earn a freeze
const MAX_GAP = MAX_FREEZES // missed days a run of freezes can bridge

/** The days kept by freezes, as a set. */
export const frozenDays = (game: GameState): Set<string> => new Set(game.frozen)

/** Days in a row and the best run, counting the days kept by freezes. */
export function gameStreak(game: GameState, log: PracticeLog, today = new Date()): { current: number; best: number } {
  return streaks(log, today, frozenDays(game))
}

/**
 * Use freezes on the days missed just before yesterday's end: when the days missed since the
 * last day kept are no more than the freezes held, each is kept by one. Today is never frozen
 * (there is still time to practise).
 */
export function spendFreezes(game: GameState, log: PracticeLog, today = new Date()): { game: GameState; used: number } {
  const frozen = frozenDays(game)
  const missed: string[] = []
  for (let back = 1; back <= MAX_GAP + 1; back++) {
    const key = dayBefore(today, back)
    if (keptDay(log, key, frozen)) break
    missed.push(key)
  }
  const before = dayBefore(today, missed.length + 1)
  const bridges = missed.length > 0 && missed.length <= game.freezes && keptDay(log, before, frozen)
  if (!bridges) return { game, used: 0 }
  return { game: { ...game, freezes: game.freezes - missed.length, frozen: [...game.frozen, ...missed].sort().slice(-60) }, used: missed.length }
}

/** The bonuses due for the current run: [days, coins] reached and not given yet. */
function bonusesDue(game: GameState, current: number, runStart: string): [number, number][] {
  const last = STREAK_BONUSES.at(-1)!
  const due: [number, number][] = STREAK_BONUSES.filter(([days]) => days <= current)
  for (let days = last[0] + 50; days <= current; days += 50) due.push([days, last[1]])
  return due.filter(([days]) => !game.streakRewards.includes(`${runStart}:${days}`))
}

/**
 * Give what the current run has earned: the streak bonuses reached and a freeze for every 7
 * days. Returns the game and the bonuses given (days, coins) to tell the person.
 */
export function rewardStreak(game: GameState, log: PracticeLog, today = new Date()): { game: GameState; given: [number, number][]; freezes: number } {
  const { current } = gameStreak(game, log, today)
  if (!current) return { game, given: [], freezes: 0 }
  const startsBack = keptDay(log, dayBefore(today, 0), frozenDays(game)) ? current - 1 : current
  const runStart = dayBefore(today, startsBack)
  const given = bonusesDue(game, current, runStart)
  const weeks = Math.floor(current / FREEZE_EVERY)
  const freezeKeys = Array.from({ length: weeks }, (_, i) => `${runStart}:freeze${(i + 1) * FREEZE_EVERY}`)
    .filter((key) => !game.streakRewards.includes(key))
  const freezes = Math.min(freezeKeys.length, MAX_FREEZES - game.freezes)
  let next = { ...game, freezes: game.freezes + Math.max(0, freezes), streakRewards: [...game.streakRewards, ...given.map(([d]) => `${runStart}:${d}`), ...freezeKeys].slice(-80) }
  for (const [, coins] of given) next = addCoins(next, coins)
  return { game: next, given, freezes: Math.max(0, freezes) }
}
