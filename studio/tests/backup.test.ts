// The backup file (library/backup.ts): read and checked before anything is changed
import { describe, expect, test } from 'vitest'
import { backupFileName, readBackup, type Backup } from '../src/library/backup'

const backup: Backup = {
  app: 'piano-practice-companion', version: 1, made: '2026-12-05T13:00:00.000Z',
  storage: { 'eartraining:game': '{"coins":50}', 'openstand.display': '{}' },
  tunes: [{ id: 'abc' } as Backup['tunes'][number]],
  playlists: [{ id: 'p1', name: 'Jazz', songs: ['abc'], createdAt: 1 }],
}

describe('the backup file', () => {
  test('is named after its day and read back as it was saved', () => {
    expect(backupFileName(backup)).toBe('piano-practice-companion-backup-2026-12-05.json')
    expect(readBackup(JSON.stringify(backup))).toEqual(backup)
  })

  test('another file, a newer version or a damaged backup changes nothing and says why', () => {
    expect(() => readBackup('not json')).toThrow(/could not be read/)
    expect(() => readBackup(JSON.stringify({ app: 'pianoteacher', version: 1 }))).toThrow(/not a Piano Practice Companion backup/)
    expect(() => readBackup(JSON.stringify({ ...backup, version: 2 }))).toThrow(/newer version/)
    // A key that is not the app's (another site's) is never written
    expect(() => readBackup(JSON.stringify({ ...backup, storage: { 'other-site': 'x' } }))).toThrow(/damaged/)
    expect(() => readBackup(JSON.stringify({ ...backup, tunes: [{ title: 'no id' }] }))).toThrow(/damaged/)
  })
})
