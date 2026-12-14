// What the person misses and gets right, item by item, kept on this device: the chords of Chord
// Sightreading and of the melody screens, the notes of the melody screens, the progressions of
// Name the progression, the chords, scales, intervals and numerals of Survival and Invaders. It
// feeds the home screen's "To work on" and each "Focus on mistakes" setting.
//
// Each item keeps a weight: a miss adds 1, a right answer takes a quarter off. Played right three
// times in a row, a missed item rests: it leaves the focus for a while (a day the first time, then
// 2 days, 3 days, then a week each time), and comes back after, as in a Leitner box; a miss puts it
// back in the first box. The focus is probabilistic, a selection then an acceptance, as in a
// Metropolis sampler:
//
//   selection   with FOCUS_SHARE, an item drawn from the mistakes, each with the chance
//               (1 + 1.5 weight)^(1/TEMPERATURE): the higher the temperature, the more evenly the
//               mistakes are drawn (a mistake missed ten times comes up more, never every time);
//               otherwise the exercise draws as usual, from everything (items never missed too)
//   acceptance  an item resting is accepted one time in ten, an item answered in the last few
//               questions less often (a third of the time just after), so the same chord or note
//               does not come back again and again
//
// FSRS-style scheduling is not used: an exercise here asks many items a minute, so rests counted
// in days and a weight that decays with right answers are enough.

import { loadJson, saveJson } from '../library/storage'

/** The places that remember items, and how their items are written. */
export type RecallArea =
  | 'survival' // "chord:<root>:<type>", "scale:<root>:<scale>", "interval:<semitones>:<up|down>"
  | 'invaders' // the same, and "numeral:..."
  | 'chords' // a chord by its sounding root and family: "1:minor" (Chord Sightreading, the melody screens)
  | 'notes' // a melody note by its MIDI pitch: "65" (the melody screens)
  | 'progressions' // a progression of Name the progression by its id

export const RECALL_AREAS: RecallArea[] = ['chords', 'notes', 'progressions', 'survival', 'invaders']

/** What is remembered of an item. */
export interface Recall {
  misses: number // all the misses
  rights: number // all the right answers
  weight: number // how much it needs work: +1 a miss, a quarter off a right answer
  streak: number // right answers in a row since the last miss or rest
  last: number // the area's answer count when it was last answered (for the acceptance)
  restUntil: number // a time (ms): until then it rests, out of the focus
  box: number // how many rests it has had (the next one is longer)
}

type AreaRecall = { count: number; items: Record<string, Recall> }
type Store = Partial<Record<RecallArea, AreaRecall>>

const KEY = 'eartraining:recall'
export const FOCUS_SHARE = 0.6 // the share of the focus's questions selected from the mistakes
export const TEMPERATURE = 1.5
export const REST_AFTER = 3 // right answers in a row that send a missed item to rest
// How long each rest lasts: 1, 2 and 3 days, then a week each time after
const DAY_MS = 86_400_000
export const RESTS_MS = [DAY_MS, 2 * DAY_MS, 3 * DAY_MS, 7 * DAY_MS]
const RESTING_ACCEPT = 0.1 // an item resting is accepted this often
const RIGHT_DECAY = 0.75 // a right answer keeps this share of the weight
const MAX_ITEMS = 3000 // the most items an area keeps (the least recently answered go first)

const isStore = (value: unknown) => !!value && typeof value === 'object' && !Array.isArray(value)

let store: Store | null = null

/** The store, read once from the device (old mistake counts brought in the first time). */
function load(): Store {
  if (!store) store = migrate(loadJson<Store>(KEY, {}, isStore))
  return store
}

/** Keep the store on the device. */
function save(): void {
  saveJson(KEY, store)
}

/** Forget what was read, so the next use reads the device again (tests, Delete all data). */
export function reloadRecall(): void {
  store = null
}

/**
 * Bring in the counts the app kept before (game misses, Chord Sightreading's missed chords), once:
 * each count becomes misses and weight.
 */
function migrate(loaded: Store): Store {
  if (Object.keys(loaded).length) return loaded
  const games = loadJson<Record<string, Record<string, number>>>('eartraining:game:mistakes', {}, isStore)
  const chords = loadJson<Record<string, number>>('eartraining:sightreading:mistakes', {}, isStore)
  const from = (counts: Record<string, number> | undefined): AreaRecall => ({
    count: 0,
    items: Object.fromEntries(Object.entries(counts ?? {}).filter(([, n]) => typeof n === 'number' && n > 0)
      .map(([item, n]) => [item, { misses: n, rights: 0, weight: n, streak: 0, last: -100, restUntil: 0, box: 0 }])),
  })
  return { survival: from(games.survival), invaders: from(games.invaders), chords: from(chords) }
}

/** An area's items and answer count. */
function areaOf(area: RecallArea): AreaRecall {
  const all = load()
  all[area] ??= { count: 0, items: {} }
  return all[area]
}

/** What is remembered of an area's items. */
export const recallItems = (area: RecallArea): Readonly<Record<string, Recall>> => areaOf(area).items

/**
 * Remember an answer: a miss adds to the item's weight and ends its rest; a right answer takes
 * some off, and the third in a row of a missed item sends it to rest.
 */
export function recordRecall(area: RecallArea, item: string, right: boolean, now = Date.now()): void {
  const memory = areaOf(area)
  memory.count++
  const before = memory.items[item] ?? { misses: 0, rights: 0, weight: 0, streak: 0, last: 0, restUntil: 0, box: 0 }
  const next: Recall = { ...before, last: memory.count }
  if (right) {
    next.rights++
    next.streak++
    next.weight = Math.round(before.weight * RIGHT_DECAY * 1000) / 1000
    if (next.misses > 0 && next.streak >= REST_AFTER && now >= before.restUntil) {
      next.restUntil = now + RESTS_MS[Math.min(before.box, RESTS_MS.length - 1)]
      next.box = before.box + 1
      next.streak = 0
    }
  } else {
    next.misses++
    next.streak = 0
    next.weight = Math.min(30, before.weight + 1)
    next.restUntil = 0
    next.box = 0
  }
  memory.items[item] = next
  const names = Object.keys(memory.items)
  if (names.length > MAX_ITEMS) {
    for (const old of names.sort((a, b) => memory.items[a].last - memory.items[b].last).slice(0, names.length - MAX_ITEMS)) delete memory.items[old]
  }
  save()
}

/** Whether an item is resting now. */
export const resting = (recall: Recall | undefined, now = Date.now()) => !!recall && now < recall.restUntil

/** How much an item is selected among the mistakes: (1 + 1.5 weight)^(1/TEMPERATURE). */
export const selectionWeight = (recall: Recall) => (1 + 1.5 * recall.weight) ** (1 / TEMPERATURE)

/**
 * How often an item proposed is accepted: one time in ten while it rests; less often just after it
 * was answered (a third of the time right after, nearly always four answers later); else always.
 */
export function acceptance(recall: Recall | undefined, count: number, now = Date.now()): number {
  if (!recall) return 1
  const since = Math.max(0, count - recall.last)
  const fresh = since >= 6 ? 1 : 0.33 + 0.67 * (1 - Math.exp(-since / 2))
  return (resting(recall, now) ? RESTING_ACCEPT : 1) * fresh
}

/** The items worth focusing on: missed, with weight left, and not resting. */
export function mistakesOf(area: RecallArea, now = Date.now()): [string, Recall][] {
  return Object.entries(recallItems(area)).filter(([, r]) => r.misses > 0 && r.weight >= 0.2 && !resting(r, now))
}

/**
 * The focus's pick: with FOCUS_SHARE, a mistake `allowed` by the exercise's settings, selected by
 * its weight and accepted as above (up to a few tries); otherwise, or when nothing is accepted,
 * null, and the exercise draws as usual (focusAccepts can run its own draw through the acceptance).
 */
export function focusPick(area: RecallArea, allowed: (item: string) => boolean = () => true,
  random: () => number = Math.random, now = Date.now()): string | null {
  const { count } = areaOf(area)
  const pool = Object.entries(recallItems(area)).filter(([item, r]) => r.misses > 0 && r.weight >= 0.2 && allowed(item))
  if (!pool.length || random() >= FOCUS_SHARE) return null
  const total = pool.reduce((sum, [, r]) => sum + selectionWeight(r), 0)
  for (let tries = 0; tries < 8; tries++) {
    let left = random() * total
    const [item, recall] = pool.find(([, r]) => (left -= selectionWeight(r)) < 0) ?? pool[pool.length - 1]
    if (random() < acceptance(recall, count, now)) return item
  }
  return null
}

/** The acceptance of an item of an area now (acceptance): for an exercise that weighs its own choices. */
export const acceptanceOf = (area: RecallArea, item: string, now = Date.now()): number =>
  acceptance(recallItems(area)[item], areaOf(area).count, now)

/** Whether an item the exercise drew itself is accepted (the same acceptance as the mistakes'). */
export function focusAccepts(area: RecallArea, item: string, random: () => number = Math.random, now = Date.now()): boolean {
  return random() < acceptance(recallItems(area)[item], areaOf(area).count, now)
}

/**
 * How much more often an item should come up where an exercise weighs whole groups of items (the
 * progressions of an endless chord line): 1 for an item never missed, more for a mistake, less
 * while it rests or just after it was answered.
 */
export function focusWeight(area: RecallArea, item: string, now = Date.now()): number {
  const recall = recallItems(area)[item]
  if (!recall) return 1
  return (recall.misses > 0 ? selectionWeight(recall) : 1) * acceptance(recall, areaOf(area).count, now)
}

/** The items missed most, by weight (not resting), heaviest first. */
export function worstItems(area: RecallArea, count = 3, now = Date.now()): { item: string; recall: Recall }[] {
  return mistakesOf(area, now).sort((a, b) => b[1].weight - a[1].weight).slice(0, count).map(([item, recall]) => ({ item, recall }))
}

/** How many items of an area are to work on, and how many rest for now. */
export function recallCounts(area: RecallArea, now = Date.now()): { toWork: number; resting: number } {
  const items = Object.values(recallItems(area))
  return {
    toWork: items.filter((r) => r.misses > 0 && r.weight >= 0.2 && !resting(r, now)).length,
    resting: items.filter((r) => resting(r, now)).length,
  }
}

/** Forget an area (Reset results), or everything. */
export function clearRecall(area?: RecallArea): void {
  const all = load()
  if (area) delete all[area]
  else for (const name of RECALL_AREAS) delete all[name]
  save()
}
