// Survival, the rules: enemies carry what must be played to destroy them (a chord, a scale run or
// an interval, written on them), the keys played are read as chords, runs and intervals, the four
// chord families are weapons with a cooldown, chords moving round the cycle of fifths make combos
// whose effect grows with their length, and level-ups offer upgrades. The game screen
// (SurvivalGame.tsx) draws and moves everything; what is decided is here.

import { matchesPlayedChord } from '../../exercises/sightReading'
import { noteName, parseChord, type Chord } from '../../music/chords'
import { scaleName } from '../../music/scales'
import { symbolText } from '../../music/chordText'
import type { GameSpeed } from '../speed'
import { focusPick } from '../mistakes'

export type EnemyKind = 'chord' | 'scale' | 'interval'

/** What must be played to destroy an enemy, and its label. */
export interface Target {
  kind: EnemyKind
  label: string
  item: string // what is remembered when it is missed (mistakes.ts): "chord:<root>:<type>", "scale:<root>:<scale>", "interval:<semitones>:<up|down>"
  symbol?: string // a chord, in chord notation (C7, F-7, Bbh7)
  scale?: { root: number; steps: number[] } // a scale: its root's pitch class and steps
  interval?: { from: number; semitones: number; up: boolean } // the first note's pitch class, the interval and its direction
}

// The chord types enemies carry, in chord notation, and their family (the weapon they fire)
export const CHORD_TYPES = [
  { suffix: '', family: 'major', group: 'triads' }, { suffix: '-', family: 'minor', group: 'triads' },
  { suffix: 'o', family: 'diminished', group: 'triads' }, { suffix: '^7', family: 'major', group: 'sevenths' },
  { suffix: '-7', family: 'minor', group: 'sevenths' }, { suffix: '7', family: 'dominant', group: 'sevenths' },
  { suffix: 'h7', family: 'diminished', group: 'sevenths' },
] as const
export type Family = 'major' | 'minor' | 'dominant' | 'diminished'
export const FAMILIES: Family[] = ['major', 'minor', 'dominant', 'diminished']

// The scales scale enemies carry (named as the chord helper names them, music/scales.ts)
export const SCALES: number[][] = [
  [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 4, 6, 7, 9, 11],
  [0, 2, 4, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10], [0, 1, 3, 5, 6, 8, 10], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10],
]
export const RUN_LENGTH = 5 // notes of a scale in a row, up or down
const RUN_GAP_MS = 1500 // the most between two notes of a run or an interval

// m minor, M major, P perfect; the tritone (three whole tones, C to F♯) written out
export const INTERVAL_NAMES = ['', 'm2', 'M2', 'm3', 'M3', 'P4', 'tritone', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8']

/** What enemies may carry, kept on this device. */
export interface SurvivalSettings {
  kinds: EnemyKind[]
  sevenths: boolean // chords: 7th chords as well as triads
  roots: 'naturals' | 'all' // the roots: C D E F G A B only, or all twelve
  practice: boolean // enemies do no harm
  speed?: GameSpeed // how fast enemies come (before it existed: normal)
  focus?: boolean // enemies carry the chords, scales and intervals missed more often (mistakes.ts)
}
export const DEFAULT_SURVIVAL: SurvivalSettings = { kinds: ['chord', 'scale', 'interval'], sevenths: true, roots: 'naturals', practice: false, speed: 'normal' }


/** Whether a stored value is Survival's settings. */
export function isSurvivalSettings(value: unknown): value is SurvivalSettings {
  const v = value as Partial<SurvivalSettings> | null
  return !!v && Array.isArray(v.kinds) && typeof v.sevenths === 'boolean' && (v.roots === 'naturals' || v.roots === 'all') && typeof v.practice === 'boolean'
}

const NATURALS = [0, 2, 4, 5, 7, 9, 11]

/** A name for a pitch class, flats for the black keys (as lead sheets mostly write them). */
const pcName = (pc: number) => noteName(pc, true).replace('b', '♭')

/** A chord target: a root (pitch class) and a chord type (index in CHORD_TYPES). */
function chordTarget(root: number, type: number): Target {
  const symbol = `${noteName(root, true)}${CHORD_TYPES[type].suffix}`
  return { kind: 'chord', symbol, label: symbolText(symbol), item: `chord:${root}:${type}` }
}

/** A scale target: a root (pitch class) and a scale (index in SCALES). */
function scaleTarget(root: number, scale: number): Target {
  const steps = SCALES[scale]
  const name = scaleName(steps).replace(' (natural minor)', '')
  return { kind: 'scale', scale: { root, steps }, label: `${pcName(root)} ${name}`, item: `scale:${root}:${scale}` }
}

/** An interval target: its first note (pitch class), its size in semitones and its direction. */
function intervalTarget(from: number, semitones: number, up: boolean): Target {
  return { kind: 'interval', interval: { from, semitones, up }, label: `${pcName(from)}${intervalName(semitones, up)}`, item: `interval:${semitones}:${up ? 'up' : 'down'}` }
}

/** An interval's name with its direction, as enemies carry it (↑M3, ↓P5). */
const intervalName = (semitones: number, up: boolean) => `${up ? '↑' : '↓'}${INTERVAL_NAMES[semitones]}`

/** A random target of a kind (`random` gives numbers from 0 to 1). */
export function makeTarget(kind: EnemyKind, settings: SurvivalSettings, random: () => number = Math.random): Target {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]
  const root = settings.roots === 'naturals' ? pick(NATURALS) : Math.floor(random() * 12)
  if (kind === 'chord') {
    const types = CHORD_TYPES.flatMap((type, index) => (settings.sevenths || type.group === 'triads' ? [index] : []))
    return chordTarget(root, pick(types))
  }
  if (kind === 'scale') return scaleTarget(root, Math.floor(random() * SCALES.length))
  return intervalTarget(root, 1 + Math.floor(random() * 12), random() < 0.6)
}

/** A remembered item's parts: its kind and two numbers (root and type, or semitones and direction), or null. */
function parseItem(item: string): { kind: EnemyKind; a: number; b: number; up: boolean } | null {
  const match = /^(chord|scale|interval):(\d+):(\d+|up|down)$/.exec(item)
  if (!match) return null
  const kind = match[1] as EnemyKind
  const a = Number(match[2])
  const b = kind === 'interval' ? 0 : Number(match[3])
  const valid = kind === 'chord' ? a < 12 && b < CHORD_TYPES.length : kind === 'scale' ? a < 12 && b < SCALES.length : a >= 1 && a <= 12
  return valid ? { kind, a, b, up: match[3] === 'up' } : null
}

/** Whether the settings allow a remembered item (its kind chosen, its root and chord type allowed). */
export function itemAllowed(item: string, settings: SurvivalSettings): boolean {
  const parts = parseItem(item)
  if (!parts || !settings.kinds.includes(parts.kind)) return false
  if (parts.kind === 'interval') return true
  if (settings.roots === 'naturals' && !NATURALS.includes(parts.a)) return false
  return parts.kind !== 'chord' || settings.sevenths || CHORD_TYPES[parts.b].group === 'triads'
}

/** The target of a remembered item (an interval from a random first note), or null when it is not one. */
export function targetOfItem(item: string, settings: SurvivalSettings, random: () => number = Math.random): Target | null {
  const parts = parseItem(item)
  if (!parts) return null
  if (parts.kind === 'chord') return chordTarget(parts.a, parts.b)
  if (parts.kind === 'scale') return scaleTarget(parts.a, parts.b)
  const roots = settings.roots === 'naturals' ? NATURALS : Array.from({ length: 12 }, (_, pc) => pc)
  return intervalTarget(roots[Math.floor(random() * roots.length)], parts.a, parts.up)
}

/** A remembered item as "To work on" shows it: F♯ø7, G Locrian, ↓P5 (an interval from any note). */
export function itemLabel(item: string): string | null {
  const parts = parseItem(item)
  if (!parts) return null
  return parts.kind === 'interval' ? intervalName(parts.a, parts.up) : targetOfItem(item, DEFAULT_SURVIVAL)!.label
}

/**
 * The next enemy's target: with the focus on, often one of the mistakes the settings allow
 * (mistakes.ts focusPick), otherwise a random target of a kind chosen.
 */
export function nextTarget(settings: SurvivalSettings, mistakes: Record<string, number>, random: () => number = Math.random): Target {
  const item = settings.focus ? focusPick(mistakes, (candidate) => itemAllowed(candidate, settings), random) : null
  return (item && targetOfItem(item, settings, random)) || makeTarget(nextKind(settings.kinds, random), settings, random)
}

/**
 * A target's label as drawn, on one line or two: a chord or an interval on one (minor written −
 * or m; E↑M3), a scale as its root over its name ("F" over "Mixolydian").
 */
export function labelLines(target: Target, minor: '-' | 'm' = '-'): string[] {
  if (target.symbol) return [symbolText(target.symbol, minor)] // as the sheets write it (Display: C−7 or Cm7)
  if (target.scale) {
    const space = target.label.indexOf(' ')
    return [target.label.slice(0, space), target.label.slice(space + 1)]
  }
  return [target.label]
}


/** A key pressed: its pitch and when (performance.now() milliseconds). */
export interface Press { pitch: number; at: number }

/** The presses of a run so far: the last ones close enough together to belong to it. */
function recent(presses: readonly Press[], count: number): Press[] | null {
  if (presses.length < count) return null
  const last = presses.slice(-count)
  for (let i = 1; i < last.length; i++) if (last[i].at - last[i - 1].at > RUN_GAP_MS) return null
  return last
}

/**
 * Whether the last notes played run through a scale: RUN_LENGTH notes in a row, each the next
 * note of the scale up (or each the next one down), in any octave.
 */
export function playsRun(presses: readonly Press[], scale: { root: number; steps: number[] }): boolean {
  const run = recent(presses, RUN_LENGTH)
  if (!run) return false
  const degree = (pitch: number) => {
    const pc = ((pitch - scale.root) % 12 + 12) % 12
    const index = scale.steps.indexOf(pc)
    return index < 0 ? null : Math.floor((pitch - scale.root) / 12) * scale.steps.length + index
  }
  const degrees = run.map((press) => degree(press.pitch))
  if (degrees.some((d) => d === null)) return false
  const step = degrees[1]! - degrees[0]!
  return (step === 1 || step === -1) && degrees.every((d, i) => i === 0 || d! - degrees[i - 1]! === step)
}

/** Whether the last two notes played are an interval: its first note (any octave), then the interval up or down. */
export function playsInterval(presses: readonly Press[], interval: { from: number; semitones: number; up: boolean }): boolean {
  const pair = recent(presses, 2)
  if (!pair) return false
  const [a, b] = pair
  return ((a.pitch - interval.from) % 12 + 12) % 12 === 0 && b.pitch - a.pitch === (interval.up ? interval.semitones : -interval.semitones)
}

/** Whether what is played destroys an enemy: its chord held (any voicing), its run, its interval. */
export function destroys(target: Target, held: ReadonlySet<number>, presses: readonly Press[]): boolean {
  if (target.symbol) return held.size >= 3 && matchesPlayedChord(held, parseChord(target.symbol)!)
  if (target.scale) return playsRun(presses, target.scale)
  if (target.interval) return playsInterval(presses, target.interval)
  return false
}

/** The chord the keys held make (7th chords first, then triads), or null. */
export function heldChord(held: ReadonlySet<number>): { chord: Chord; family: Family; symbol: string } | null {
  if (held.size < 3) return null
  const order = held.size >= 4 ? ['^7', '-7', '7', 'h7', '', '-', 'o'] : ['', '-', 'o', '^7', '-7', '7', 'h7']
  for (const suffix of order) {
    for (let root = 0; root < 12; root++) {
      const symbol = `${noteName(root, true)}${suffix}`
      const chord = parseChord(symbol)!
      if (matchesPlayedChord(held, chord)) {
        const family = CHORD_TYPES.find((t) => t.suffix === suffix)!.family
        return { chord, family, symbol }
      }
    }
  }
  return null
}

// ---------- Weapons ----------

/** A weapon: the label of its circle, the chords that fire it, and what it does. */
export interface Weapon { family: Family; label: string; chords: string; text: string }
export const WEAPONS: Record<Family, Weapon> = {
  major: { family: 'major', label: 'Maj', chords: 'major chords (C, C△)', text: 'heals you and pushes the enemies near you back' },
  minor: { family: 'minor', label: 'min', chords: 'minor chords (C−, C−7)', text: 'slows every enemy down for 4 seconds' },
  dominant: { family: 'dominant', label: 'Dom', chords: 'dominant 7th chords (C7)', text: 'strikes the four enemies nearest you' },
  diminished: { family: 'diminished', label: 'Dim', chords: 'diminished and half-diminished chords (C°, Cø7)', text: 'a shield for 3 seconds, and two enemies gone' },
}
export const COOLDOWN_S = 8
export const SWITCH_BONUS_S = 2 // a different family than the last weapon fired takes this off every cooldown

/** The weapons' cooldowns (seconds left) after firing one: its own full, the others shorter if it is a new family. */
export function fireWeapon(cooldowns: Record<Family, number>, family: Family, last: Family | null, length: number): Record<Family, number> {
  const next = { ...cooldowns }
  if (last && last !== family) for (const f of FAMILIES) next[f] = Math.max(0, next[f] - SWITCH_BONUS_S)
  next[family] = length
  return next
}

// ---------- Combos ----------

/** A chord played, for the combos: its root, its family, and when. */
export interface Played { root: number; family: Family; at: number }
const COMBO_GAP_MS = 4000

/**
 * The chain of chords just played moving round the cycle of fifths (each root a 4th above the one
 * before: ii-V-I, vi-ii-V-I...) that the last chord ends, with a dominant chord in it: its length
 * (1 when there is none).
 */
export function comboLength(played: readonly Played[]): number {
  let length = 1
  let dominant = played.at(-1)?.family === 'dominant'
  for (let i = played.length - 1; i > 0; i--) {
    const [before, after] = [played[i - 1], played[i]]
    if (after.at - before.at > COMBO_GAP_MS || (after.root - before.root + 12) % 12 !== 5) break
    length++
    dominant ||= before.family === 'dominant'
  }
  return dominant ? length : 1
}

/** The Roman numerals of a combo, counted from its last chord (I when major, i when minor). */
export function comboName(played: readonly Played[], length: number): string {
  const chain = played.slice(-length)
  const last = chain.at(-1)!
  const NUMERALS = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII']
  return chain.map((p) => {
    const numeral = NUMERALS[(p.root - last.root + 12) % 12]
    return p.family === 'minor' || p.family === 'diminished' ? numeral.toLowerCase() : numeral
  }).join('–')
}

/** What a combo does, by its length: longer progressions hit harder. */
export interface ComboEffect { name: string; text: string; strikes: number; radius: number; heal: number; freeze: number; clear: boolean; doubleXp: number }
export function comboEffect(length: number): ComboEffect | null {
  if (length < 2) return null
  if (length === 2) return { name: 'Spark', text: 'strikes the three enemies nearest you', strikes: 3, radius: 0, heal: 0, freeze: 0, clear: false, doubleXp: 0 }
  if (length === 3) return { name: 'Shockwave', text: 'destroys every enemy near you and heals you', strikes: 0, radius: 0.35, heal: 15, freeze: 0, clear: false, doubleXp: 0 }
  if (length === 4) return { name: 'Fermata', text: 'stops time, then a wide shockwave', strikes: 0, radius: 0.6, heal: 20, freeze: 4, clear: false, doubleXp: 0 }
  return { name: 'Encore', text: 'clears the screen, and double XP for a while', strikes: 0, radius: 2, heal: 30, freeze: 2, clear: true, doubleXp: 15 }
}

// ---------- Level-ups ----------

export interface Upgrade { id: string; name: string; text: string }
export const UPGRADES: Upgrade[] = [
  { id: 'heart', name: 'Bigger heart', text: '+25 health, and all of it back' },
  { id: 'hands', name: 'Quick hands', text: 'weapon cooldowns 20% shorter' },
  { id: 'combo', name: 'Combo master', text: 'combos reach 30% further and last longer' },
  { id: 'magnet', name: 'Magnet', text: 'XP gems come from twice as far' },
  { id: 'tempo', name: 'Slower tempo', text: 'enemies 10% slower' },
  { id: 'splash', name: 'Chord splash', text: 'a destroyed enemy also destroys the ones touching it' },
  { id: 'regen', name: 'Second wind', text: 'win back 1 health a second' },
]

/** The XP needed to reach the next level from a level (1, 2, ...): a little more each time. */
export const xpFor = (level: number): number => 4 + level * 3

/** Three different upgrades to choose from. */
export function upgradeChoices(random: () => number = Math.random): Upgrade[] {
  const pool = [...UPGRADES]
  const out: Upgrade[] = []
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
  return out
}

// ---------- The waves ----------

export const WIN_SECONDS = 600 // survive ten minutes
export const BOSS_EVERY = 120

/** Seconds between two enemies at a time of the game: from 2.6 s down to 0.7 s over eight minutes. */
export const spawnGap = (seconds: number): number => Math.max(0.7, 2.6 - (seconds / 480) * 1.9)

/** How fast enemies come at a time of the game (field heights a second), faster as it goes on. */
export const enemySpeed = (seconds: number): number => 0.045 * (1 + seconds / 300)

/** The kind of the next enemy: one of those chosen, chords twice as often. */
export function nextKind(kinds: readonly EnemyKind[], random: () => number = Math.random): EnemyKind {
  const weighted = kinds.flatMap((kind) => (kind === 'chord' ? [kind, kind] : [kind]))
  return weighted[Math.floor(random() * weighted.length)] ?? 'chord'
}
