// The mistakes of Survival and Interval & Chord Invaders: their items (a chord, a scale, an interval,
// a Roman numeral) answered right or wrong, kept by recall.ts with the other exercises' items. The
// home screen's "To work on" shows the worst ones, and each game's "Focus on my mistakes" setting
// brings them back more often (recall.ts focusPick: drawn by weight, resting after three right
// answers in a row, not asked again just after).

import { focusPick as recallPick, recallCounts, recordRecall, worstItems } from './recall'

export type MistakeGame = 'survival' | 'invaders'

/** An item missed: an invader answered wrong, an enemy that reached you. */
export const recordMiss = (game: MistakeGame, item: string): void => recordRecall(game, item, false)

/** An item right: an invader answered right, an enemy beaten in time. */
export const recordRight = (game: MistakeGame, item: string): void => recordRecall(game, item, true)

/** The items missed most (not resting), most missed first. */
export function worstMistakes(game: MistakeGame, count = 3): { item: string; misses: number }[] {
  return worstItems(game, count).map(({ item, recall }) => ({ item, misses: recall.misses }))
}

/** How many items of a game are to work on now, and how many rest. */
export const mistakeCounts = (game: MistakeGame) => recallCounts(game)

/**
 * With the focus on, an item from the mistakes the game's settings allow, picked by recall.ts (more
 * than half the time, the most missed more often but not always); null otherwise, and the game
 * picks as usual.
 */
export const focusPick = (game: MistakeGame, allowed: (item: string) => boolean, random: () => number = Math.random): string | null =>
  recallPick(game, allowed, random)
