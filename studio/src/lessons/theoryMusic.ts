// The music of a lesson page's theory (theory.ts) away from the screen: chord symbols read from
// the cards' text, a key chosen on the page (the pictures and texts are written in C), the notes
// of a text moved to that key, the chord names of a staff turned into Roman numerals, and the ABC
// a progression is heard from.

import { closeVoicingTones, parseChord, prettyNoteName, transposeChord, type Chord } from '../music/chords'
import { romanRoot } from '../music/roman'

/** A chord as the cards write it (D−7, B♭7, Dø7, C♯°7) in the app's notation (D-7, Bb7, Dh7, C#o7). */
export const toSymbol = (text: string): string =>
  text.replace(/−/g, '-').replace(/♭/g, 'b').replace(/♯/g, '#').replace(/ø/g, 'h').replace(/°/g, 'o')

/** The chord of a card's chord text in the key chosen (written in C, moved by `transpose`), or null for a label ("→"). */
export function cardChord(text: string, transpose: number): Chord | null {
  const chord = parseChord(toSymbol(text))
  return chord ? transposeChord(chord, transpose) : null
}

const LETTERS = 'CDEFGAB'
const LETTER_PCS = [0, 2, 4, 5, 7, 9, 11]

/**
 * A note name written in C ("B♭") moved to another key by its interval, letters and half steps
 * together, so that it is spelled as in that key: B♭ in C (its ♭7) is A♭ in B♭ and E♭ in F.
 */
function moveName(letter: string, accidentals: string, letters: number, semitones: number): string {
  const from = LETTERS.indexOf(letter)
  const pc = LETTER_PCS[from] + [...accidentals].reduce((sum, sign) => sum + (sign === '♯' ? 1 : -1), 0)
  const to = (from + letters) % 7
  const shift = ((((pc + semitones - LETTER_PCS[to]) % 12) + 18) % 12) - 6
  return LETTERS[to] + (shift < 0 ? '♭'.repeat(-shift) : '♯'.repeat(shift))
}

/** A theory text moved to a key whose tonic is written with the letter `letters` above C (see keyText). */
function textIn(text: string, letters: number, semitones: number): string {
  return text.replace(/\{([^}]*)\}/g, (_, part: string) =>
    part.replace(/(^|[\s(,/-])([A-G])([♭♯]*)/g, (__, before: string, letter: string, signs: string) =>
      before + moveName(letter, signs, letters, semitones)))
}

/**
 * A theory text, written in C, in the key `keyPc`: in each part written in braces ("on {C}, it is
 * {C D E♭}"), every note name, and the root and bass of every chord symbol ("{D−7 G7/B}"), moves
 * to that key; the braces are dropped. Words outside braces stay as they are. A tonic on a black
 * key is written as the key menu names it (E♭), unless its other name spells the text with fewer
 * double flats or sharps (C Dorian in F♯ rather than G♭, whose 3rd would be B♭♭).
 */
export function keyText(text: string, keyPc: number): string {
  const semitones = ((keyPc % 12) + 12) % 12
  const named = LETTERS.indexOf(prettyNoteName(semitones)[0])
  /** How many double signs a spelling writes. */
  const doubles = (written: string) => (written.match(/♭♭|♯♯/g) ?? []).length
  const first = textIn(text, named, semitones)
  if (!doubles(first) || LETTER_PCS.includes(semitones)) return first
  const other = textIn(text, (named + (prettyNoteName(semitones).includes('♭') ? 6 : 1)) % 7, semitones)
  return doubles(other) < doubles(first) ? other : first
}

/** The shift from C to a key, between a fourth down and a tritone up, so pictures stay near the staff. */
export const transposeFor = (keyPc: number): number => (((keyPc % 12) + 12 + 5) % 12) - 5

/** A chord symbol written as a Roman numeral of a key (C unless asked), as the charts show them: D-7 is II-7, Db7 is bII7 in C. */
export function romanText(symbol: string, keyPc = 0): string {
  const chord = parseChord(symbol)
  if (!chord) return symbol
  const { accidental, numeral } = romanRoot(chord.root, keyPc)
  return `${accidental}${numeral}${chord.suffix}`
}

/** A staff's ABC with its chord names (in quotes) written as Roman numerals of the key it is written in (C unless asked). */
export const romanAbc = (abc: string, keyPc = 0): string => abc.replace(/"([^"]+)"/g, (_, symbol: string) => `"${romanText(symbol, keyPc)}"`)

/** A MIDI note written in ABC (60, middle C, is C; 72 is c; 48 is C,), with sharps. */
export function abcNote(midi: number): string {
  const names = ['C', '^C', 'D', '^D', 'E', 'F', '^F', 'G', '^G', 'A', '^A', 'B']
  const name = names[midi % 12]
  const octave = Math.floor(midi / 12) - 5 // 0: the octave of middle C
  const letter = octave >= 1 ? name.toLowerCase() : name
  return letter + (octave > 1 ? "'".repeat(octave - 1) : octave < 0 ? ','.repeat(-octave) : '')
}

/** The notes of a chord heard: its root low, its close voicing above middle C. */
export function chordNotes(chord: Chord): number[] {
  const bass = 36 + ((chord.bass ?? chord.root) % 12)
  const low = 55 // the voicing starts at G below middle C or above
  const root = low + ((chord.root - low % 12 + 12) % 12)
  return [bass, ...closeVoicingTones(chord).map((tone) => root + tone)]
}

/**
 * The ABC of a progression to hear, in the key chosen: each box a bar of 4 beats, a box of two
 * chords ("F7 D7") two beats each; labels ("→") are skipped.
 */
export function progressionAbc(boxes: readonly string[], transpose: number): string {
  const bars = boxes.flatMap((box) => {
    const chords = box.split(/\s+/).map((text) => cardChord(text, transpose)).filter((chord): chord is Chord => chord !== null)
    if (!chords.length) return []
    const beats = 4 / chords.length
    return [chords.map((chord) => `[${chordNotes(chord).map(abcNote).join('')}]${beats}`).join(' ')]
  })
  return `X:1\nL:1/4\nM:4/4\nK:C\n${bars.join(' | ')} |]`
}
