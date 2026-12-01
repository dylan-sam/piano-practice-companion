// What the game keeps on this device: coins, streak freezes, today's missions, the game events
// counted (lesson steps finished, waves cleared, Perfect hits...), achievements unlocked, the
// studio room's items, best scores and the game settings. Nothing is bought with real money.
//
// Screens read it with useGame(); every change goes through updateGame(), which saves it and
// tells the screens. Rewards also raise a toast (GameToasts.tsx).

import { useSyncExternalStore } from 'react'
import { loadJson, saveJson } from '../library/storage'
import { dayKey } from '../library/practiceLog'

/** The game's parts a person can turn off (Appearance panel, Game section). */
export interface GameSettings {
  coins: boolean // coins, daily gift, missions and the studio room
  streak: boolean
  achievements: boolean
  effects: boolean // Perfect / Good and hit bursts in the games and the falling notes
  sounds: boolean // the games' sound effects (sounds.ts)
}

/** The things counted for missions and achievements, besides the practice log. */
export type GameEvent =
  | 'lessonStep' // a lesson step marked done
  | 'mission' // a daily mission completed
  | 'perfect' | 'good' // hits graded in the falling notes and the Runner
  | 'fallingRun' // a song or exercise played to its end in the falling notes
  | 'runnerRun' // a run finished in the Runner
  | 'runnerClean' // a run finished without a miss
  | 'invadersWave' // a wave cleared in Interval & Chord Invaders
  | 'invadersHit' // an invader shot
  | 'survivalKill' // an enemy destroyed in Survival
  | 'survivalRun' // a game of Survival played for a minute or more
  | 'combo' // a progression combo in Survival

export interface GameState {
  coins: number
  earned: number // coins earned in all, never lowered by spending
  freezes: number // streak freezes held
  frozen: string[] // the days a freeze kept (YYYY-MM-DD)
  streakRewards: string[] // streak bonuses given: "<first day of the run>:<days>"
  gift: string // the day the daily gift was last collected
  missions: { date: string; ids: string[]; done: string[]; swapped: boolean }
  days: Record<string, Partial<Record<GameEvent, number>>> // events by day (a month kept)
  totals: Partial<Record<GameEvent, number>> // events in all
  achievements: Record<string, string> // id -> the day it was unlocked
  owned: string[] // studio items bought
  room: Record<string, string> // slot -> item placed there
  best: Record<string, number> // best scores, by game
  settings: GameSettings
}

const KEY = 'eartraining:game'
const KEEP_DAYS = 31
export const START_FREEZES = 1
export const MAX_FREEZES = 3

export const DEFAULT_SETTINGS: GameSettings = { coins: true, streak: true, achievements: true, effects: true, sounds: true }

/** A fresh game: no coins yet, one streak freeze, the starter room. */
export function newGame(): GameState {
  return {
    coins: 0, earned: 0, freezes: START_FREEZES, frozen: [], streakRewards: [], gift: '',
    missions: { date: '', ids: [], done: [], swapped: false }, days: {}, totals: {}, achievements: {},
    owned: [], room: {}, best: {}, settings: { ...DEFAULT_SETTINGS },
  }
}

/** Whether a stored value looks like a game (its numbers and lists where they should be). */
export function isGameState(value: unknown): value is GameState {
  const v = value as Partial<GameState> | null
  return !!v && typeof v === 'object' && typeof v.coins === 'number' && typeof v.earned === 'number' &&
    typeof v.freezes === 'number' && Array.isArray(v.frozen) && Array.isArray(v.owned) &&
    !!v.missions && Array.isArray(v.missions.ids) && !!v.settings && typeof v.days === 'object'
}

/** The stored game, completed with the fields added since it was saved. */
function load(): GameState {
  const fresh = newGame()
  const stored = loadJson<GameState | null>(KEY, null, isGameState)
  return stored ? { ...fresh, ...stored, settings: { ...fresh.settings, ...stored.settings } } : fresh
}

let state: GameState | null = null
const listeners = new Set<() => void>()

/** The game as it is now. */
export function gameState(): GameState {
  state ??= load()
  return state
}

/** Change the game, keep it and tell the screens. */
export function updateGame(change: (current: GameState) => GameState): GameState {
  state = change(gameState())
  saveJson(KEY, state)
  for (const listener of listeners) listener()
  return state
}

/** Forget the game kept in memory (after Delete all my data, and in tests). */
export function reloadGame(): void {
  state = null
  for (const listener of listeners) listener()
}

/** Listen to changes of the game; returns the unsubscribe function. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** The game, re-rendering when it changes. */
export function useGame(): GameState {
  return useSyncExternalStore(subscribe, gameState, gameState)
}

/** Count a game event today (and in all), dropping days older than a month. */
export function addEvent(game: GameState, event: GameEvent, amount = 1, now = new Date()): GameState {
  const today = dayKey(now)
  const days = { ...game.days, [today]: { ...game.days[today], [event]: (game.days[today]?.[event] ?? 0) + amount } }
  for (const old of Object.keys(days).sort().slice(0, Math.max(0, Object.keys(days).length - KEEP_DAYS))) delete days[old]
  return { ...game, days, totals: { ...game.totals, [event]: (game.totals[event] ?? 0) + amount } }
}

/** Coins added to a game (counted in `earned` too). */
export const addCoins = (game: GameState, coins: number): GameState =>
  ({ ...game, coins: game.coins + coins, earned: game.earned + coins })

// Toasts: what was earned, shown for a few seconds (GameToasts.tsx)
export interface GameToast {
  id: number
  title: string
  detail?: string
  coins?: number
  badge?: string // an achievement's id, to show its medal
}
let toasts: GameToast[] = []
let nextToast = 1
const toastListeners = new Set<() => void>()

/** Show a toast (the last three are kept). */
export function showToast(toast: Omit<GameToast, 'id'>): void {
  toasts = [...toasts, { ...toast, id: nextToast++ }].slice(-3)
  for (const listener of toastListeners) listener()
}

/** Take a toast away. */
export function dismissToast(id: number): void {
  toasts = toasts.filter((t) => t.id !== id)
  for (const listener of toastListeners) listener()
}

/** The toasts shown, re-rendering when they change. */
export function useToasts(): GameToast[] {
  return useSyncExternalStore((l) => { toastListeners.add(l); return () => { toastListeners.delete(l) } }, () => toasts, () => toasts)
}
