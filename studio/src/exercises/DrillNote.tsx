// The line over a drill of Practice weak spots (game/drills.ts): what it was written for.
import type { Drill } from '../game/drills'
import { Icon } from '../ui/Icon'

/** What the drill on the stand is for, or nothing outside a drill. */
export function DrillNote({ drill }: { drill: Drill | null }) {
  if (!drill) return null
  return <p className="drill-note" role="note"><Icon name="target" /><span>{drill.about}</span></p>
}
