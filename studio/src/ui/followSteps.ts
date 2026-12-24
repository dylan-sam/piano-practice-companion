// How finely the players follow the band (from OpenStand #229): four times a beat. Drawing the
// whole screen again sixty times a second would keep a phone busy for nothing; what moves in
// between (the highlighter) is left to the browser (Highlight.tsx).

/** The steps of a beat the players follow. */
export const FOLLOW_STEPS = 4

/** The step a beat falls in. */
const stepOf = (beat: number) => Math.floor(beat * FOLLOW_STEPS + 1e-6)

/** Where the step a beat falls in ends, in beats: where the highlighter is headed. */
export const stepEnd = (beat: number): number => (stepOf(beat) + 1) / FOLLOW_STEPS

/** Whether two playing positions look the same on screen (same bar, same step of the beat), so nothing has to be drawn again. */
export function sameMoment<T extends { beatInBar: number }>(a: T | null, b: T | null): boolean {
  if (!a || !b) return a === b
  if (stepOf(a.beatInBar) !== stepOf(b.beatInBar)) return false
  return (Object.keys({ ...a, ...b }) as (keyof T)[]).every((key) => key === 'beatInBar' || a[key] === b[key])
}
