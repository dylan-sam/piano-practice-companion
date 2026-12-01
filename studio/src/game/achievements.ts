// The achievements: milestones of real practice, each with a medal (badgeArt.ts) and a few coins.
// Each is a number to reach, worked out from what the app keeps (the practice log, the lesson
// progress and the game), so its progress bar can be drawn while it is still locked.

import type { BadgeIcon, BadgeTier } from './badgeArt'
import type { GameEvent } from './gameState'

/** What the achievements are measured on. */
export interface AchievementStats {
  hours: number // practised in all
  bestStreak: number
  steps: number // lesson steps done
  right: Record<'sightreading' | 'ear' | 'lessons', number> // right answers in all
  minutes: Record<'improvisation' | 'play' | 'ear', number> // minutes in all
  events: Partial<Record<GameEvent, number>>
  earned: number // coins earned in all
  owned: string[] // studio items bought
  best: Record<string, number> // best scores by game
}

export interface Achievement {
  id: string
  title: string
  text: string
  icon: BadgeIcon
  tier: BadgeTier
  goal: number
  value: (stats: AchievementStats) => number
}

const COINS: Record<BadgeTier, number> = { bronze: 20, silver: 50, gold: 100 }

/** The coins an achievement gives. */
export const achievementCoins = (a: Achievement): number => COINS[a.tier]

const event = (name: GameEvent) => (s: AchievementStats) => s.events[name] ?? 0
const readingRight = (s: AchievementStats) => s.right.sightreading + s.right.lessons

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-notes', title: 'First notes', text: 'Practise for the first time', icon: 'note', tier: 'bronze', goal: 1, value: (s) => (s.hours > 0 ? 1 : 0) },
  { id: 'hour', title: 'Warming up', text: 'Practise 1 hour in all', icon: 'clock', tier: 'bronze', goal: 1, value: (s) => s.hours },
  { id: 'ten-hours', title: 'Dedicated', text: 'Practise 10 hours in all', icon: 'clock', tier: 'silver', goal: 10, value: (s) => s.hours },
  { id: 'fifty-hours', title: 'Woodshedder', text: 'Practise 50 hours in all', icon: 'clock', tier: 'gold', goal: 50, value: (s) => s.hours },
  { id: 'streak3', title: 'On a roll', text: 'Practise 3 days in a row', icon: 'flame', tier: 'bronze', goal: 3, value: (s) => s.bestStreak },
  { id: 'streak7', title: 'A week of jazz', text: 'Practise 7 days in a row', icon: 'flame', tier: 'silver', goal: 7, value: (s) => s.bestStreak },
  { id: 'streak30', title: 'A month of jazz', text: 'Practise 30 days in a row', icon: 'flame', tier: 'gold', goal: 30, value: (s) => s.bestStreak },
  { id: 'step1', title: 'First lesson', text: 'Finish a lesson step', icon: 'book', tier: 'bronze', goal: 1, value: (s) => s.steps },
  { id: 'steps25', title: 'Student', text: 'Finish 25 lesson steps', icon: 'book', tier: 'silver', goal: 25, value: (s) => s.steps },
  { id: 'steps100', title: 'Scholar', text: 'Finish 100 lesson steps', icon: 'book', tier: 'gold', goal: 100, value: (s) => s.steps },
  { id: 'read100', title: 'Sharp eyes', text: 'Play 100 chords or notes right while sightreading', icon: 'eye', tier: 'bronze', goal: 100, value: readingRight },
  { id: 'read1000', title: 'Sightreader', text: 'Play 1,000 chords or notes right while sightreading', icon: 'eye', tier: 'silver', goal: 1000, value: readingRight },
  { id: 'read10000', title: 'Eagle eyes', text: 'Play 10,000 chords or notes right while sightreading', icon: 'eye', tier: 'gold', goal: 10000, value: readingRight },
  { id: 'ear50', title: 'Good ears', text: 'Get 50 answers right in Ear Training', icon: 'ear', tier: 'bronze', goal: 50, value: (s) => s.right.ear },
  { id: 'ear500', title: 'Golden ears', text: 'Get 500 answers right in Ear Training', icon: 'ear', tier: 'gold', goal: 500, value: (s) => s.right.ear },
  { id: 'improvise30', title: 'Free spirit', text: 'Improvise for 30 minutes in all', icon: 'sax', tier: 'silver', goal: 30, value: (s) => s.minutes.improvisation },
  { id: 'band120', title: 'Band member', text: 'Play along with the band for 2 hours in all', icon: 'drum', tier: 'silver', goal: 120, value: (s) => s.minutes.play },
  { id: 'missions1', title: 'Mission accomplished', text: 'Complete a daily mission', icon: 'check', tier: 'bronze', goal: 1, value: event('mission') },
  { id: 'missions50', title: 'Reliable', text: 'Complete 50 daily missions', icon: 'target', tier: 'gold', goal: 50, value: event('mission') },
  { id: 'coins1000', title: 'Saving up', text: 'Earn 1,000 coins', icon: 'coin', tier: 'silver', goal: 1000, value: (s) => s.earned },
  { id: 'decorator', title: 'Interior designer', text: 'Buy 5 things for your studio', icon: 'house', tier: 'bronze', goal: 5, value: (s) => s.owned.length },
  { id: 'full-band', title: 'Full band', text: 'Bring a bassist, a drummer and a sax player to your studio', icon: 'band', tier: 'gold', goal: 3,
    value: (s) => ['char-bass', 'char-drums', 'char-sax'].filter((id) => s.owned.includes(id)).length },
  { id: 'perfect100', title: 'Right on time', text: 'Land 100 Perfect hits', icon: 'star', tier: 'silver', goal: 100, value: event('perfect') },
  { id: 'falling10', title: 'Note rain', text: 'Play 10 pieces to the end with falling notes', icon: 'rain', tier: 'silver', goal: 10, value: event('fallingRun') },
  { id: 'invaders5', title: 'Space cadet', text: 'Reach wave 5 in Interval & Chord Invaders', icon: 'alien', tier: 'silver', goal: 5, value: (s) => s.best.invaders ?? 0 },
  { id: 'runner-clean', title: 'Clean run', text: 'Finish a Runner run without a miss', icon: 'runner', tier: 'silver', goal: 1, value: event('runnerClean') },
  { id: 'invaders10', title: 'Defender', text: 'Reach wave 10 in Interval & Chord Invaders', icon: 'alien', tier: 'gold', goal: 10, value: (s) => s.best.invaders ?? 0 },
  { id: 'invaders-score', title: 'High score', text: 'Score 5,000 points in Interval & Chord Invaders', icon: 'target', tier: 'silver', goal: 5000, value: (s) => s.best.invadersScore ?? 0 },
  { id: 'runner10', title: 'Marathon runner', text: 'Finish 10 Runner runs', icon: 'runner', tier: 'silver', goal: 10, value: event('runnerRun') },
  { id: 'perfect1000', title: 'Metronome', text: 'Land 1,000 Perfect hits', icon: 'star', tier: 'gold', goal: 1000, value: event('perfect') },
  { id: 'combo10', title: 'Round the cycle', text: 'Set off 10 progression combos in Survival', icon: 'chord', tier: 'silver', goal: 10, value: event('combo') },
  { id: 'hunter', title: 'Monster hunter', text: 'Destroy 500 enemies in Survival', icon: 'flame', tier: 'silver', goal: 500, value: event('survivalKill') },
  { id: 'survivor', title: 'Survivor', text: 'Survive 5 minutes in Survival', icon: 'shield', tier: 'gold', goal: 300, value: (s) => s.best.survival ?? 0 },
  { id: 'survival-win', title: 'Ten minutes', text: 'Survive all ten minutes of Survival', icon: 'crown', tier: 'gold', goal: 600, value: (s) => s.best.survival ?? 0 },
  { id: 'all', title: 'Jazz legend', text: 'Unlock every other achievement', icon: 'crown', tier: 'gold', goal: 0, value: () => 0 }, // goal set below
]

// The last achievement asks for all the others
const legend = ACHIEVEMENTS.at(-1)!
legend.goal = ACHIEVEMENTS.length - 1

/** How far an achievement is, from 0 to 1 (the legend counts the others unlocked). */
export function achievementProgress(a: Achievement, stats: AchievementStats, unlocked: Record<string, string>): number {
  const value = a === legend ? Object.keys(unlocked).filter((id) => id !== legend.id).length : a.value(stats)
  return Math.min(1, value / a.goal)
}
