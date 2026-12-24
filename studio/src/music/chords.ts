// Chord symbol parser. Supports common jazz chart notation (C-7, F7b9, Bb^7, Eh7, Do7, C7alt, G/B):
// iReal Pro's notation, which the catalog sends as written by chord_notation.py (see docs/CHORD_NOTATION.md).

export type Quality =
  | 'maj'
  | 'maj7'
  | 'maj6'
  | 'dom7'
  | 'sus7'
  | 'min'
  | 'min7'
  | 'min6'
  | 'minMaj7'
  | 'half'
  | 'dim7'
  | 'dimMaj7' // diminished triad with a major seventh (o^7)
  | 'dim' // diminished triad (o)
  | 'aug' // augmented triad (+); C7#5 is a dom7 with a #5 tension
  | 'sus' // sus4 triad (sus)
  | 'sus2' // sus2 triad (sus2, or iReal's 2)
  | 'power' // root and fifth (5)
  | 'root' // the root alone (1)

export interface Chord {
  root: number // pitch class 0-11 (C = 0)
  bass: number // bass note of a slash chord, otherwise the root
  quality: Quality
  tensions: string[] // 'b9', '#9', '#11', 'b13', 'alt', and 'b5', '#5', 'no3', 'no5' ...
  suffix: string // suffix as written (e.g. "-7", "7b9")
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

/**
 * Read a note name at the start of a text: C, Eb, F#, and with `accidentals` 2 the Bbb or C## of a
 * classical bass (A#/C##). A root has one accidental at most: in Ab#11 the # belongs to the 11.
 */
function parseNote(s: string, accidentals = 1): { pc: number; len: number } | null {
  const letter = LETTERS[s[0]?.toUpperCase() ?? '']
  if (letter === undefined) return null
  let pc = letter
  let len = 1
  while ((s[len] === 'b' || s[len] === '#') && len <= accidentals) {
    pc += s[len] === 'b' ? -1 : 1
    len += 1
  }
  return { pc: (pc + 24) % 12, len }
}

/** Read the voicing family of a chart suffix: o is a diminished triad, o7 a diminished seventh, + an augmented triad. */
function qualityOf(suffix: string): Quality {
  const s = suffix.replace('ø', 'h').replace('Δ', '^')
  const seventh = /(7|9|11|13)/.test(s)
  if (/^(h|m7b5|-7b5|min7b5)/.test(s)) return 'half'
  if (/^(o7|dim7)/.test(s)) return 'dim7'
  if (/^(o\^|dim\^|omaj|oadd7)/.test(s)) return 'dimMaj7'
  if (/^(o|dim)/.test(s)) return 'dim'
  if (/^(-|m(?!aj)|min)/.test(s)) {
    const rest = s.replace(/^(min|-|m)/, '')
    if (/^(\^|[Mm]aj|M7)/.test(rest)) return 'minMaj7' // C-^7, CmMaj7, Cmmaj7
    if (/^6/.test(rest)) return 'min6'
    if (/^(7|9|11|13)/.test(rest)) return 'min7'
    return 'min'
  }
  if (/^(\^|maj|M7)/.test(s)) return /sus/.test(s) ? 'sus7' : 'maj7' // C^7sus: a sus chord with a major 7th
  if (/^(\+|aug)/.test(s)) return seventh ? 'dom7' : 'aug'
  if (/^6/.test(s)) return 'maj6'
  // C11 is a ninth chord with the fourth in place of the third (C7#11 and C13 stay dominants)
  if (/^(7|9|11|13)/.test(s)) return /sus/.test(s) || /^11/.test(s) ? 'sus7' : 'dom7'
  if (/^(sus2|2(?!\d))/.test(s)) return 'sus2'
  if (/^sus/.test(s)) return seventh ? 'sus7' : 'sus'
  if (/^5/.test(s)) return 'power'
  if (/^1(?![13])/.test(s)) return 'root'
  if (/^alt/.test(s)) return 'dom7' // a bare alt is an altered dominant (C7alt)
  return 'maj'
}

/** Whether a 7sus chord has a natural (major) seventh: C^7sus, Csusadd7. */
const majorSeventhSus = (chord: Chord): boolean => chord.quality === 'sus7' && /add7|\^7|maj7/.test(chord.suffix)

/** Whether a minor chord has a flat sixth written (C-b6, Cmb6): C Eb G Ab, with no seventh. */
const isMinorFlatSix = (chord: Chord): boolean => chord.quality === 'min' && /b6/.test(chord.suffix)

/** Whether a minor seventh chord is an eleventh chord (C-11): its voicings carry the 11th. */
const isMinorEleventh = (chord: Chord): boolean => chord.quality === 'min7' && /^(-|m|min)11/.test(chord.suffix)

// Read a chord symbol, or null when it is not one
export function parseChord(symbol: string): Chord | null {
  const [main, slash] = symbol.trim().split('/')
  const root = parseNote(main)
  if (!root) return null
  const suffix = main.slice(root.len)
  const tensions: string[] = suffix.match(/[b#](5|9|11|13)|alt|no[35]/g) ?? []
  // An augmented chord with a seventh (+7) is voiced as a dominant with a raised fifth
  if (/^(\+|aug)/.test(suffix) && /(7|9|11|13)/.test(suffix) && !tensions.includes('#5')) tensions.push('#5')
  const bass = slash ? parseNote(slash, 2)?.pc ?? root.pc : root.pc
  return { root: root.pc, bass, quality: qualityOf(suffix), tensions, suffix }
}

// Whether to spell with flats or sharps depends on the target key
const FLAT_KEYS = new Set([5, 10, 3, 8, 1, 6]) // F Bb Eb Ab Db Gb

// Name of a pitch class, with flats or sharps
export function noteName(pc: number, preferFlats: boolean): string {
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[((pc % 12) + 12) % 12]
}

// Whether a key is written with flats
export function keyPrefersFlats(keyPc: number): boolean {
  return FLAT_KEYS.has(((keyPc % 12) + 12) % 12)
}

/** Name a key or note as its key prefers, with typeset flat and sharp signs (B-flat, F-sharp). */
export function prettyNoteName(pc: number): string {
  return noteName(pc, keyPrefersFlats(pc)).replace('b', '\u266d').replace('#', '\u266f')
}

/** Semitones from one key to another, kept within -5..+6 so the band's register doesn't drift. */
export function offsetToKey(from: number, to: number): number {
  return ((to - from + 17) % 12) - 5
}

// Transpose a chord by semitones
export function transposeChord(chord: Chord, semitones: number): Chord {
  return {
    ...chord,
    root: (chord.root + semitones + 120) % 12,
    bass: (chord.bass + semitones + 120) % 12,
  }
}

// The chord's symbol, with flats or sharps
export function chordLabel(chord: Chord, preferFlats: boolean): string {
  const base = noteName(chord.root, preferFlats) + chord.suffix
  return chord.bass === chord.root ? base : `${base}/${noteName(chord.bass, preferFlats)}`
}

// Chord tones for the bass (semitones above the root): root, third, fifth, seventh. A written
// altered or missing fifth or third (C-#5, F^7b5, C5b5, C7no5, C7no3) replaces the family's;
// a missing tone becomes the root, so the tones keep their places (third second, fifth third).
export function chordTones(chord: Chord): number[] {
  const t = chord.tensions
  const alteredFifth = chord.quality !== 'dom7' && chord.quality !== 'aug' && (t.includes('#5') || t.includes('b5'))
  // A seventh written on a chord family without one (C5b7, Csusadd7) takes the free last place
  const added = /add7|maj7|\^7/.test(chord.suffix) ? 11 : /b7/.test(chord.suffix) ? 10 : null
  const free = ['sus', 'power'].includes(chord.quality) && added !== null
  return familyTones(chord).map((interval, index) => {
    if (free && index === 3) return added
    if (index === 3 && isMinorFlatSix(chord)) return 8 // C-b6: the flat sixth, not a seventh
    if (interval === 5 && chord.quality === 'sus7' && /sus2/.test(chord.suffix)) return 2 // C7sus2
    if (interval === 10 && majorSeventhSus(chord)) return 11 // C^7sus, Csusadd7: natural seventh
    if (interval === 7 && alteredFifth) return t.includes('#5') ? 8 : 6
    if (interval === 7 && index > 0 && t.includes('no5')) return 0
    if ((interval === 3 || interval === 4) && index === 1 && t.includes('no3')) return 0
    return interval
  })
}

// The tones of a chord family, before the written alterations (chordTones)
function familyTones(chord: Chord): number[] {
  switch (chord.quality) {
    case 'maj7':
      return [0, 4, 7, 11]
    case 'maj':
    case 'maj6':
      return [0, 4, 7, 9]
    case 'dom7':
      if (chord.tensions.includes('alt') || chord.tensions.includes('#5')) return [0, 4, 8, 10]
      if (chord.tensions.includes('b5')) return [0, 4, 6, 10]
      return [0, 4, 7, 10]
    case 'sus7':
      return [0, 5, 7, 10]
    case 'min':
    case 'min7':
      return [0, 3, 7, 10]
    case 'min6':
      return [0, 3, 7, 9]
    case 'minMaj7':
      return [0, 3, 7, 11]
    case 'half':
      return [0, 3, 6, 10]
    case 'dim7':
      return [0, 3, 6, 9]
    case 'dimMaj7':
      return [0, 3, 6, 11]
    case 'dim':
      return [0, 3, 6, 12]
    case 'aug':
      return [0, 4, 8, 12]
    case 'sus':
      return [0, 5, 7, 12]
    case 'sus2':
      return [0, 2, 7, 12]
    case 'power':
    case 'root':
      return [0, 7, 12, 7]
  }
}

// Rootless A/B voicings for piano, as intervals above the root; an altered fifth written on a
// chord that is not a dominant (C-#5, F^7b5) replaces the voicing's fifth, as in chordTones
export function rootlessVoicings(chord: Chord): [number[], number[]] {
  const t = chord.tensions
  const alteredFifth = chord.quality !== 'dom7' && chord.quality !== 'aug' && (t.includes('#5') || t.includes('b5'))
  const family = familyVoicings(chord)
  // A 7sus chord with a natural seventh (C^7sus) raises the voicing's seventh
  const [a, b] = majorSeventhSus(chord) ? family.map((voicing) => voicing.map((interval) => (interval % 12 === 10 ? interval + 1 : interval))) as [number[], number[]] : family
  if (!alteredFifth) return [a, b]
  // Raise or lower the fifth when the symbol alters it
  const fifth = (interval: number) => (interval % 12 === 7 ? interval + (t.includes('#5') ? 1 : -1) : interval)
  return [a.map(fifth), b.map(fifth)]
}

// The rootless voicings of a chord family (rootlessVoicings)
function familyVoicings(chord: Chord): [number[], number[]] {
  const t = chord.tensions
  switch (chord.quality) {
    case 'maj7': {
      // One colour note next to the third, seventh and ninth: the fifth, or the #11 or 13 written
      // instead (a b5 or #5 replaces the fifth in rootlessVoicings)
      const colour = t.includes('#11') ? 6 : chord.suffix.includes('13') ? 9 : 7
      return [
        [4, colour, 11, 14],
        [11, 14, 16, colour + 12],
      ]
    }
    case 'maj':
    case 'maj6':
      return [
        [4, 7, 9, 14],
        [9, 14, 16, 19],
      ]
    case 'dom7': {
      if (t.includes('alt'))
        return [
          [4, 8, 10, 15],
          [10, 13, 16, 20],
        ]
      const ninth = t.includes('b9') ? 13 : t.includes('#9') ? 15 : 14
      // The top colour: a written b13/#5 or #11/b5; else the 13, but the fifth when the ninth is
      // altered and no 13 is written (a natural 13 rubs against a b9 or #9)
      const top =
        t.includes('b13') || t.includes('#5')
          ? 8
          : t.includes('#11') || t.includes('b5')
            ? 6
            : ninth !== 14 && !chord.suffix.includes('13')
              ? 7
              : 9
      return [
        [4, top, 10, ninth],
        [10, ninth, 16, top + 12],
      ]
    }
    case 'sus7': {
      // C7susb9 keeps its flat ninth, and a written 13 or b13 takes the place of the fifth
      const ninth = t.includes('b9') ? 13 : 14
      const colour = t.includes('b13') ? 8 : chord.suffix.includes('13') ? 9 : 7
      return [
        [5, colour, 10, ninth],
        [10, ninth, 17, colour + 12],
      ]
    }
    case 'min':
    case 'min7':
      if (isMinorFlatSix(chord))
        return [
          [3, 7, 8, 12],
          [7, 8, 12, 15],
        ]
      if (isMinorEleventh(chord))
        return [
          [3, 5, 10, 14],
          [10, 14, 15, 17],
        ]
      return [
        [3, 7, 10, 14],
        [10, 14, 15, 19],
      ]
    case 'min6':
      return [
        [3, 7, 9, 14],
        [9, 14, 15, 19],
      ]
    case 'minMaj7':
      return [
        [3, 7, 11, 14],
        [11, 14, 15, 19],
      ]
    case 'half':
      return [
        [3, 6, 10, 12],
        [10, 12, 15, 18],
      ]
    case 'dim7':
      return [
        [3, 6, 9, 12],
        [9, 12, 15, 18],
      ]
    case 'dimMaj7':
      return [
        [3, 6, 11, 12],
        [11, 12, 15, 18],
      ]
    case 'dim':
      return [
        [3, 6, 12, 15],
        [6, 12, 15, 18],
      ]
    case 'aug':
      return [
        [4, 8, 12, 16],
        [8, 12, 16, 20],
      ]
    case 'sus':
      return [
        [5, 7, 12, 17],
        [7, 12, 17, 19],
      ]
    case 'sus2':
      return [
        [2, 7, 12, 14],
        [7, 12, 14, 19],
      ]
    case 'power':
      return [
        [7, 12, 19],
        [12, 19, 24],
      ]
    case 'root':
      return [[12, 24], [24]]
  }
}

// Close-position chord tones including the root, for pop/rock (triads or sevenths)
export function closeVoicingTones(chord: Chord): number[] {
  if (chord.quality === 'root') return [0]
  const tones = chordTones(chord)
  if (chord.quality === 'power') return tones[3] === 10 || tones[3] === 11 ? [tones[0], tones[1], tones[3]] : [tones[0], tones[1]]
  if (chord.quality === 'sus' && (tones[3] === 10 || tones[3] === 11)) return tones
  if (isMinorFlatSix(chord)) return tones // C-b6: C Eb G Ab
  // Triads keep their three tones, with the written alterations (C-#5 is C Eb G#)
  if (['maj', 'min', 'dim', 'aug', 'sus', 'sus2'].includes(chord.quality)) return tones.slice(0, 3)
  return tones
}

// The major scale's steps; on C they are the natural notes, letter by letter
export const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11]

/** The tensions that alter a dominant 7th (written b9, #9, alt, #5, b5, #11, b13). */
export const ALTERATIONS = ['b9', '#9', 'alt', '#5', 'b5', '#11', 'b13']

/** Whether a chord has an altered tension written. */
export const isAlteredChord = (chord: Chord): boolean => chord.tensions.some((t) => ALTERATIONS.includes(t))
export const NOTE_LETTERS = 'CDEFGAB'

/** The pitch class of a note name: 'C' -> 0, 'Eb' -> 3, 'F#' -> 6, 'Bbb' -> 9. */
export function pitchClassOf(name: string): number {
  const shift = [...name.slice(1)].reduce((sum, sign) => sum + (sign === 'b' ? -1 : sign === '#' ? 1 : 0), 0)
  return (LETTERS[name[0]] + shift + 12) % 12
}

/** The accidentals that raise or lower a note by some semitones: -1 -> 'b', 2 -> '##'. */
export function accidentals(shift: number): string {
  return shift < 0 ? 'b'.repeat(-shift) : '#'.repeat(shift)
}

/** How far a pitch class lies from a reference one, the short way: -6 to 5 semitones. */
export function semitonesFrom(pc: number, reference: number): number {
  return ((((pc - reference) % 12) + 18) % 12) - 6
}

/** A pitch class written on a letter, with the accidentals it needs: (8, 'A') -> 'Ab', (8, 'G') -> 'G#'. */
export function spellOnLetter(pc: number, letter: string): string {
  return letter + accidentals(semitonesFrom(pc, LETTERS[letter]))
}

// Spells a chord root in the context of a key: notes of the key's major scale follow the
// key signature, chromatic notes default to flats (Bb7 in C, not A#7)
export function spellRoot(pc: number, keyPc: number): string {
  if (keyPrefersFlats(keyPc)) return noteName(pc, true)
  const inScale = MAJOR_SCALE.some((step) => (keyPc + step) % 12 === ((pc % 12) + 12) % 12)
  return noteName(pc, !inScale)
}
