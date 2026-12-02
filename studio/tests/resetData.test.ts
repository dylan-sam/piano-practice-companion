import { describe, expect, test, vi } from 'vitest'
import { appKeys, deleteAllData } from '../src/library/resetData'

// The song library (IndexedDB) is not in the test runner: its deletion is stood in for
vi.mock('../src/library/db', () => ({ deleteLibrary: async () => {} }))

/** A browser storage kept in a map (the test runner has none), standing in for Storage. */
class MemoryStorage {
  items = new Map<string, string>()
  get length() { return this.items.size }
  key(i: number) { return [...this.items.keys()][i] ?? null }
  getItem(key: string) { return this.items.get(key) ?? null }
  setItem(key: string, value: string) { this.items.set(key, value) }
  removeItem(key: string) { this.items.delete(key) }
}

describe('Delete all my data', () => {
  test("only the app's keys are deleted", () => {
    const keys = ['eartraining:lick-reading', 'openstand.display', 'openstand:my-styles', 'other-site', 'eartraining:lessons:progress']
    const storage = { length: keys.length, key: (i: number) => keys[i] ?? null }
    expect(appKeys(storage)).toEqual(['eartraining:lick-reading', 'openstand.display', 'openstand:my-styles', 'eartraining:lessons:progress'])
  })

  test('until the page is loaded again, the app writes none of its keys back', async () => {
    vi.stubGlobal('Storage', MemoryStorage)
    const local = new MemoryStorage()
    vi.stubGlobal('localStorage', local)
    vi.stubGlobal('sessionStorage', new MemoryStorage())
    local.setItem('eartraining:game', '{"coins":50}')
    local.setItem('other-site', 'kept')
    await deleteAllData()
    local.setItem('eartraining:game', '{"coins":50}') // what the page still held, written back
    local.setItem('other-site', 'changed')
    expect([local.getItem('eartraining:game'), local.getItem('other-site')]).toEqual([null, 'changed'])
    vi.unstubAllGlobals()
  })
})
