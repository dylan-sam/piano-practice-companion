// The last things opened or searched, newest first, kept in the browser: the songs opened (the
// library menu's Recently opened, shared by the players and the sight-readers, each listing those
// it has) and the searches of the song lists (shown when the search box is empty).

import { useSyncExternalStore } from 'react'
import type { SearchBy } from './searchBy'

/** How many songs Recently opened keeps. */
export const RECENT_LIMIT = 30
/** How many searches the search box offers again. */
export const SEARCH_LIMIT = 8

/** A search of a song list: what was typed, and what it searched. */
export interface RecentSearch { by: SearchBy; text: string }

/** A list with the newest first, once, and the oldest dropped past the limit. */
export function withNewest<T>(items: readonly T[], item: T, limit: number, same: (a: T, b: T) => boolean = Object.is): T[] {
  return [item, ...items.filter((other) => !same(other, item))].slice(0, limit)
}

/** The list opened songs use: put first, once, and the oldest dropped past the limit. */
export const withOpened = (ids: readonly string[], id: string): string[] => withNewest(ids, id, RECENT_LIMIT)

/**
 * A list kept in the browser under `key`, newest first: its items read back (those `isItem`
 * accepts), a way to add one, and a hook that re-renders when it changes.
 */
function keptList<T>(key: string, limit: number, isItem: (value: unknown) => value is T, same: (a: T, b: T) => boolean) {
  let items: T[] | null = null
  const listeners = new Set<() => void>()
  /** The items kept (none when they cannot be read). */
  const read = (): T[] => {
    if (items === null) {
      try {
        const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
        items = Array.isArray(value) ? value.filter(isItem) : []
      } catch {
        items = []
      }
    }
    return items
  }
  /** Put an item first. */
  const add = (item: T): void => {
    const current = read()
    if (current.length && same(current[0], item)) return
    items = withNewest(current, item, limit, same)
    try { localStorage.setItem(key, JSON.stringify(items)) } catch { /* kept for this visit only */ }
    for (const listener of listeners) listener()
  }
  /** The items, re-rendering when they change. */
  const use = (): readonly T[] => useSyncExternalStore((onChange) => {
    listeners.add(onChange)
    return () => listeners.delete(onChange)
  }, read, () => [])
  return { add, use }
}

const songs = keptList('eartraining:recent-songs', RECENT_LIMIT,
  (value): value is string => typeof value === 'string', Object.is)
const searches = keptList('eartraining:recent-searches', SEARCH_LIMIT,
  (value): value is RecentSearch => typeof value === 'object' && value !== null &&
    typeof (value as RecentSearch).text === 'string' && typeof (value as RecentSearch).by === 'string',
  (a, b) => a.by === b.by && a.text.trim().toLowerCase() === b.text.trim().toLowerCase())

/** Note that a song was opened. */
export const noteOpened = (id: string): void => songs.add(id)
/** The ids of the songs opened last, newest first. */
export const useRecentSongs = songs.use
/** Keep a search (a blank one is not kept). */
export const noteSearch = (search: RecentSearch): void => {
  if (search.text.trim()) searches.add({ by: search.by, text: search.text.trim() })
}
/** The searches made last, newest first. */
export const useRecentSearches = searches.use
