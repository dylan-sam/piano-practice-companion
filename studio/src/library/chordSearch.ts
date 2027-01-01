// Search by chords, typed freely: roman numerals (ii V I, I vi ii V, bVII7) or chord symbols
// (Dm7 G7 Cmaj7). A song matches when its chords run through the same roots and kinds of chord
// in any key. Repeated chords count once, as the Progressions filter reads them
// (progressionMatch.ts). A plain major chord in the search (V, G) also finds the dominant 7th.

import type { Chart } from '../music/chart'
import { parseChord, type Quality } from '../music/chords'

/** The kinds of chord the search tells apart. */
export type ChordKind = 'major' | 'dominant' | 'minor' | 'half' | 'dim' | 'aug' | 'sus'

/** A chord of the search: its root (C = 0, I = 0), the kinds it finds, and how it is shown. */
export interface SearchChord { root: number; kinds: readonly ChordKind[]; label: string }

/** A chord of a song as the search reads it. */
interface SongChord { root: number; kind: ChordKind }

/** What a typed search reads as: its chords, and the words it could not read. */
export interface ChordQuery { chords: SearchChord[]; unknown: string[] }

/** Some searches to try, shown before anything is typed. */
export const CHORD_EXAMPLES = ['ii V I', 'I vi ii V', 'ii V i', 'iii VI ii V', 'I IV', 'Dm7 G7 Cmaj7']

const KIND_OF: Partial<Record<Quality, ChordKind>> = {
  maj: 'major', maj7: 'major', maj6: 'major', dom7: 'dominant', sus7: 'sus', sus: 'sus', sus2: 'sus',
  min: 'minor', min7: 'minor', min6: 'minor', minMaj7: 'minor', half: 'half', dim7: 'dim', dim: 'dim', dimMaj7: 'dim', aug: 'aug',
}
const DEGREES: Record<string, number> = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 }
const NUMERAL = /^([b♭#♯]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/

/** A chord symbol in the app's notation, the signs a person may type read as it writes them. */
const asNotation = (text: string) => text
  .replace(/[∆△]/g, '^').replace(/ø/g, 'h').replace(/°/g, 'o').replace(/♭/g, 'b').replace(/♯/g, '#').replace(/−/g, '-')

/** How an accidental or a flat written as a word is shown. */
const signs = (text: string) => text.replace(/b(?=[IVXivx\d])/g, '♭').replace(/#/g, '♯')

/**
 * The kinds of chord a roman numeral's suffix finds: upper case is major (a plain one also finds
 * the dominant 7th), lower case minor, 7 on upper case a dominant.
 *
 *   ('V', '') -> major, dominant      ('ii', '7') -> minor      ('vii', 'ø') -> half
 */
function numeralKinds(upper: boolean, suffix: string): ChordKind[] | null {
  const text = asNotation(suffix)
  if (/^(h|m7b5|-7b5)/.test(text)) return ['half']
  if (/^(o|dim)/.test(text)) return ['dim']
  if (/^(\+|aug)/.test(text)) return ['aug']
  if (/^(7?sus)/.test(text)) return ['sus']
  if (/^(\^|maj|M7)/.test(text)) return upper ? ['major'] : ['minor']
  if (!upper) return /^(m|-)?(6|7|9|11|13)?$/.test(text) ? ['minor'] : null
  if (text === '' || /^(6|69|6\/9|add9)$/.test(text)) return text === '' ? ['major', 'dominant'] : ['major']
  return /^(7|9|11|13)/.test(text) ? ['dominant'] : null
}

/** One typed word as a chord of the search, or null when it is not one. */
function readChord(word: string): SearchChord | null {
  const numeral = NUMERAL.exec(word)
  if (numeral) {
    const [, accidental, degree, suffix] = numeral
    const kinds = numeralKinds(degree === degree.toUpperCase(), suffix)
    if (!kinds) return null
    const shift = accidental === 'b' || accidental === '♭' ? -1 : accidental ? 1 : 0
    return { root: (DEGREES[degree.toUpperCase()] + shift + 12) % 12, kinds, label: signs(`${accidental}${degree}`) + suffix.replace(/b/g, '♭') }
  }
  if (!/^[A-G]/.test(word)) return null
  const chord = parseChord(asNotation(word))
  const kind = chord && KIND_OF[chord.quality]
  if (!chord || !kind) return null
  return { root: chord.root, kinds: chord.quality === 'maj' ? ['major', 'dominant'] : [kind], label: signs(word) }
}

/**
 * Read a typed search: words split on spaces, dashes, commas, bars or arrows.
 *
 *   'ii - V7 - I' -> ii, V7, I      'Dm7 G7 Cmaj7' -> Dm7, G7, Cmaj7      'ii V x' -> ii, V; unknown x
 */
export function readChordQuery(text: string): ChordQuery {
  const chords: SearchChord[] = []
  const unknown: string[] = []
  for (const word of text.split(/[\s,|–—→>]+/).filter((w) => w && w !== '-')) {
    const chord = readChord(word)
    // ii-V-I: dashes between chords (a dash is also a minor chord's sign, C-7)
    const parts = chord ? [chord] : word.split('-').filter(Boolean).map(readChord)
    if (parts.length && parts.every(Boolean)) chords.push(...(parts as SearchChord[]))
    else unknown.push(word)
  }
  return { chords, unknown }
}

const songChords = new WeakMap<Chart, SongChord[][]>()

/** A chart's chords, repeated ones once, in runs a chord the search cannot read (N.C., C5) breaks. */
function chordsOf(chart: Chart): SongChord[][] {
  const known = songChords.get(chart)
  if (known) return known
  const parts: SongChord[][] = [[]]
  for (const bar of chart.bars) {
    for (const { symbol } of bar.chords) {
      const chord = symbol ? parseChord(symbol) : null
      const kind = chord && KIND_OF[chord.quality]
      const part = parts[parts.length - 1]
      if (!chord || !kind) {
        if (part.length) parts.push([])
        continue
      }
      const last = part.at(-1)
      if (!last || last.root !== chord.root || last.kind !== kind) part.push({ root: chord.root, kind })
    }
  }
  songChords.set(chart, parts)
  return parts
}

/** The search's chords, a chord repeated in a row once. */
function withoutRepeats(chords: readonly SearchChord[]): SearchChord[] {
  return chords.filter((chord, i) => i === 0 || chord.root !== chords[i - 1].root || chord.kinds.join() !== chords[i - 1].kinds.join())
}

/** Whether a chart's chords run through the searched ones, in any key. At least two chords are needed. */
export function hasChords(chart: Chart, query: readonly SearchChord[]): boolean {
  const wanted = withoutRepeats(query)
  if (wanted.length < 2) return false
  for (const part of chordsOf(chart)) {
    for (let start = 0; start + wanted.length <= part.length; start++) {
      const shift = part[start].root - wanted[0].root
      if (wanted.every((want, i) => {
        const chord = part[start + i]
        return (chord.root - want.root - shift + 24) % 12 === 0 && want.kinds.includes(chord.kind)
      })) return true
    }
  }
  return false
}
