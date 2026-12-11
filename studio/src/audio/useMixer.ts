// The band's mixer state, for every screen that plays the band (Studio, exercises), kept by mode.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { midiState, subscribeMidiState } from './midiConnection'
import { CHANNELS, type Part } from '../engine/arrange'
import { melodyInstrument, melodyInstrumentProgram, saveMelodyInstrument, type MelodyInstrument } from './melodyInstrument'
import { loadJson, saveJson } from '../library/storage'
import type { Readiness } from '../ui/Transport'
import type { Player } from './player'

// Kept in the browser. The levels and mutes are kept for each mode (screen) apart, so going back
// to a mode finds them as they were left; the master volume and the Sync depend on the speakers or
// headphones, the same everywhere
const MASTER_KEY = 'eartraining:master-volume'
const MODE_KEY = (mode: string) => `eartraining:mixer:${mode}` // a mode's levels and mutes
const OLD_VOLUMES_KEY = 'eartraining:part-volumes' // the levels kept before they were kept by mode
const SYNC_KEY = 'eartraining:sync-ms' // the delay of the speakers or headphones (Bluetooth), in ms
/** The range of the Sync slider, in milliseconds. */
export const SYNC_RANGE = 300
/** The band's parts, and the band with a melody (lead sheets, melodies played or dictated). */
export const BAND_PARTS: Part[] = ['bass', 'comp', 'drums']
export const MELODY_PARTS: Part[] = ['bass', 'comp', 'melody', 'drums']
const DEFAULT_VOLUMES: Record<Part, number> = { bass: 110, comp: 85, melody: 100, drums: 95 }
const UNMUTED: Record<Part, boolean> = { bass: false, comp: false, melody: false, drums: false }

/** A mode's mixer as kept: its levels and mutes. */
interface ModeMix { volumes: Record<Part, number>; muted: Record<Part, boolean> }

// Whether a stored value is a valid Sync delay
const isSync = (v: unknown) => typeof v === 'number' && Math.abs(v) <= SYNC_RANGE
// Whether a stored value is a valid channel level
const isLevel = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 127
// Whether a stored value is a valid set of channel levels; a part saved before it existed is absent
const isVolumes = (v: unknown) =>
  typeof v === 'object' && v !== null &&
  (Object.keys(DEFAULT_VOLUMES) as Part[]).every((p) => (v as Record<string, unknown>)[p] === undefined || isLevel((v as Record<string, unknown>)[p]))
// Whether a stored value is a valid set of mutes (parts absent are not muted)
const isMutes = (v: unknown) =>
  typeof v === 'object' && v !== null && Object.values(v as Record<string, unknown>).every((m) => typeof m === 'boolean')
// Whether a stored value is a mode's mixer
const isModeMix = (v: unknown) => typeof v === 'object' && v !== null && isVolumes((v as ModeMix).volumes) && isMutes((v as ModeMix).muted)

/** A mode's levels and mutes as last left (the levels kept before modes, at first), parts added since at their default. */
function loadModeMix(mode: string): ModeMix {
  const old = loadJson(OLD_VOLUMES_KEY, DEFAULT_VOLUMES, isVolumes)
  const kept = loadJson<ModeMix | null>(MODE_KEY(mode), null, isModeMix)
  const parts = Object.keys(DEFAULT_VOLUMES) as Part[]
  const pick = <T,>(from: Partial<Record<string, T>> | undefined, fallback: Record<Part, T>) =>
    Object.fromEntries(parts.map((part) => [part, from?.[part] ?? fallback[part]])) as Record<Part, T>
  return { volumes: pick(kept?.volumes ?? old, DEFAULT_VOLUMES), muted: pick(kept?.muted, UNMUTED) }
}

/** What the person plays on a MIDI keyboard on a reading screen (its Scoring): the melody, the chords, or both. */
export interface Played { melody: boolean; chords: boolean }

/** The label of the comp part, after the style's General MIDI program. */
export const compLabel = (program: number) => (program >= 24 && program <= 31 ? 'Guitar' : 'Piano')

/** The volume of each MIDI channel from the mixer's parts (0 for a muted part), for the player and the audio download. */
export function channelVolumes(volumes: Record<Part, number>, muted: Record<Part, boolean>): Record<number, number> {
  return Object.fromEntries((Object.keys(CHANNELS) as Part[]).map((part) => [CHANNELS[part], muted[part] ? 0 : volumes[part]]))
}

/**
 * Hold the part volumes, mutes and master volume of a mode (`mode`: the screen, kept apart), and
 * apply them to the player once it is ready. Returns the props of the Mixer popover, given the comp
 * instrument's General MIDI program. A lesson step may ask for some parts muted (`mutedAtFirst`):
 * they are muted for that visit, and the mutes of the visit are not kept. On a reading screen
 * (`played`: what its Scoring checks), with a MIDI keyboard connected, the parts you play are muted
 * because the keyboard sounds them: the melody when the melody is scored, the piano when the chords
 * are. A change of Scoring (or a keyboard connected) mutes them again; a part muted that way is
 * turned back on when it is no longer played or the keyboard disconnects. You can still turn any
 * part on or off in the Mixer.
 */
export function useMixer(playerRef: RefObject<Player | null>, readiness: Readiness,
  options: { mode: string; mutedAtFirst?: readonly Part[]; played?: Played }) {
  const { mode, mutedAtFirst = [], played } = options
  const lessonMutes = mutedAtFirst.length > 0
  const [volumes, setVolumes] = useState(() => loadModeMix(mode).volumes)
  const [muted, setMuted] = useState(() => lessonMutes
    ? { ...UNMUTED, ...Object.fromEntries(mutedAtFirst.map((part) => [part, true])) }
    : loadModeMix(mode).muted)
  const [sync, setSync] = useState(() => loadJson(SYNC_KEY, 0, isSync))
  const [master, setMaster] = useState(() => loadJson(MASTER_KEY, 100, isLevel))
  // The melody's instrument (the Melody button's menu), kept from one screen to the next
  const [instrument, setInstrument] = useState<MelodyInstrument>(melodyInstrument)
  const [masterMuted, setMasterMuted] = useState(false)
  // A MIDI keyboard connected sounds what you play: those parts of the band are muted
  const keyboard = useSyncExternalStore(subscribeMidiState, () => midiState().devices.length > 0, () => false)
  const autoMuted = useRef<Set<Part>>(new Set()) // the parts muted for the keyboard, not by hand
  const playsMelody = !!played?.melody
  const playsChords = !!played?.chords
  useEffect(() => {
    const wanted: Partial<Record<Part, boolean>> = { melody: keyboard && playsMelody, comp: keyboard && playsChords }
    setMuted((was) => {
      const next = { ...was }
      for (const [part, plays] of Object.entries(wanted) as [Part, boolean][]) {
        if (plays && !was[part]) { next[part] = true; autoMuted.current.add(part) }
        else if (!plays && autoMuted.current.has(part)) { next[part] = false; autoMuted.current.delete(part) }
      }
      return next.melody === was.melody && next.comp === was.comp ? was : next
    })
    // played is read through playsMelody and playsChords
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboard, playsMelody, playsChords])
  const level = useCallback(() => playerRef.current?.level() ?? { peak: -100, rms: -100 }, [playerRef])

  useEffect(() => {
    // The mode's levels kept, and its mutes unless a lesson step set them for this visit
    // (a part muted for the keyboard is kept as it was before, on)
    const byHand = { ...muted, ...Object.fromEntries([...autoMuted.current].map((part) => [part, false])) }
    saveJson(MODE_KEY(mode), { volumes, muted: lessonMutes ? loadModeMix(mode).muted : byHand })
    const player = playerRef.current
    if (!player || readiness.kind !== 'ready') return
    for (const [channel, volume] of Object.entries(channelVolumes(volumes, muted))) player.setVolume(Number(channel), volume)
  }, [playerRef, volumes, muted, readiness.kind, mode, lessonMutes])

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
    labels: { bass: 'Bass', comp: compLabel(compProgram), melody: 'Melody', drums: 'Drums' },
    volumes,
    muted,
    onVolume: (part: Part, v: number) => setVolumes((all) => ({ ...all, [part]: v })),
    onMute: (part: Part) => {
      autoMuted.current.delete(part) // turned on or off by hand: the keyboard rule leaves it alone
      setMuted((all) => ({ ...all, [part]: !all[part] }))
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
