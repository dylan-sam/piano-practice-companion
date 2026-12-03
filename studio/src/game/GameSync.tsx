// The Sync under the falling notes and the Runner: the same setting as the Mixer's Sync (the
// speakers' or headphones' delay), at hand while playing. The games draw what is heard, so a
// Sync that is right makes a note reach the keyboard, or a crate reach the runner, as it sounds.
// The Delay check beside it measures it, as under the Mixer's Sync.

import { SYNC_RANGE } from '../audio/useMixer'
import { DelayCheck } from '../ui/DelayCheck'

const STEP = 10 // ms per press

/** The Sync stepper (later (+) when the picture comes before the sound, earlier (-) when after) and the Delay check. */
export function GameSync({ sync, onSync, playClicks }: {
  sync: number
  onSync: (ms: number) => void
  playClicks?: (count: number, interval: number) => Promise<number[]> // the band's clicks, for the Delay check
}) {
  const set = (ms: number) => onSync(Math.max(-SYNC_RANGE, Math.min(SYNC_RANGE, ms)))
  return (
    <div className="game-sync" role="group" aria-label="Sync">
      <span className="label">Sync</span>
      <button className="chip" onClick={() => set(sync - STEP)} aria-label="Sync earlier">−</button>
      <output>{sync > 0 ? '+' : ''}{sync} ms</output>
      <button className="chip" onClick={() => set(sync + STEP)} aria-label="Sync later">+</button>
      {playClicks && <DelayCheck playClicks={playClicks} onSync={onSync} />}
      <span className="sight-hint">Notes reach the keyboard before you hear them? Press + until they match. After? Press −.
        {playClicks ? ' Or let Delay check measure it.' : ''} It is the Mixer's Sync, kept for every screen.</span>
    </div>
  )
}
