// Comping in phrases (from OpenStand's engine/phrases.ts, #201): instead of a rhythm drawn for every
// bar, the player plays short ideas that run over several bars (a figure, its answer, a gap) and
// says something else the next time around. The rhythm belongs to the phrase, the notes to the
// chart: a hit just before a chord change plays the coming chord, the way players push a change.

import type { CompHit, CompPart, CompPhrase } from '../styles/types'
import { pick } from './events'
import type { Slot } from './timeline'

const EPS = 1e-6
const PUSH = 0.5 // a hit this far before a chord belongs to that chord

interface PhraseBar {
  slots: Slot[]
  beats: number
}

/** The slots grouped into bars, and those into runs: a new run starts with each chorus and after a rest. */
function barRuns(slots: Slot[]): PhraseBar[][] {
  const runs: PhraseBar[][] = []
  let prev: Slot | undefined
  for (const slot of slots) {
    if (slot.measure < 0) break
    const follows = prev && prev.chorus === slot.chorus && Math.abs(prev.start + prev.beats - slot.start) < EPS
    if (!follows) runs.push([])
    const run = runs[runs.length - 1]
    const bar = run[run.length - 1]
    if (follows && slot.barStart !== undefined && slot.barStart === prev!.barStart) {
      bar.slots.push(slot)
      bar.beats += slot.beats
    } else {
      run.push({ slots: [slot], beats: slot.beats })
    }
    prev = slot
  }
  return runs
}

/** The phrases a part has for bars of this many beats, if any. */
function phrasesFor(part: CompPart, beats: number): CompPhrase[] | undefined {
  const list = beats === 4 ? part.phrases?.['4'] : beats === 3 ? part.phrases?.['3'] : undefined
  return list?.length ? list : undefined
}

/**
 * The hits of every slot that is played in phrases, as positions from the slot's start (-0.5 is a
 * push into it). Slots left out (6/8, more than two chords in a bar, styles without phrases) are
 * played from the style's rhythms.
 */
export function planPhrases(slots: Slot[], partOf: (slot: Slot) => CompPart): Map<Slot, CompHit[]> {
  const plan = new Map<Slot, CompHit[]>()
  let last: CompPhrase | undefined

  for (const run of barRuns(slots)) {
    const phrased = run.map(({ slots: chords, beats }) => {
      const plain = !chords[0].compound
      const roomy = chords.length <= 2 && chords.every((s) => s.beats >= 1 - EPS)
      return plain && roomy ? phrasesFor(partOf(chords[0]), beats) : undefined
    })

    let phrase: CompPhrase | undefined
    let bar = 0
    run.forEach(({ slots: chords }, i) => {
      const options = phrased[i]
      if (!options) {
        phrase = undefined
        return
      }
      if (!phrase || !options.includes(phrase) || bar >= phrase.length) {
        // Not the same idea again; a silent bar never opens a chorus or follows another one
        const quiet = i === 0 || run[i - 1].slots.every((s) => !plan.get(s)?.length)
        const fresh = options.filter((p) => p !== last && !(quiet && !p[0].length))
        phrase = pick(fresh.length ? fresh : options)
        last = phrase
        bar = 0
      }
      const hits = phrase[bar++]
      for (const chord of chords) if (!plan.has(chord)) plan.set(chord, [])

      const start = chords[0].start
      const next = phrased[i + 1] ? run[i + 1].slots[0] : undefined
      const owners = next ? [...chords, next] : chords
      for (const [at, dur, vel] of hits) {
        let owner = chords.findLast((s) => start + at >= s.start - EPS)!
        const coming = owners[owners.indexOf(owner) + 1]
        if (coming && Math.abs(coming.start - PUSH - (start + at)) < EPS) {
          // ... unless the phrase also states the new chord right on its beat
          const from = coming === next ? 0 : coming.start - start
          const own = coming === next ? (phrase[bar] ?? []) : hits
          if (!own.some(([p]) => p >= from - EPS && p < from + PUSH - EPS)) owner = coming
        }
        // A chord never rings into the next one
        const rel = start + at - owner.start
        const mine = plan.get(owner) ?? []
        mine.push([rel, Math.min(dur, owner.beats - rel - 0.05), vel])
        plan.set(owner, mine)
      }
      // With two chords in the bar both are heard, whatever the phrase does
      if (chords.length > 1) {
        for (const chord of chords) if (!plan.get(chord)!.length) plan.set(chord, [[0, Math.min(0.8, chord.beats - 0.1)]])
      }
    })
  }
  // A chord that was pushed is not struck again right on its beat
  for (const [slot, hits] of plan) {
    if (hits.some(([at]) => at < -EPS)) plan.set(slot, hits.filter(([at]) => at < -EPS || at >= PUSH - EPS))
  }
  return plan
}
