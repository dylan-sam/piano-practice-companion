// The form of a song: its sections in the order they are played (A A B A), so a section that comes
// back is learned once. Most charts carry rehearsal marks (iReal Pro's *A, *B, MusicXML's
// rehearsal); they are followed, and checked against the music: an A that comes back changed (a
// second ending, a new last bar) is A′. A chart without marks is cut into blocks of 8 bars (or 16,
// or 4) after an intro, the cut where the most blocks come back; blocks alike get the same letter.
//
// Bars are compared by their chords and, when the song has one, their melody. The sheet's form strip
// (ui/FormStrip.tsx) and Practice > Section (ui/Practice.tsx) read it.

import { playbackOrder, type Chart } from './chart'

/** One section as it is played. */
export interface FormPart {
  letter: string // 'A', 'B', 'Intro'...
  label: string // the letter, with a prime when it comes back changed: "A′"
  bars: number[] // the written bars, in the order they are played
  from: number // the written bars it spans (a Practice loop)
  to: number
}

const PRIME = '′'
const BLOCKS = [8, 16, 4] // the lengths tried for a chart without marks, the most usual first
const MOST_LETTERS = 4 // a form found with more sections than this is no help (the song does not repeat by blocks)
const MARK_NAMES: Record<string, string> = { i: 'Intro', v: 'Verse' }

/** What is played in each written bar: its chords and lengths, and its melody notes (their place, pitch and length). */
export function barPrints(chart: Chart): string[] {
  const notes: string[][] = chart.bars.map(() => [])
  for (const note of chart.melody?.notes ?? []) notes[note.bar]?.push(`${+note.at.toFixed(3)}:${note.pitch}:${+note.beats.toFixed(3)}`)
  return chart.bars.map((bar, i) => `${bar.chords.map((c) => `${c.symbol ?? ''}/${c.beats}`).join(' ')}|${notes[i].join(' ')}`)
}

/** Whether two runs of bars are played alike. */
const alike = (prints: string[], a: number[], b: number[]) => a.length === b.length && a.every((bar, i) => prints[bar] === prints[b[i]])

/**
 * Whether a block comes back changed: the same length, all alike but its last bars (a second
 * ending, a turnaround that goes on to the next section). The first three quarters must be alike.
 */
const close = (prints: string[], a: number[], b: number[]) => {
  if (a.length !== b.length || a.length < 4) return false
  const keep = Math.ceil(a.length * 0.75)
  return a.slice(0, keep).every((bar, i) => prints[bar] === prints[b[i]])
}

/** Whether bars are played in the order they are written (the second ending skipped to is still forward). */
const forward = (bars: number[]) => bars.every((bar, i) => i === 0 || bar > bars[i - 1])

/** Labels for parts with letters: the same letter alike again keeps its label, changed it takes a prime. */
function label(prints: string[], parts: { letter: string; bars: number[] }[]): FormPart[] {
  const seen: Record<string, { label: string; bars: number[] }[]> = {}
  return parts.map(({ letter, bars }) => {
    const before = (seen[letter] ??= [])
    const same = before.find((one) => alike(prints, one.bars, bars))
    const name = same ? same.label : letter + PRIME.repeat(before.length)
    if (!same) before.push({ label: name, bars })
    return { letter, label: name, bars, from: Math.min(...bars), to: Math.max(...bars) }
  })
}

/** The parts of a chart with rehearsal marks: a new part where a marked bar is played. */
function markedParts(chart: Chart, order: number[]): { letter: string; bars: number[] }[] {
  const parts: { letter: string; bars: number[] }[] = []
  for (const bar of order) {
    const mark = chart.bars[bar].section
    if (mark || !parts.length) parts.push({ letter: mark ? (MARK_NAMES[mark] ?? mark) : 'Intro', bars: [] })
    parts.at(-1)!.bars.push(bar)
  }
  return parts
}

/**
 * The parts of a chart without marks: blocks of a usual length after an intro, the cut where the
 * most come back (a tie: fewer sections). A length is kept only when its form has at most
 * MOST_LETTERS sections and one comes back; else the next length is tried, and with none, no form.
 */
function foundParts(prints: string[], order: number[]): { letter: string; bars: number[] }[] | null {
  for (const length of BLOCKS) {
    let best: { parts: { letter: string; bars: number[] }[]; back: number; kinds: number } | null = null
    for (let intro = 0; intro < length && order.length - intro >= 2 * length; intro++) {
      const blocks: number[][] = []
      for (let at = intro; at + length <= order.length; at += length) blocks.push(order.slice(at, at + length))
      // Bars after the last whole block (a tag, an ending) belong to it
      blocks.at(-1)!.push(...order.slice(intro + blocks.length * length))
      // A block must read forward on the page (a repeat sign or a jump back starts a new one)
      if (![order.slice(0, intro), ...blocks].every(forward)) continue
      const letters: { letter: string; bars: number[] }[] = []
      let back = 0
      for (const bars of blocks) {
        const like = letters.find((one) => alike(prints, one.bars, bars) || close(prints, one.bars, bars) ||
          close(prints, one.bars.slice(0, length), bars.slice(0, length)))
        if (like) back++
        letters.push({ letter: like?.letter ?? String.fromCharCode(65 + new Set(letters.map((one) => one.letter)).size), bars })
      }
      const kinds = new Set(letters.map((one) => one.letter)).size
      if (back === 0 || kinds > MOST_LETTERS) continue
      // Better: more blocks come back, then fewer sections; a tie keeps the shorter intro found first
      if (!best || back > best.back || (back === best.back && kinds < best.kinds)) {
        best = { back, kinds, parts: [...(intro ? [{ letter: 'Intro', bars: order.slice(0, intro) }] : []), ...letters] }
      }
    }
    if (best) return best.parts // a usual length that works is taken before a rarer one
  }
  return null
}

/** The sections of a song in the order they are played; empty when it has no form to show (one section, or none found). */
export function songForm(chart: Chart): FormPart[] {
  const order = playbackOrder(chart).filter((bar) => !chart.bars[bar].spacer)
  if (!order.length) return []
  const prints = barPrints(chart)
  const marked = chart.bars.some((bar) => bar.section)
  const parts = marked ? markedParts(chart, order) : foundParts(prints, order)
  const form = parts ? label(prints, parts) : []
  return form.length > 1 ? form : []
}

/** The sections to practise, each once (an A that comes back alike is not listed again), as Practice loops. */
export function practiceSections(chart: Chart): { name: string; from: number; to: number }[] {
  const out: { name: string; from: number; to: number }[] = []
  for (const part of songForm(chart)) {
    // A part whose bars lie apart (a jump back, a tag far away) is no loop of its own
    if (part.to - part.from + 1 > part.bars.length + 2) continue
    if (out.some((one) => one.name === part.label || (one.from === part.from && one.to === part.to))) continue
    out.push({ name: part.label, from: part.from, to: part.to })
  }
  return out
}
