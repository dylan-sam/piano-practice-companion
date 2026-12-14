// Which hand played a key (src/exercises/handSplit.ts): the melody above, the bass and chords below
import { describe, expect, it } from 'vitest'
import { HandSplit } from '../src/exercises/handSplit'
import { parseChord } from '../src/music/chords'

describe('hand split', () => {
  it('gives a low bass to the left hand and a high note to the right, from middle C', () => {
    const hands = new HandSplit()
    expect(hands.split).toBe(60)
    expect(hands.press(36)).toBe('left')
    expect(hands.press(76)).toBe('right')
  })

  it('gives a melody note due to the right hand, wherever it is', () => {
    const hands = new HandSplit()
    expect(hands.press(50, { melodyDue: [50] })).toBe('right')
  })

  it('keeps a hand within a 10th of the keys it holds', () => {
    const hands = new HandSplit()
    hands.press(36) // the left hand holds C2
    expect(hands.press(58)).toBe('right') // B flat 3: out of the left hand's reach
    hands.release(58)
    expect(hands.press(48)).toBe('left') // C3, within reach: the left hand's chord
  })

  it('takes a key above the right hand\'s keys as the melody\'s new top, and below the left hand\'s as the new bass', () => {
    const hands = new HandSplit()
    hands.press(67) // G4, right
    expect(hands.press(72)).toBe('right')
    hands.press(43) // G2, left
    expect(hands.press(41)).toBe('left')
  })

  it('moves the split point with the music: a melody low around A3 over a bass in the second octave', () => {
    const hands = new HandSplit()
    for (let i = 0; i < 12; i++) {
      hands.press(36 + (i % 3) * 2) // the bass
      hands.release(36 + (i % 3) * 2)
      hands.press(57 + (i % 2) * 2, { melodyDue: [57 + (i % 2) * 2] }) // the melody, A3 and B3
      hands.release(57 + (i % 2) * 2)
    }
    expect(hands.split).toBeLessThan(55)
    expect(hands.decide(55)).toBe('right') // G3 now belongs to the melody
  })

  it('sends the chord\'s bass low down to the left hand, and its 3rd, 7th or 10th above the bass', () => {
    const chord = parseChord('C7')
    expect(new HandSplit().decide(60, { chord })).toBe('left') // C4, the bass of C7, low down
    // The left hand holds C3; E4 alone just above middle C leans right, but as the chord's 10th
    // above the bass it is the left hand's shell
    expect(new HandSplit().decide(64)).toBe('right')
    const hands = new HandSplit()
    hands.press(48, { chord }) // C3, left
    expect(hands.decide(64, { chord })).toBe('left') // E4: the 10th
    expect(hands.decide(58, { chord })).toBe('left') // B flat 3: the 7th
  })

  it('leaves a note of the chord under the melody to the right hand when it is not a 3rd, 7th or 10th above the bass', () => {
    const chord = parseChord('C7')
    const hands = new HandSplit()
    hands.press(36, { chord }) // C2, the bass
    hands.release(36)
    hands.press(79, { chord }) // G5, the melody
    hands.release(79)
    expect(hands.decide(67, { chord })).toBe('right') // G4 under the melody: 31 half steps above the bass
  })

  it('starts under a written melody, at middle C at most', () => {
    expect(HandSplit.forMelody([67, 69, 72, 74]).split).toBe(60)
    expect(HandSplit.forMelody([50, 52, 55, 57]).split).toBe(48) // a low melody: its split under it
    expect(HandSplit.forMelody([]).split).toBe(60)
  })
})
