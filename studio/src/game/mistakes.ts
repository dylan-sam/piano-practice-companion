// The mistakes of Survival and Interval & Chord Invaders, kept on this device: how many times each
// item (a chord, a scale, an interval, a Roman numeral) was missed. A miss adds one, a right
// answer takes one off, so an item leaves the list once it is played right as often as it was
// missed. The home screen's "To work on" shows the worst ones, and each game's "Focus on my
// mistakes" setting brings them back more often.

import { loadJson, saveJson } from '../library/storage'

export type MistakeGame = 'survival' | 'invaders'
type Mistakes = Partial<Record<MistakeGame, Record<string, number>>>

const KEY = 'eartraining:game:mistakes'
// With the focus on, the share of questions taken from the mistakes (when there are some)
export const FOCUS_SHARE = 0.5

const isMistakes = (value: unknown) => !!value && typeof value === 'object' && !Array.isArray(value)

/** The misses of a game, by item. */
export function loadMistakes(game: MistakeGame): Record<string, number> {
  return loadJson<Mistakes>(KEY, {}, isMistakes)[game] ?? {}
}

/** Add `change` to an item's misses (a miss +1, a right answer -1); items at zero are dropped. */
function changeMisses(game: MistakeGame, item: string, change: number): void {
  const all = loadJson<Mistakes>(KEY, {}, isMistakes)
  const misses = { ...all[game] }
  const next = (misses[item] ?? 0) + change
  if (next > 0) misses[item] = next
  else delete misses[item]
  saveJson(KEY, { ...all, [game]: misses })
}

/** An item missed: an invader answered wrong, an enemy that reached you. */
export const recordMiss = (game: MistakeGame, item: string): void => changeMisses(game, item, 1)

/** An item right: it takes one miss off (nothing when it was never missed). */
export function recordRight(game: MistakeGame, item: string): void {
  if (loadMistakes(game)[item]) changeMisses(game, item, -1)
}

/** The items missed most, most missed first. */
export function worstMistakes(game: MistakeGame, count = 3): { item: string; misses: number }[] {
  return Object.entries(loadMistakes(game))
    .filter(([, misses]) => misses > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([item, misses]) => ({ item, misses }))
}

/**
 * With the focus on, an item from the mistakes about half the time (FOCUS_SHARE), the most missed
 * ones more often (weighted by misses); null otherwise, or when no mistake is `allowed` by the
 * game's settings, so the game picks as usual.
 */
export function focusPick(mistakes: Record<string, number>, allowed: (item: string) => boolean, random: () => number = Math.random): string | null {
  const items = Object.entries(mistakes).filter(([item, misses]) => misses > 0 && allowed(item))
  if (!items.length || random() >= FOCUS_SHARE) return null
  let left = random() * items.reduce((sum, [, misses]) => sum + misses, 0)
  for (const [item, misses] of items) {
    left -= misses
    if (left < 0) return item
  }
  return items[items.length - 1][0]
}
