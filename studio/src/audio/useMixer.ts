// The band's mixer state, the same on every screen that plays the band (Studio, exercises): the
// bass, piano, melody, drums and your MIDI keyboard. The levels are shared by all screens. Each
// screen mutes what it does not need at first (the melody where there is none, what you play on a
// reading screen) and keeps the changes you make there.

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { CHANNELS, type Part } from '../engine/arrange'
import { COUNT_IN_CHANNEL } from '../engine/drums'
import { melodyInstrument, melodyInstrumentProgram, saveMelodyInstrument, type MelodyInstrument } from './melodyInstrument'
import { setKeyboardSound, useKeyboardMode } from './keyboardSound'
import { loadJson, saveJson } from '../library/storage'
import type { Readiness } from '../ui/Transport'
import type { Player } from './player'

// Kept in the browser. The master volume and the Sync depend on the speakers or headphones; the
// levels are the same everywhere; the mutes changed by hand are kept for each mode (screen) apart
const MASTER_KEY = 'eartraining:master-volume'
const LEVELS_KEY = 'eartraining:mixer-levels' // the parts' levels, shared by all screens
const MUTES_KEY = (mode: string) => `eartraining:mutes:${mode}` // a mode's mutes changed from its defaults
const OLD_MODE_KEY = 'eartraining:mixer:lead-sheet-player' // the levels kept by mode before, taken from the Studio's
const OLD_VOLUMES_KEY = 'eartraining:part-volumes' // the levels kept before they were kept by mode
const SYNC_KEY = 'eartraining:sync-ms' // the delay of the speakers or headphones (Bluetooth), in ms
/** The range of the Sync slider, in milliseconds. */
export const SYNC_RANGE = 300
/** The strips of the Mixer: the band's parts, and your MIDI keyboard played through the app. */
export type Strip = Part | 'keyboard'
export const STRIPS: Strip[] = ['bass', 'comp', 'melody', 'drums', 'keyboard']
const PARTS: Part[] = ['bass', 'comp', 'melody', 'drums']
const DEFAULT_VOLUMES: Record<Part, number> = { bass: 110, comp: 85, melody: 100, drums: 95 }

// Whether a stored value is a valid Sync delay
const isSync = (v: unknown) => typeof v === 'number' && Math.abs(v) <= SYNC_RANGE
// Whether a stored value is a valid channel level
const isLevel = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 127
// Whether a stored value is a valid set of channel levels; a part saved before it existed is absent
const isVolumes = (v: unknown) =>
  typeof v === 'object' && v !== null &&
  PARTS.every((p) => (v as Record<string, unknown>)[p] === undefined || isLevel((v as Record<string, unknown>)[p]))
// Whether a stored value is a valid set of mutes
const isMutes = (v: unknown) =>
  typeof v === 'object' && v !== null && Object.values(v as Record<string, unknown>).every((m) => typeof m === 'boolean')
// Whether a stored value is a mode's mixer as kept before (only its levels are taken)
const isOldModeMix = (v: unknown) => typeof v === 'object' && v !== null && isVolumes((v as { volumes: unknown }).volumes)

/** The levels as last left (at first, those kept before the levels were shared), parts added since at their default. */
function loadLevels(): Record<Part, number> {
  const old = loadJson<{ volumes: Partial<Record<Part, number>> } | null>(OLD_MODE_KEY, null, isOldModeMix)?.volumes
    ?? loadJson<Partial<Record<Part, number>>>(OLD_VOLUMES_KEY, DEFAULT_VOLUMES, isVolumes)
  const kept = loadJson<Partial<Record<Part, number>>>(LEVELS_KEY, old, isVolumes)
  return Object.fromEntries(PARTS.map((part) => [part, kept[part] ?? DEFAULT_VOLUMES[part]])) as Record<Part, number>
}

/** A mode's mutes changed by hand from its defaults. */
const loadChanges = (mode: string) => loadJson<Partial<Record<Part, boolean>>>(MUTES_KEY(mode), {}, isMutes)

/** What the person plays on a MIDI keyboard on a reading screen (its Scoring): the melody, the chords, or both. */
export interface Played { melody: boolean; chords: boolean }

/**
 * The strips a reading screen mutes at first: what you play (the melody when the melody is scored,
 * the piano when the chords are) and your keyboard, whose own sound is enough.
 */
export function readingMutes(played: Played): Strip[] {
  return [...(played.melody ? ['melody' as const] : []), ...(played.chords ? ['comp' as const] : []), 'keyboard']
}

/** The label of the comp part, after the style's General MIDI program. */
export const compLabel = (program: number) => (program >= 24 && program <= 31 ? 'Guitar' : 'Piano')

/**
 * The volume of each MIDI channel from the mixer's parts (0 for a muted part), for the player and
 * the audio download. The count-in plays at the drums' level even when the drums are muted.
 */
export function channelVolumes(volumes: Record<Part, number>, muted: Record<Part, boolean>): Record<number, number> {
  return {
    ...Object.fromEntries((Object.keys(CHANNELS) as Part[]).map((part) => [CHANNELS[part], muted[part] ? 0 : volumes[part]])),
    [COUNT_IN_CHANNEL]: volumes.drums,
  }
}

/**
 * Hold the Mixer of a mode (`mode`: the screen) and apply it to the player once it is ready. The
 * screen mutes `muted` at first (a part it does not play, or what you play on it); a mute you
 * change is kept for the mode, until the screen's default for that part changes (another Scoring,
 * a chart with or without a melody). A lesson step may ask for more parts muted (`mutedAtFirst`):
 * they are muted for that visit, and the mutes of the visit are not kept. Returns the props of the
 * Mixer popover, given the comp instrument's General MIDI program.
 */
export function useMixer(playerRef: RefObject<Player | null>, readiness: Readiness,
  options: { mode: string; muted?: readonly Strip[]; mutedAtFirst?: readonly Part[] }) {
  const { mode, muted: mutes = [], mutedAtFirst = [] } = options
  const lessonMutes = mutedAtFirst.length > 0
  const defaultKey = [...mutes, ...mutedAtFirst].sort().join(',')
  const [volumes, setVolumes] = useState(loadLevels)
  const [changes, setChanges] = useState<Partial<Record<Part, boolean>>>(() => lessonMutes ? {} : loadChanges(mode))
  const [sync, setSync] = useState(() => loadJson(SYNC_KEY, 0, isSync))
  const [master, setMaster] = useState(() => loadJson(MASTER_KEY, 100, isLevel))
  // The melody's instrument (the Melody button's menu), kept from one screen to the next
  const [instrument, setInstrument] = useState<MelodyInstrument>(melodyInstrument)
  const [masterMuted, setMasterMuted] = useState(false)
  const keyboard = useKeyboardMode(mode, !mutes.includes('keyboard'))
  const defaults = Object.fromEntries(STRIPS.map((strip) =>
    [strip, mutes.includes(strip) || mutedAtFirst.includes(strip as Part)])) as Record<Strip, boolean>
  const muted = { ...defaults, ...changes, keyboard: !keyboard.on } as Record<Strip, boolean>

  // A part whose default changes (another Scoring, another chart) takes its new default
  const lastDefaults = useRef(defaults)
  useEffect(() => {
    const was = lastDefaults.current
    lastDefaults.current = defaults
    const moved = PARTS.filter((part) => was[part] !== defaults[part])
    if (moved.length) setChanges((all) => Object.fromEntries(Object.entries(all).filter(([part]) => !moved.includes(part as Part))))
    // defaults is read through defaultKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultKey])
  const level = useCallback(() => playerRef.current?.level() ?? { peak: -100, rms: -100 }, [playerRef])

  const partMutes = PARTS.map((part) => muted[part]).join(',')
  useEffect(() => {
    saveJson(LEVELS_KEY, volumes)
    if (!lessonMutes) saveJson(MUTES_KEY(mode), changes)
    const player = playerRef.current
    if (!player || readiness.kind !== 'ready') return
    for (const [channel, volume] of Object.entries(channelVolumes(volumes, muted))) player.setVolume(Number(channel), volume)
    // muted is read through partMutes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerRef, volumes, changes, partMutes, readiness.kind, mode, lessonMutes])

  // The player plays the melody on the instrument chosen, whatever the song's own asks
  useEffect(() => {
    saveMelodyInstrument(instrument)
    const player = playerRef.current
    if (player && readiness.kind === 'ready') player.setProgram(CHANNELS.melody, melodyInstrumentProgram(instrument))
  }, [playerRef, instrument, readiness.kind])

  // A positive Sync hears the band later: the highlight and the judging of your notes wait for it
  useEffect(() => {
    saveJson(SYNC_KEY, sync)
    playerRef.current?.setLatencyOffset(sync)
  }, [playerRef, sync, readiness.kind])

  useEffect(() => {
    saveJson(MASTER_KEY, master)
    playerRef.current?.setMasterVolume(masterMuted ? 0 : master)
  }, [playerRef, master, masterMuted, readiness.kind])

  return (compProgram: number) => ({
    labels: { bass: 'Bass', comp: compLabel(compProgram), melody: 'Melody', drums: 'Drums', keyboard: 'Keyboard' } as Record<Strip, string>,
    volumes: { ...volumes, keyboard: keyboard.volume } as Record<Strip, number>,
    muted,
    defaults,
    onVolume: (strip: Strip, v: number) => {
      if (strip === 'keyboard') setKeyboardSound({ volume: v })
      else setVolumes((all) => ({ ...all, [strip]: v }))
    },
    onMute: (strip: Strip) => {
      if (strip === 'keyboard') setKeyboardSound({ on: !keyboard.on })
      else setChanges((all) => {
        const next = { ...all }
        if (!muted[strip] === defaults[strip]) delete next[strip]
        else next[strip] = !muted[strip]
        return next
      })
    },
    master,
    masterMuted,
    onMaster: setMaster,
    onMasterMute: () => setMasterMuted((m) => !m),
    sync,
    onSync: setSync,
    // The delay check's clicks, through the band's output (none before the sounds are loaded)
    playClicks: (count: number, interval: number) => playerRef.current?.playClicks(count, interval) ?? Promise.resolve([]),
    level,
    melodyInstrument: instrument,
    onMelodyInstrument: setInstrument,
  })
}
