import { parseChord } from '../src/music/chords'
import { describe, expect, it } from 'vitest'
import { ALL_STEPS } from '../src/lessons/program'
import { MAX_CARDS, referencesOf, summaryOf, THEORY, theoryFor, tipsFor } from '../src/lessons/theory'
import { keyText } from '../src/lessons/theoryMusic'

describe('lesson theory', () => {
  it('gives a step at most MAX_CARDS of theory, tips apart, a list of actions and a one-sentence summary', () => {
    for (const step of ALL_STEPS) {
      const cards = theoryFor(step)
      expect(cards.length).toBeLessThanOrEqual(MAX_CARDS)
      expect(cards.every((card) => !card.tip), step.title).toBe(true)
      expect(tipsFor(step).every((card) => card.tip), step.title).toBe(true)
      expect(step.what.length, step.title).toBeGreaterThan(0)
      for (const line of step.what) expect(line.trim().length > 0 && !line.includes('\n'), step.title).toBe(true)
      expect(summaryOf(step).length, step.title).toBeGreaterThan(0)
      expect(summaryOf(step)).not.toContain('\n')
    }
  })
  it('gives no theory where there is none: ear training has its tips, a song at stage 2 its picture', () => {
    const ear = ALL_STEPS.filter((step) => step.kind === 'ear')
    expect(ear.every((step) => tipsFor(step).map((card) => card.id).join() === 'ear')).toBe(true)
    expect(theoryFor(ALL_STEPS.find((step) => step.id === 'w2-ear')!)).toEqual([])
    // A song at stage 2 has only the picture of what to do: no card repeats it
    expect(theoryFor(ALL_STEPS.find((step) => step.id === 'w2-avalon2')!)).toEqual([])
  })
  it('explains a term where it first comes, and says when a later unit studies it', () => {
    const step = (id: string) => ALL_STEPS.find((item) => item.id === id)!
    // The turnaround and its secondary dominants, in Unit 2, before the ii-V-I of Unit 3
    expect(theoryFor(step('sub2-hands1')).map((card) => card.id)).toEqual(['turnaround', 'secondary', 'guideTones'])
    expect(THEORY.find((card) => card.id === 'turnaround')!.text.join(' ')).toContain('Unit 3')
    expect(theoryFor(step('w9-ear')).map((card) => card.id)).toEqual(['turnaround'])
    expect(step('sub1-ear').what.join(' ')).toContain('Unit 3')
    // Approach notes, motifs and the melodic minor have cards of their own
    expect(theoryFor(step('w6-improvise-studyBlues')).map((card) => card.id)).toContain('approach')
    expect(theoryFor(step('w4-improvise-avalon')).map((card) => card.id)).toEqual(['motif'])
    expect(theoryFor(step('minor5-hands2')).map((card) => card.id)).toContain('melodicMinor')
    // An intro and ending step keeps its own cards
    expect(theoryFor(step('w10-intro-tinRoof')).map((card) => card.id)).toEqual(['intro-tinRoof', 'ending-tinRoof', 'introEnding'])
  })
  it('writes the notes of its texts in braces, closed and holding notes or chords', () => {
    for (const card of THEORY) {
      for (const paragraph of card.text) {
        expect(paragraph.split('{').length, card.id).toBe(paragraph.split('}').length)
        for (const [, part] of paragraph.matchAll(/\{([^}]*)\}/g)) expect(part, card.id).toMatch(/^[A-G]/)
        expect(keyText(paragraph, 7), card.id).not.toMatch(/[{}]/)
      }
    }
  })
  it('matches the cards of a scale, a substitution and a way of working', () => {
    const byTitle = (start: string) => ALL_STEPS.find((step) => step.title.startsWith(start))!
    expect(theoryFor(byTitle('Dorian scale')).map((card) => card.id)).toEqual(['dorian'])
    expect(theoryFor(byTitle('ii-♭II7-I')).map((card) => card.id)).toEqual(['tritone', 'guideTones'])
    expect(theoryFor(byTitle('Intro and ending')).map((card) => card.id)).toEqual(['intro-avalon', 'ending-avalon', 'introEnding'])
  })
  it('has unique ids, a picture or a text on every card, and lists each reference once', () => {
    expect(new Set(THEORY.map((card) => card.id)).size).toBe(THEORY.length)
    for (const card of THEORY) expect(card.text.length).toBeGreaterThan(0)
    for (const step of ALL_STEPS) expect(new Set(referencesOf(step)).size).toBe(referencesOf(step).length)
  })
  it('gives each progression a numeral per chord', () => {
    for (const card of THEORY) if (card.progression) expect(card.progression.numerals.length, card.id).toBe(card.progression.chords.length)
  })
  it('writes each intro and ending in C, its example over the same chords', () => {
    expect(THEORY.find((card) => card.id === 'intro-tinRoof')!.progression!.chords).toEqual(['C A7', 'D-7 G7', 'C A7', 'D-7 G7'])
    for (const card of THEORY.filter((item) => /^(intro|ending)-/.test(item.id))) {
      const boxes = card.progression!.chords.flatMap((box) => box.split(' ')).map((text) => parseChord(text)!.root)
      const written = [...card.abc!.matchAll(/"([^"]+)"/g)].map((match) => parseChord(match[1])!.root)
      // The example follows the bars (a vamp's example may cover only its first bars)
      expect(boxes.slice(0, written.length), card.id).toEqual(written)
    }
  })
  it('takes the first sentence as the summary', () => {
    const step = { ...ALL_STEPS[0], what: ['Play it slowly. Then faster.', 'Then stop.'] }
    expect(summaryOf(step)).toBe('Play it slowly.')
  })
  it('moves the notes of a text to the key chosen, spelled in it', () => {
    expect(keyText('On {C}, it is {C D E♭ F G A B♭}: {D−7 G7/B} to {Cmaj7}.', 3)).toBe('On E♭, it is E♭ F G♭ A♭ B♭ C D♭: F−7 B♭7/D to E♭maj7.')
    expect(keyText('Type A, {C♯°7} in {C}', 0)).toBe('Type A, C♯°7 in C')
    // A black-key tonic spelled the way with fewer double flats: C Dorian in F♯ rather than G♭
    expect(keyText('{C D E♭ F G A B♭}', 6)).toBe('F♯ G♯ A B C♯ D♯ E')
  })
})
