// How chord charts are drawn, chosen in the Display menu and kept between visits. Each mode (a
// screen: the Chord Player, Chord Sightreading, Lead Sheet Sightreading...) keeps its own settings
// (useDisplayMode), so going back to a mode finds them as they were left; a screen with no mode of
// its own (a lesson's page) uses the settings kept for all.

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { loadJson, saveJson } from '../library/storage'
import { parseChord } from '../music/chords'
import { romanRoot } from '../music/roman'
import { READER_QUERY } from '../router'

export interface DisplaySettings {
  roman: boolean // chords as Roman numerals of the key in force (II-7 V7 I^7)
  minor: '-' | 'm' // how minor is written: C- or Cm
  repeatSign: boolean // a bar with the same chords as the bar before is drawn as a % sign
  autoScroll: boolean // a playing sheet scrolls to keep the highlighted bar mid-screen (player and sightreader)
  sheetScale: number // the size of the sheet in percent (A- / A+), one of SHEET_SCALES
  fallingNotes: boolean // the melody sightreaders show falling notes instead of the sheet, where every note is known
  mistakeStrip: boolean // Chord and Lead Sheet Sightreading show the mistakes per bar over the sheet
  runner: boolean // Chord Sightreading shows the Runner instead of the chart
  nextChorus: boolean // with more choruses to come, the next chorus's first bar is shown faded after the last bar
}

export const DEFAULT_DISPLAY: DisplaySettings = { roman: false, minor: '-', repeatSign: false, autoScroll: true, sheetScale: 100, fallingNotes: false, runner: false, mistakeStrip: true, nextChorus: true }

// The sheet sizes A- and A+ step through, in percent (idea from OpenStand #80)
export const SHEET_SCALES = [70, 80, 90, 100, 115, 130, 150, 175]

/** The style that sizes a sheet's title and bars (index.css: .sheet > .rows, .sheet > .sheet-head). */
export function sheetScaleStyle(percent: number): CSSProperties {
  return { '--sheet-scale': percent / 100 } as CSSProperties
}

/** The sheet size one step smaller (delta -1) or larger (+1), within SHEET_SCALES. */
export function stepSheetScale(current: number, delta: -1 | 1): number {
  const at = SHEET_SCALES.indexOf(current)
  const from = at >= 0 ? at : SHEET_SCALES.indexOf(DEFAULT_DISPLAY.sheetScale)
  return SHEET_SCALES[Math.max(0, Math.min(SHEET_SCALES.length - 1, from + delta))]
}
const STORAGE_KEY = 'openstand.display'

/** Check a stored value before using it as display settings (settings saved before auto-scroll existed lack it). */
function isDisplay(value: unknown): value is Partial<DisplaySettings> {
  const v = value as Partial<DisplaySettings> | null
  return !!v && typeof v.roman === 'boolean' && (v.minor === '-' || v.minor === 'm') && typeof v.repeatSign === 'boolean'
    && (v.autoScroll === undefined || typeof v.autoScroll === 'boolean')
    && (v.sheetScale === undefined || typeof v.sheetScale === 'number')
    && (v.fallingNotes === undefined || typeof v.fallingNotes === 'boolean')
    && (v.runner === undefined || typeof v.runner === 'boolean')
    && (v.mistakeStrip === undefined || typeof v.mistakeStrip === 'boolean')
    && (v.nextChorus === undefined || typeof v.nextChorus === 'boolean')
}

// The game readers (falling notes, Runner) chosen in a sightreader's Display menu, each kept on its
// own. Off until chosen there: the key replaces the readers once kept with the other settings,
// which a game also turned on.
type Reader = 'fallingNotes' | 'runner'
const READERS_KEY = 'eartraining:sightreading-readers'
const isReaders = (v: unknown): v is Partial<Record<Reader, boolean>> => !!v && typeof v === 'object' && !Array.isArray(v)
const READERS: Reader[] = ['fallingNotes', 'runner']

// The mode whose settings are shown (null: the settings kept for all), and where they are kept
let mode: string | null = null
const keyOf = (of: string | null) => (of ? `${STORAGE_KEY}:${of}` : STORAGE_KEY)

/** The settings kept for a mode (the settings kept for all, for a mode not yet changed), missing ones at their default. */
function loadSaved(of: string | null): DisplaySettings {
  const all = loadJson<Partial<DisplaySettings>>(STORAGE_KEY, DEFAULT_DISPLAY, isDisplay)
  const stored = of ? loadJson<Partial<DisplaySettings>>(keyOf(of), all, isDisplay) : all
  const storedReaders = loadJson<Partial<Record<Reader, boolean>>>(READERS_KEY, {}, isReaders)
  return { ...DEFAULT_DISPLAY, ...stored,
    sheetScale: SHEET_SCALES.includes(stored.sheetScale ?? 0) ? stored.sheetScale! : DEFAULT_DISPLAY.sheetScale,
    fallingNotes: storedReaders.fallingNotes === true, runner: storedReaders.runner === true }
}
let saved: DisplaySettings = loadSaved(null)
// A page opened from a game (Games menu: ?reader=runner or ?reader=falling) shows its reader for
// that visit only: turned on or off then, it changes nothing kept
let visit: Partial<Record<Reader, boolean>> = {}
let current: DisplaySettings = saved
const listeners = new Set<() => void>()

/** Show the settings kept, with the readers of the visit over them, and redraw every chart. */
function publish(): void {
  current = { ...saved, ...visit }
  for (const listener of listeners) listener()
}

/**
 * Turn a game reader on for this visit when the page was opened for it (the Games menu's
 * ?reader=runner or ?reader=falling). Returns how to end the visit (when the screen closes): the
 * sightreader then shows the readers chosen in its own Display menu again.
 */
export function readerFromAddress(search: string): () => void {
  const reader = new URLSearchParams(search).get(READER_QUERY)
  const key: Reader | null = reader === 'runner' ? 'runner' : reader === 'falling' ? 'fallingNotes' : null
  if (!key) return () => {}
  visit = { [key]: true }
  publish()
  return () => { visit = {}; publish() }
}

/**
 * Change some display settings, save them and redraw every chart. A reader of the visit changes
 * for the visit only; the readers chosen in a sightreader are kept under their own key.
 */
export function setDisplay(change: Partial<DisplaySettings>): void {
  const kept = { ...change }
  for (const reader of READERS) {
    if (reader in change && reader in visit) {
      visit = { ...visit, [reader]: change[reader] }
      delete kept[reader]
    }
  }
  saved = { ...saved, ...kept }
  const { fallingNotes, runner, ...others } = saved
  saveJson(keyOf(mode), others)
  saveJson(READERS_KEY, { fallingNotes, runner })
  publish()
}

/** Show a mode's own settings (a screen opening); returns how to go back to the settings kept for all. */
export function enterDisplayMode(of: string): () => void {
  if (mode !== of) {
    mode = of
    saved = loadSaved(of)
    publish()
  }
  return () => {
    if (mode !== of) return
    mode = null
    saved = loadSaved(null)
    publish()
  }
}

/**
 * Use a mode's own display settings while the screen is open: they are shown from its first
 * drawing (taken while the screen draws, before its sheets read them) and kept for that mode.
 */
export function useDisplayMode(of: string): void {
  useState(() => enterDisplayMode(of))
  useEffect(() => enterDisplayMode(of), [of])
}

/** Listen to display changes; returns the function that stops listening. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The current display settings, updated when they change. */
export function useDisplay(): DisplaySettings {
  return useSyncExternalStore(subscribe, () => current, () => current)
}

/** Whether any display option shown on this screen differs from the default (lights the Display button). */
export function useDisplayChanged(roman = true, autoScroll = false): boolean {
  const display = useDisplay()
  return (roman && display.roman) || display.minor === 'm' || display.repeatSign || (autoScroll && !display.autoScroll) ||
    display.sheetScale !== DEFAULT_DISPLAY.sheetScale || (autoScroll && !display.nextChorus)
}

/**
 * Write a chord symbol as plain text in the chosen notation (for cards and labels that do not
 * use chart glyphs): D-7 is "Dm7" with m for minor, "II-7" as a Roman numeral of C.
 */
export function displayText(symbol: string, display: DisplaySettings, keyPc: number | null): string {
  const chord = parseChord(symbol)
  if (!chord) return symbol
  const suffix = display.minor === 'm' ? chord.suffix.replace(/^-/, 'm') : chord.suffix
  // Write flats and sharps as their signs
  const pretty = (s: string) => s.replace(/b/g, '♭').replace(/#/g, '#')
  if (!display.roman || keyPc === null) {
    const root = /^[A-G][b#]?/.exec(symbol)?.[0] ?? ''
    const bass = symbol.includes('/') ? symbol.slice(symbol.lastIndexOf('/') + 1) : null
    return pretty(root) + suffix + (bass ? '/' + pretty(bass) : '')
  }
  // Name of a pitch class in the display settings
  const name = (pc: number) => {
    const { accidental, numeral } = romanRoot(pc, keyPc)
    return pretty(accidental) + numeral
  }
  return name(chord.root) + suffix + (chord.bass !== chord.root ? '/' + name(chord.bass) : '')
}
