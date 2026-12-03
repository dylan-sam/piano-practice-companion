// The delay check (Mixer > Sync): the band's output plays a few clicks, the player plays a key
// (or taps) on each, and the average lateness of the keys behind what the device reports as the
// moment each click is heard is the delay it does not report (Bluetooth speakers and headphones):
// the Sync.

/** The clicks of a check: how many, how far apart (seconds), and how many at the start are only to find the beat. */
export const CHECK_CLICKS = 10
export const CHECK_INTERVAL = 60 / 90
export const WARM_UP_CLICKS = 2
// Fewer keys than this on the counted clicks: no result
const MIN_KEYS = 4

/**
 * The Sync from the moments each click was heard and the moments keys were played (both in
 * performance.now() milliseconds): each key goes with the nearest click within half a beat, the
 * first clicks are left out, and the middle value of the keys' lateness (rounded to 10 ms, within
 * ±`range`) is the Sync. Null when too few keys went with a click.
 */
export function syncFromKeys(heard: readonly number[], keys: readonly number[], interval: number, range: number): number | null {
  const half = (interval * 1000) / 2
  const late: number[] = []
  for (const click of heard.slice(WARM_UP_CLICKS)) {
    const near = keys.filter((key) => Math.abs(key - click) < half)
    if (!near.length) continue
    late.push(near.reduce((best, key) => (Math.abs(key - click) < Math.abs(best - click) ? key : best)) - click)
  }
  if (late.length < MIN_KEYS) return null
  late.sort((a, b) => a - b)
  const middle = late.length % 2 ? late[(late.length - 1) / 2] : (late[late.length / 2 - 1] + late[late.length / 2]) / 2
  return Math.max(-range, Math.min(range, Math.round(middle / 10) * 10))
}
