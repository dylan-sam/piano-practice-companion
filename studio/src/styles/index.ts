import type { BassPart, CompHit, CompPhrase, DrumHit, StyleDefinition } from './types'
import type { DrumName } from './drums'
import { JAZZ_WALTZ } from './jazzWaltz'
import { BALLAD_PHRASES, BOSSA_PHRASES, SWING_PHRASES } from './phrases'
import { longGroups } from '../engine/meter'
import type { Chart } from '../music/chart'

// The presets: the project's accompaniment styles; and the band an exercise brings (EXERCISE_STYLES), in no menu.
const hit = (at: number, drum: DrumName, velocity: number): DrumHit => [at, drum, velocity]
const countIn: DrumHit[] = [0, 1, 2, 3].map((at) => hit(at, 'sidestick', 70))

const walking: BassPart = { mode: 'walking', program: 32, range: [28, 55] }
const rootFifth: BassPart = {
  mode: 'pattern', program: 33, range: [28, 52], patterns: {
    '4': [[{ at: 0, dur: 0.9, tone: 'R' }, { at: 1, dur: 0.9, tone: '5' },
      { at: 2, dur: 0.9, tone: 'R' }, { at: 3, dur: 0.9, tone: '5' }]],
    '2': [[{ at: 0, dur: 0.9, tone: 'R' }, { at: 1, dur: 0.9, tone: '5' }]],
    '1': [[{ at: 0, dur: 0.9, tone: 'R' }]],
  },
}
const bossaBass: BassPart = {
  mode: 'pattern', program: 32, range: [28, 52], patterns: {
    '4': [[{ at: 0, dur: 1.4, tone: 'R' }, { at: 1.5, dur: 0.4, tone: '5-' },
      { at: 2, dur: 1.4, tone: '5-' }, { at: 3.5, dur: 0.4, tone: 'R' }]],
    '2': [[{ at: 0, dur: 1.4, tone: 'R' }, { at: 1.5, dur: 0.4, tone: '5-' }]],
    '1': [[{ at: 0, dur: 0.9, tone: 'R' }]],
  },
}
const balladBass: BassPart = {
  mode: 'pattern', program: 32, range: [28, 52], patterns: {
    '4': [[{ at: 0, dur: 2.8, tone: 'R' }, { at: 3, dur: 0.9, tone: '5' }]],
    '2': [[{ at: 0, dur: 1.8, tone: 'R' }]],
    '1': [[{ at: 0, dur: 0.9, tone: 'R' }]],
  },
}

// The styles that comp in phrases, by id
const PHRASES: Record<string, CompPhrase[]> = { swing: SWING_PHRASES, ballad: BALLAD_PHRASES, 'bossa-nova': BOSSA_PHRASES }

// Build a style definition from its parts
function makeStyle(
  id: string, name: string, family: StyleDefinition['family'], swing: number,
  tempo: number, bass: BassPart, chords: CompHit[][], drums: DrumHit[],
): StyleDefinition {
  // Compose bass, chord and percussion parts into a selectable style.
  return {
    id, name, family, swing, tempo: { default: tempo, min: 40, max: 300 }, bass,
    comp: { program: 0, voicing: 'rootless', velocity: [56, 75], pedal: id === 'ballad',
      // Comping in phrases over several bars (engine/phrases.ts), from OpenStand
      ...(PHRASES[id] ? { phrases: { '4': PHRASES[id] } } : {}),
      // A chord of 3 beats (3/4) plays beats 1, 2 and 4 of these 4-beat rhythms (meter.ts), so no hit
      // falls on the next bar's downbeat
      rhythms: { '4': chords, '2': [[[0, 0.8]]], '1': [[[0, 0.7]]] } },
    drums: { kit: family === 'jazz' ? 32 : 0, countIn,
      grooves: { middle: [{ bars: 1, hits: drums }] },
      ending: [hit(0, 'kick', 85), hit(0, 'crash', 90)] },
  }
}

// The swing ride in other meters: the bar's groups of beats (longGroups: 5/4 is 3 + 2, 6/4 is
// 3 + 3, 7/4 is 4 + 3; 3/4 is one group of 3), each accented on its second beat, so the
// downbeat is never softer than the beats after it. A group of 3 or 4 plays the first beats of
// the 4/4 bar; a group of 2 plays its beats 3 and 4 (the accent on 4).
const SWING_FIT: Partial<Record<number, number[]>> = Object.fromEntries([3, 5, 6, 7].map((beats) =>
  [beats, (longGroups(beats) ?? [beats]).flatMap((group) => group === 2 ? [2, 3] : Array.from({ length: group }, (_, beat) => beat))]))

/** A style whose drums fit other meters in their own order (DrumPart.fit). */
const withDrumFit = (style: StyleDefinition, fit: Partial<Record<number, number[]>>): StyleDefinition =>
  ({ ...style, drums: { ...style.drums, fit } })

/**
 * Baroque: the band of Unit 11's preludes and Bach pieces, also a style of every menu; straight and
 * quiet. The bass is a piano bass note held for each half bar, as in Bach's figuration preludes; the
 * comp (Held chords) is a close chord held for the bar, and its piano patterns are the basso
 * continuo (a chord on each beat) and Bach's figure (the chord broken in sixteenths); the drums
 * only keep a soft pulse (a closed hi-hat on each beat).
 */
const BAROQUE: StyleDefinition = {
  id: 'baroque', name: 'Baroque', family: 'pop', swing: 0.5, tempo: { default: 60, min: 40, max: 300 },
  bass: { mode: 'pattern', program: 0, range: [36, 55], patterns: {
    '4': [[{ at: 0, dur: 1.95, tone: 'R' }, { at: 2, dur: 1.95, tone: 'R', vel: 80 }]],
    '3': [[{ at: 0, dur: 2.95, tone: 'R' }]], // 3/4: held for the bar (the Prelude BWV 999, the Minuet)
    '2': [[{ at: 0, dur: 1.95, tone: 'R' }]],
    '1': [[{ at: 0, dur: 0.95, tone: 'R' }]],
  } },
  comp: { program: 0, voicing: 'close', velocity: [48, 60], pedal: true, rhythms: { '4': [[[0, 3.9]]], '2': [[[0, 1.9]]], '1': [[[0, 0.9]]] } },
  drums: { kit: 0, countIn, grooves: { middle: [{ bars: 1, hits: [0, 1, 2, 3].map((at) => hit(at, 'hhClosed', at ? 24 : 32)) }] }, ending: [] },
}

export const STYLES: StyleDefinition[] = [
  // Swing: the ride accented on 2 and 4 with the hi-hat, its skip notes soft
  withDrumFit(makeStyle('swing', 'Swing', 'jazz', 0.66, 140, walking,
    [[[0, 1.4], [1.5, 0.5]], [[1.5, 0.5], [3, 0.8]], [[0, 0.7], [2.5, 0.9]]],
    [hit(0, 'kick', 35), hit(0, 'ride', 62), hit(1, 'ride', 94), hit(1.5, 'ride', 44),
      hit(1, 'hhPedal', 72), hit(2, 'kick', 35), hit(2, 'ride', 62),
      hit(3, 'ride', 94), hit(3.5, 'ride', 44), hit(3, 'hhPedal', 72),
      [1.5, 'snare', 45, 0.15]]), SWING_FIT),
  JAZZ_WALTZ,
  makeStyle('blues', 'Blues', 'pop', 0.66, 120, rootFifth,
    [[[0, 0.8], [2, 0.8]], [[1, 0.8], [3, 0.8]]],
    [hit(0, 'kick', 68), hit(0, 'hhClosed', 42), hit(1, 'snare', 60),
      hit(1.5, 'hhClosed', 38), hit(2, 'kick', 62), hit(2, 'hhClosed', 41),
      hit(3, 'snare', 64), hit(3.5, 'hhClosed', 38)]),
  makeStyle('bossa-nova', 'Bossa Nova', 'latin', 0.5, 130, bossaBass,
    [[[0, 0.8], [1.5, 0.4], [3, 0.8]], [[0.5, 0.5], [2, 0.8], [3.5, 0.4]]],
    [hit(0, 'kick', 59), hit(0, 'hhClosed', 37), hit(1, 'hhClosed', 30),
      hit(1.5, 'sidestick', 41), hit(2, 'kick', 53), hit(2, 'hhClosed', 38),
      hit(3, 'hhClosed', 30), hit(3.5, 'sidestick', 43)]),
  makeStyle('latin', 'Latin', 'latin', 0.5, 120, bossaBass,
    [[[0, 0.65], [1.5, 0.45], [2.5, 0.45]], [[0.5, 0.5], [2, 0.6], [3.5, 0.4]]],
    [hit(0, 'kick', 60), hit(0, 'hhClosed', 36), hit(1, 'sidestick', 44),
      hit(1.5, 'hhClosed', 34), hit(2, 'kick', 52), hit(2, 'hhClosed', 36),
      hit(2.5, 'sidestick', 42), hit(3, 'hhClosed', 37), hit(3.5, 'sidestick', 45)]),
  makeStyle('straight pop/rock', 'Straight Pop/Rock', 'pop', 0.5, 110, rootFifth,
    [[[0, 0.9], [2, 0.9]], [[0, 0.8], [2.5, 0.8]]],
    [hit(0, 'kick', 84), hit(0, 'hhClosed', 43), hit(0.5, 'hhClosed', 36),
      hit(1, 'snare', 78), hit(1, 'hhClosed', 44), hit(1.5, 'hhClosed', 35),
      hit(2, 'kick', 76), hit(2, 'hhClosed', 44), hit(2.5, 'hhClosed', 35),
      hit(3, 'snare', 81), hit(3, 'hhClosed', 46), hit(3.5, 'hhClosed', 35)]),
  BAROQUE,
  makeStyle('ballad', 'Ballad', 'pop', 0.5, 75, balladBass,
    [[[0, 2.8], [3, 0.9]], [[0, 3.8]]],
    [hit(0, 'kick', 55), hit(0, 'hhClosed', 31), hit(1, 'hhClosed', 27),
      hit(2, 'snare', 48), hit(2, 'hhClosed', 32), hit(3, 'hhClosed', 28)]),
]


// The styles saved from the Pattern Creator ("my:..."), found by library/myStyles.ts, which sets
// this when the app starts (styles cannot import it: it reads the styles)
let savedStyle: (id: string) => StyleDefinition | undefined = () => undefined

/** Let getStyle find the saved styles too. */
export function findSavedStylesWith(find: (id: string) => StyleDefinition | undefined): void {
  savedStyle = find
}

// A style by id: a built-in one, or one saved from the Pattern Creator (swing when unknown)
export function getStyle(id: string): StyleDefinition {
  // Fall back to swing for charts referring to a removed preset.
  return STYLES.find((style) => style.id === id) ?? savedStyle(id) ?? STYLES[0]
}

/**
 * The style a song starts with: a song in 3/4 is played as a Jazz Waltz, whatever its chart
 * says (a 3/4 swing, ballad or folk tune alike), except a piece with its own band (Baroque); other
 * songs take their chart's style.
 */
export function styleForChart(chart: Pick<Chart, 'style' | 'time'>): string {
  // The band a piece brings (the Baroque band of Unit 11's Bach pieces) plays its 3/4 as it is
  if (chart.style === BAROQUE.id) return chart.style
  return chart.time?.[0] === 3 && chart.time[1] === 4 ? JAZZ_WALTZ.id : chart.style
}

export type { StyleDefinition } from './types'
