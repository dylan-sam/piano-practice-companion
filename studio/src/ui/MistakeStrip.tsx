// The strip of mistakes per bar over a sightreader's sheet (Display > Mistakes per bar): one cell
// per written bar, redder the more it was missed during the play-through, and a button that loops
// the hardest bars (exercises/barMistakes.ts).

import { hardestStretch, type BarMistakes } from '../exercises/barMistakes'

/** The strip for a sheet of `barCount` bars; `onLoop` sets the Practice loop to [first, last] bars. */
export function MistakeStrip({ barCount, mistakes, onLoop }: {
  barCount: number
  mistakes: BarMistakes
  onLoop: (loop: [number, number]) => void
}) {
  const most = Math.max(0, ...Object.values(mistakes))
  const stretch = hardestStretch(mistakes, barCount)
  const bars = stretch && (stretch[0] === stretch[1] ? `bar ${stretch[0] + 1}` : `bars ${stretch[0] + 1}–${stretch[1] + 1}`)
  return (
    <div className="mistake-strip" role="group" aria-label="Mistakes per bar">
      <div className="mistake-cells">
        {Array.from({ length: barCount }, (_, bar) => {
          const count = mistakes[bar] ?? 0
          return <span key={bar} className="mistake-cell" style={count ? { opacity: 0.25 + 0.75 * (count / most) } : undefined}
            data-missed={count > 0} title={`Bar ${bar + 1}: ${count} ${count === 1 ? 'mistake' : 'mistakes'}`} />
        })}
      </div>
      {stretch
        ? <button className="chip" onClick={() => onLoop(stretch)}>Loop the hardest bars ({bars})</button>
        : <span className="mistake-none">Mistakes per bar: none yet</span>}
    </div>
  )
}
