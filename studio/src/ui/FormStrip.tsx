// The form of the song over its sheet: a box per section in the order they are played (A A B A,
// music/form.ts). The section playing is lit; a click loops a section (Practice > Loop), a
// second click plays the whole song again.

import { useMemo, useState } from 'react'
import type { Chart } from '../music/chart'
import { songForm } from '../music/form'

/** A loop of written bars, as the Practice settings keep it. */
type Loop = [number, number]

/** "Bars 1–8", for a box's title. */
const barsText = (from: number, to: number) => (from === to ? `Bar ${from + 1}` : `Bars ${from + 1}–${to + 1}`)

/**
 * The part being played: the next one, from the last lit, whose bars hold the bar playing (an A
 * written once and played twice lights its first box, then its second). None while stopped.
 * Worked out when the bar changes, from the bar and the part before (kept in state).
 */
function usePlayingPart(parts: { bars: number[] }[], measure: number | null): number | null {
  const [seen, setSeen] = useState<{ parts: unknown; measure: number | null; part: number }>({ parts, measure: null, part: -1 })
  if (seen.parts !== parts || seen.measure !== measure) {
    let part = -1
    if (measure !== null) {
      const holds = (i: number) => parts[i].bars.includes(measure)
      const before = seen.parts === parts ? seen.part : -1
      // Still in the part lit, going forward: it stays lit; a jump back (a repeat) goes on to the next part
      const forward = seen.measure !== null && measure >= seen.measure
      if (forward && before >= 0 && holds(before)) part = before
      else {
        const next = parts.findIndex((_, i) => i > before && holds(i))
        part = next >= 0 ? next : parts.findIndex((_, i) => holds(i))
      }
    }
    setSeen({ parts, measure, part })
    return part >= 0 ? part : null
  }
  return seen.part >= 0 ? seen.part : null
}

/** The strip of the song's sections; nothing for a song with one section, or none found. */
export function FormStrip({ chart, activeMeasure, loop, onLoop }: {
  chart: Chart
  activeMeasure: number | null
  loop?: Loop | null // the Practice loop: the section looped is pressed
  onLoop?: (loop: Loop | null) => void // the screen can loop a section
}) {
  const parts = useMemo(() => songForm(chart), [chart])
  const now = usePlayingPart(parts, activeMeasure)
  if (!parts.length) return null
  return (
    <nav className="form-strip" aria-label="Form of the song">
      {parts.map((part, i) => {
        const looped = !!loop && loop[0] === part.from && loop[1] === part.to
        const className = `form-part${i === now ? ' form-part-now' : ''}`
        const title = barsText(part.from, part.to)
        return onLoop
          ? <button key={i} className={className} aria-pressed={looped} title={`${title}: ${looped ? 'play the whole song' : 'loop this section'}`}
            onClick={() => onLoop(looped ? null : [part.from, part.to])}>{part.label}</button>
          : <span key={i} className={className} title={title}>{part.label}</span>
      })}
    </nav>
  )
}
