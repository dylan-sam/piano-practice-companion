// Comping phrases for the swing, ballad and bossa styles, from OpenStand's styles/phrases.ts (#201).
// Each line is one bar: [position, length] in beats, an optional third number is the velocity.
// 3.5 is a push into the next bar; [] lets the bar breathe.

import type { CompPhrase } from './types'

/** Medium swing: short figures and answers, held chords to rest on, room left for the soloist. */
export const SWING_PHRASES: CompPhrase[] = [
  // Charleston, repeated and then turned round
  [[[0, 0.9], [1.5, 0.4]], [[0, 0.9], [1.5, 0.4]], [[1, 0.4], [2.5, 0.9]], [[3.5, 0.4]]],
  // The same figure moved through the bar
  [[[0.5, 0.4], [2, 0.4]], [[1.5, 0.4], [3, 0.4]], [[0.5, 0.4], [2, 0.4]], [[1.5, 1.8]]],
  // Two pushes, then land and hold
  [[[1.5, 0.4], [3.5, 0.9]], [[1.5, 0.4], [3.5, 0.9]], [[2, 1.6]], []],
  // Held chord, stab in answer
  [[[0, 3.2]], [[2.5, 0.4]], [[0, 3.2]], [[1.5, 0.4], [2.5, 0.4]]],
  // Off-beats answering each other across the barline
  [[[1.5, 0.4], [2.5, 0.4]], [[3.5, 2.2]], [[2.5, 0.4]], [[1.5, 0.4], [3.5, 0.4]]],
  // On two and four, like a big-band shout played softly
  [[[1, 0.4], [3, 0.4]], [[1, 0.4], [2.5, 0.9]], [[1, 0.4], [3, 0.4]], [[0.5, 0.4], [1.5, 1.4]]],
  // Two-bar idea with a long tail
  [[[0, 0.4], [1, 0.4], [2.5, 1.8]], [[1.5, 0.9]]],
  // Mostly space
  [[[0, 1.4]], [[2.5, 0.4]], [], [[1.5, 0.9]]],
  // Three against four
  [[[0, 0.4], [1.5, 0.4], [3, 0.4]], [[0.5, 0.4], [2, 0.4], [3.5, 0.9]], [[2.5, 0.9]], [[1, 1.8]]],
]

/** Ballad: whole and half notes, with an occasional soft reply. */
export const BALLAD_PHRASES: CompPhrase[] = [
  [[[0, 3.8]], [[0, 1.9], [2, 1.8]], [[0, 3.8]], [[0, 2.4], [2.5, 1.4]]],
  [[[0, 1.4], [1.5, 2.3]], [[0, 3.8]], [[0, 1.4], [1.5, 2.3]], [[0, 2.8], [3, 0.9]]],
  [[[0, 2.8], [3, 0.9]], [[0, 3.8]], [[1, 2.8]], [[0, 3.8]]],
  [[[0, 3.8]], [[0.5, 3.2]]],
  [[[0, 2.4], [2.5, 0.9]], [[0, 3.8]], [[0, 1.9], [2, 1.8]], [[0, 3.8]]],
]

/** Bossa nova: syncopated two-bar guitar figures, on the side of the clave the cross-stick leaves open. */
export const BOSSA_PHRASES: CompPhrase[] = [
  [[[0, 0.4], [1.5, 0.4], [3, 0.4]], [[0.5, 0.4], [2, 0.4], [3.5, 0.9]]],
  [[[0, 0.4], [1.5, 0.9], [3, 0.4]], [[1, 0.4], [2.5, 0.9]]],
  [[[1, 0.4], [2.5, 0.4], [3.5, 0.9]], [[1, 0.4], [2.5, 0.9]]],
  [[[0, 0.4], [1, 0.4], [2.5, 0.4], [3.5, 0.9]], [[1, 0.4], [2, 0.4], [3.5, 0.9]]],
  [[[0, 1.4], [1.5, 1.4], [3, 0.4]], [[0.5, 0.4], [1.5, 1.4], [3.5, 0.4]]],
]
