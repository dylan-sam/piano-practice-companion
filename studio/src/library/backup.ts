// Back up and restore (main menu): everything the app keeps on this device in one .json file
// (its settings, progress, coins and lesson steps in the browser's storage, and the songs,
// playlists and recorded takes of the library), to keep a copy or to move to another device. Restoring replaces
// all the data on this device with the file's, then the app loads again.
//
// The file's shape follows PianoTeacher's backup (https://github.com/raxp122/PianoTeacher, MIT
// License, Copyright (c) 2026 raxp122): a name and version that identify it, read and checked
// before anything is changed.

import type { Tune } from '../music/songs'
import { db } from './db'
import type { Playlist } from './playlists'
import { appKeys, freezeAppStorage, isAppKey, removeAppKeys } from './resetData'
import { recordingFromJson, recordingToJson, type Recording } from './recordings'

export interface Backup {
  app: 'piano-practice-companion'
  version: 1
  made: string // when, as an ISO date
  storage: Record<string, string> // the app's keys in the browser's storage
  tunes: Tune[]
  playlists: Playlist[]
  recordings?: unknown[] // the recorded takes (recordings.ts recordingToJson); none in older backups
}

/** Everything the app keeps on this device, as a backup. */
export async function makeBackup(now = new Date()): Promise<Backup> {
  const storage: Record<string, string> = {}
  for (const key of appKeys(localStorage)) storage[key] = localStorage.getItem(key) ?? ''
  const [tunes, playlists, recordings] = await Promise.all([db.tunes.toArray(), db.playlists.toArray(), db.recordings.toArray()])
  return { app: 'piano-practice-companion', version: 1, made: now.toISOString(), storage, tunes, playlists, recordings: recordings.map(recordingToJson) }
}

/** The name of a backup's file: piano-practice-companion-backup-2026-12-05.json. */
export const backupFileName = (backup: Backup): string => `piano-practice-companion-backup-${backup.made.slice(0, 10)}.json`

/** Whether a value is a list of objects with a text id (songs, playlists). */
const isRecords = (value: unknown): boolean =>
  Array.isArray(value) && value.every((item) => !!item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string')

/**
 * The backup in a file's text, checked: a Piano Practice Companion backup of a version this app
 * reads, whose keys are all the app's. Throws with a sentence to show otherwise.
 */
export function readBackup(text: string): Backup {
  let backup: Partial<Backup>
  try {
    backup = JSON.parse(text) as Partial<Backup>
  } catch {
    throw new Error('This file is not a backup: it could not be read.')
  }
  if (backup?.app !== 'piano-practice-companion') throw new Error('This file is not a Piano Practice Companion backup.')
  if (backup.version !== 1) throw new Error('This backup was made by a newer version of the app: update the app first.')
  const storage = backup.storage
  const storageOk = !!storage && typeof storage === 'object' && Object.entries(storage).every(([key, value]) => isAppKey(key) && typeof value === 'string')
  const recordingsOk = backup.recordings === undefined || (Array.isArray(backup.recordings) && backup.recordings.every((item) => recordingFromJson(item)))
  if (!storageOk || !recordingsOk || !isRecords(backup.tunes) || !isRecords(backup.playlists) || typeof backup.made !== 'string') {
    throw new Error('This backup is damaged: nothing was changed.')
  }
  return backup as Backup
}

/**
 * Replace all the data on this device with a backup's. The library is replaced in one go (all or
 * nothing); the page must be loaded again afterwards, and until then writes none of the app's keys,
 * so nothing it still holds in memory overwrites the backup (freezeAppStorage).
 */
export async function restoreBackup(backup: Backup): Promise<void> {
  const recordings = (backup.recordings ?? []).map(recordingFromJson).filter((item): item is Recording => !!item)
  await db.transaction('rw', db.tunes, db.playlists, db.recordings, async () => {
    await Promise.all([db.tunes.clear(), db.playlists.clear(), db.recordings.clear()])
    await Promise.all([db.tunes.bulkPut(backup.tunes), db.playlists.bulkPut(backup.playlists), db.recordings.bulkPut(recordings)])
  })
  removeAppKeys()
  for (const [key, value] of Object.entries(backup.storage)) localStorage.setItem(key, value)
  freezeAppStorage()
}
