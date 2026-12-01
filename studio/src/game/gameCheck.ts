// Bring the game up to date with what was practised: the day's missions, streak freezes and
// bonuses, and achievements. Run when the app opens, after each write of the practice log and
// after each game event; every reward raises a toast (unless that part of the game is off).

import { loadPracticeLog, dayKey, type PracticeLog } from '../library/practiceLog'
import { daySeconds } from '../library/practiceStats'
import { loadLessonProgress } from '../lessons/useLessonProgress'
import { ACHIEVEMENTS, achievementCoins, achievementProgress, type AchievementStats } from './achievements'
import { addCoins, addEvent, gameState, showToast, updateGame, type GameEvent, type GameState } from './gameState'
import { ALL_MISSIONS_BONUS, MISSION_COINS, missionById, missionsOf, swapFor } from './missions'
import { gameStreak, rewardStreak, spendFreezes } from './streak'

export const DAILY_GIFT = 10

/** The totals the achievements are measured on. */
export function achievementStats(game: GameState, log: PracticeLog, steps: number, today = new Date()): AchievementStats {
  const sum = (pick: (day: PracticeLog[string]) => number | undefined) =>
    Object.values(log).reduce((total, day) => total + (pick(day) ?? 0), 0)
  return {
    hours: Object.keys(log).reduce((total, key) => total + daySeconds(log, key), 0) / 3600,
    bestStreak: gameStreak(game, log, today).best,
    steps,
    right: { sightreading: sum((d) => d.right.sightreading), ear: sum((d) => d.right.ear), lessons: sum((d) => d.right.lessons) },
    minutes: {
      improvisation: sum((d) => d.seconds.improvisation) / 60, play: sum((d) => d.seconds.play) / 60, ear: sum((d) => d.seconds.ear) / 60,
    },
    events: game.totals, earned: game.earned, owned: game.owned, best: game.best,
  }
}

/** Today's missions, new ones on a new day. */
function todaysMissions(game: GameState, today: string): GameState {
  if (game.missions.date === today) return game
  return { ...game, missions: { date: today, ids: missionsOf(today), done: [], swapped: false } }
}

/** Missions newly completed today, rewarded (and the bonus once all three are done). */
function completeMissions(game: GameState, log: PracticeLog, today: string): GameState {
  let next = game
  for (const id of game.missions.ids) {
    const mission = missionById(id)
    if (!mission || next.missions.done.includes(id)) continue
    if (mission.progress(log[today], next.days[today] ?? {}) < mission.target) continue
    next = addEvent(addCoins({ ...next, missions: { ...next.missions, done: [...next.missions.done, id] } }, MISSION_COINS), 'mission')
    if (next.settings.coins) showToast({ title: 'Mission complete', detail: mission.text, coins: MISSION_COINS })
    if (next.missions.ids.every((m) => next.missions.done.includes(m))) {
      next = addCoins(next, ALL_MISSIONS_BONUS)
      if (next.settings.coins) showToast({ title: 'All three missions done!', detail: 'Bonus for the day', coins: ALL_MISSIONS_BONUS })
    }
  }
  return next
}

/** Achievements newly reached, unlocked and rewarded. */
function unlockAchievements(game: GameState, log: PracticeLog, today: Date): GameState {
  const stats = achievementStats(game, log, loadLessonProgress().done.length, today)
  let next = game
  // Twice, so the legend (all the others) can follow the last of them in one check
  for (let pass = 0; pass < 2; pass++) {
    for (const a of ACHIEVEMENTS) {
      if (next.achievements[a.id] || achievementProgress(a, stats, next.achievements) < 1) continue
      next = addCoins({ ...next, achievements: { ...next.achievements, [a.id]: dayKey(today) } }, achievementCoins(a))
      if (next.settings.achievements) showToast({ title: `Achievement: ${a.title}`, detail: a.text, coins: next.settings.coins ? achievementCoins(a) : undefined, badge: a.id })
    }
  }
  return next
}

/** Bring the game up to date (see the top of this file). */
export function checkGame(now = new Date()): GameState {
  const log = loadPracticeLog()
  const today = dayKey(now)
  return updateGame((current) => {
    let game = todaysMissions(current, today)
    const freezes = spendFreezes(game, log, now)
    game = freezes.game
    if (freezes.used && game.settings.streak) {
      showToast({ title: 'Streak freeze used', detail: freezes.used > 1 ? `${freezes.used} missed days kept your streak` : 'A missed day kept your streak' })
    }
    const streak = rewardStreak(game, log, now)
    game = streak.game
    if (game.settings.streak) {
      for (const [days, coins] of streak.given) showToast({ title: `${days} days in a row!`, detail: 'Streak bonus', coins: game.settings.coins ? coins : undefined })
      if (streak.freezes) showToast({ title: 'Streak freeze earned', detail: 'A missed day will not break your streak' })
    }
    game = completeMissions(game, log, today)
    return unlockAchievements(game, log, now)
  })
}

/** Count a game event, then check the game (missions and achievements may follow). */
export function recordGame(event: GameEvent, amount = 1, now = new Date()): void {
  updateGame((game) => addEvent(game, event, amount, now))
  checkGame(now)
}

/** Keep a best score for a game when it beats the last one. */
export function recordBest(gameName: string, score: number): void {
  if (score <= (gameState().best[gameName] ?? 0)) return
  updateGame((game) => ({ ...game, best: { ...game.best, [gameName]: score } }))
  checkGame()
}

/** Collect the daily gift (once a day). */
export function collectGift(now = new Date()): void {
  const today = dayKey(now)
  if (gameState().gift === today) return
  updateGame((game) => addCoins({ ...game, gift: today }, DAILY_GIFT))
  showToast({ title: 'Daily gift', detail: 'See you tomorrow!', coins: DAILY_GIFT })
}

/** Swap one of today's missions not done yet for another (once a day). */
export function swapMission(id: string, now = new Date()): void {
  updateGame((game) => {
    const { missions } = game
    if (missions.swapped || missions.done.includes(id)) return game
    const other = swapFor(id, missions.ids, missions.date)
    return { ...game, missions: { ...missions, ids: missions.ids.map((m) => (m === id ? other : m)), swapped: true } }
  })
  checkGame(now)
}
