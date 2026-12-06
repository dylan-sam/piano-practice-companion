// Delete all my data (main menu): everything the app keeps on this device, to start afresh.
// Only the app's own keys are removed, so other sites served from the same address keep theirs.
// Restoring a backup (backup.ts) clears and freezes the same keys.

import { deleteLibrary } from './db'

// The app's keys in the browser's storage all start with one of these
const APP_PREFIXES = ['eartraining', 'openstand']

/**
 * The keys of a storage that belong to the app.
 *
 *   ['eartraining:lick-reading', 'openstand.display', 'other-site'] -> the first two
 */
export function appKeys(storage: Pick<Storage, 'length' | 'key'>): string[] {
  const keys: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key && isAppKey(key)) keys.push(key)
  }
  return keys
}

/** Whether a storage key belongs to the app. */
export const isAppKey = (key: string) => APP_PREFIXES.some((prefix) => key.startsWith(prefix))

/**
 * Keep this page from writing the app's keys again: until the reload that follows a deletion,
 * what the page still holds in memory (the game's coins, the practice log saved when the page
 * is hidden, the last song) would otherwise be written back. Other sites' keys are still written.
 */
export function freezeAppStorage(): void {
  const write = Storage.prototype.setItem
  Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
    if (!isAppKey(key)) write.call(this, key, value)
  }
}

/**
 * Delete everything the app keeps: saved and imported songs and playlists (IndexedDB), and
 * settings, styles, mixer levels, remembered mistakes, levels passed and lesson progress. The page
 * must be loaded again afterwards: until then it writes none of the app's keys (freezeAppStorage).
 */
export async function deleteAllData(): Promise<void> {
  removeAppKeys()
  freezeAppStorage()
  await deleteLibrary()
}

/** Remove the app's keys from the browser's storage (this page's session ones too). */
export function removeAppKeys(): void {
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of appKeys(storage)) storage.removeItem(key)
  }
}
