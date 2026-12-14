// The takes recorded over the band (Recordings, next to Practice), kept in the browser's database
// (db.ts) with no limit on their number: a take is the band's MIDI and the keys played, a few
// kilobytes a minute. Each is named after its song and numbered ("Avalon, take 3"), and can be
// renamed, deleted and downloaded (recordingExport.ts). Back up my data includes them.

import type { Take } from '../audio/takeRecorder'
import { db } from './db'

/** A take kept: its name, its song and screen, when it was made, how long it lasts, and the take itself. */
export interface Recording {
  id: string
  name: string
  song: string // the song's title
  screen: string // the screen it was made on (Chord Sightreading...)
  createdAt: number
  seconds: number // its length at its real tempo
  take: Take
}

/** The recordings, newest first. */
export async function listRecordings(): Promise<Recording[]> {
  return (await db.recordings.orderBy('createdAt').toArray()).reverse()
}

/** The name of a new take of a song: its title and the next number of its takes ("Avalon, take 3"). */
export function takeName(song: string, existing: readonly Recording[]): string {
  const numbers = existing.filter((item) => item.song === song).map((item) => Number(/, take (\d+)$/.exec(item.name)?.[1] ?? 0))
  return `${song}, take ${Math.max(0, ...numbers) + 1}`
}

/** Keep a finished take. */
export async function addRecording(take: Take, song: string, screen: string, seconds: number, now = Date.now()): Promise<Recording> {
  const existing = await db.recordings.toArray()
  const recording: Recording = { id: `take-${now}-${Math.random().toString(36).slice(2, 8)}`, name: takeName(song, existing), song, screen, createdAt: now, seconds, take }
  await db.recordings.put(recording)
  return recording
}

/** Rename a take (an empty name keeps the old one). */
export async function renameRecording(id: string, name: string): Promise<void> {
  if (name.trim()) await db.recordings.update(id, { name: name.trim() })
}

/** Delete a take. */
export async function deleteRecording(id: string): Promise<void> {
  await db.recordings.delete(id)
}

// ---------- In a backup file (JSON): the MIDI bytes as base64 text ----------

/** A take as text for a backup (its MIDI files as base64). */
export function recordingToJson(recording: Recording): unknown {
  return { ...recording, take: { ...recording.take, segments: recording.take.segments.map((segment) => ({ ...segment, midi: toBase64(segment.midi) })) } }
}

/** A take read back from a backup, or null when it is not one. */
export function recordingFromJson(value: unknown): Recording | null {
  const item = value as Recording & { take: { segments: { midi: unknown }[] } }
  if (!item || typeof item.id !== 'string' || typeof item.name !== 'string' || !item.take || !Array.isArray(item.take.segments)) return null
  if (!item.take.segments.every((segment) => typeof segment.midi === 'string')) return null
  return { ...item, take: { ...item.take, segments: item.take.segments.map((segment) => ({ ...segment, midi: fromBase64(segment.midi as unknown as string) })) } } as Recording
}

/** Bytes as base64 text. */
function toBase64(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

/** Base64 text as bytes. */
function fromBase64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
}

// ---------- Storage ----------

const LOW_STORAGE = 200 * 1024 * 1024 // less free room than this: a warning in the Recordings menu

/**
 * How much room the browser gives the app and how much it uses (navigator.storage.estimate), and
 * whether it is low: under 200 MB left, or 90% used. Null where the browser does not say.
 */
export async function storageRoom(): Promise<{ used: number; quota: number; low: boolean } | null> {
  const estimate = await navigator.storage?.estimate?.().catch(() => null)
  if (!estimate?.quota) return null
  const used = estimate.usage ?? 0
  return { used, quota: estimate.quota, low: estimate.quota - used < LOW_STORAGE || used / estimate.quota > 0.9 }
}

/**
 * Ask the browser to keep the app's data even when the device runs short of room (it may then
 * otherwise clear a site's data): asked once a take is kept. Resolves to whether it will.
 */
export async function keepStorage(): Promise<boolean> {
  if (await navigator.storage?.persisted?.().catch(() => false)) return true
  return (await navigator.storage?.persist?.().catch(() => false)) ?? false
}
