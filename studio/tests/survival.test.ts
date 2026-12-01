// Survival: what destroys each enemy, the chords read from keys, weapons, combos and upgrades
import { describe, expect, test } from 'vitest'
import {
  comboEffect, labelLines, comboLength, comboName, DEFAULT_SURVIVAL, destroys, fireWeapon, heldChord, makeTarget, playsInterval, playsRun,
  spawnGap, upgradeChoices, type Played, type Press,
} from '../src/game/survival/survival'
import { symbolText } from '../src/music/chordText'

const at = (pitches: number[], gap = 200): Press[] => pitches.map((pitch, i) => ({ pitch, at: 1000 + i * gap }))

describe('enemies', () => {
  test('a chord enemy dies to its chord in any inversion', () => {
    const target = { kind: 'chord' as const, symbol: 'C7', label: 'C7' }
    expect(destroys(target, new Set([52, 58, 60, 67]), [])).toBe(true) // E Bb C G
    expect(destroys(target, new Set([48, 52, 55]), [])).toBe(false) // C major, no 7th
  })

  test('a scale enemy dies to five notes of its scale in a row, up or down', () => {
    const dorian = { root: 5, steps: [0, 2, 3, 5, 7, 9, 10] } // F Dorian: F G Ab Bb C D Eb
    expect(playsRun(at([65, 67, 68, 70, 72]), dorian)).toBe(true)
    expect(playsRun(at([75, 74, 72, 70, 68]), dorian)).toBe(true) // Eb D C Bb Ab, down
    expect(playsRun(at([65, 67, 69, 70, 72]), dorian)).toBe(false) // A natural
    expect(playsRun(at([65, 68, 67, 70, 72]), dorian)).toBe(false) // not in order
    expect(playsRun(at([65, 67, 68, 70, 72], 2000), dorian)).toBe(false) // too slow
  })

  test('an interval enemy dies to its two notes', () => {
    const third = { from: 4, semitones: 4, up: true } // E up a major 3rd
    expect(playsInterval(at([64, 68]), third)).toBe(true)
    expect(playsInterval(at([52, 56]), third)).toBe(true)
    expect(playsInterval(at([64, 60]), third)).toBe(false)
    expect(playsInterval(at([64, 60]), { ...third, up: false })).toBe(true)
  })

  test('targets carry readable labels', () => {
    expect(symbolText('Bb-7')).toBe('B♭−7')
    expect(symbolText('F^7')).toBe('F△')
    expect(symbolText('Bh7')).toBe('Bø7')
    expect(symbolText('Eo')).toBe('E°')
    expect(symbolText('Bb-', 'm')).toBe('B♭m')
    expect(symbolText('C7b9/Eb')).toBe('C7♭9/E♭')
    expect(symbolText('F-^7')).toBe('F−△7')
    const random = () => 0.3
    expect(makeTarget('scale', DEFAULT_SURVIVAL, random).label).toMatch(/^[A-G]♭? /)
    const interval = makeTarget('interval', DEFAULT_SURVIVAL, random)
    expect(interval.label).toMatch(/^[A-G]♭?[↑↓](m|M|P)\d|tritone/)
    expect(labelLines(interval)).toHaveLength(1)
    expect(labelLines({ kind: 'chord', symbol: 'D-7', label: '' }, 'm')).toEqual(['Dm7'])
  })
})

describe('chords played, weapons and combos', () => {
  test('keys held are read as a chord and its family', () => {
    expect(heldChord(new Set([62, 65, 69, 72]))).toMatchObject({ symbol: 'D-7', family: 'minor' })
    expect(heldChord(new Set([55, 59, 62, 65]))).toMatchObject({ symbol: 'G7', family: 'dominant' })
    expect(heldChord(new Set([60, 64]))).toBeNull()
  })

  test('a weapon waits for its cooldown; another family shortens the others', () => {
    const ready = { major: 0, minor: 5, dominant: 6, diminished: 0 }
    const after = fireWeapon(ready, 'major', 'dominant', 8)
    expect(after).toEqual({ major: 8, minor: 3, dominant: 4, diminished: 0 })
    expect(fireWeapon(ready, 'major', 'major', 8).minor).toBe(5)
  })

  test('chords round the cycle of fifths make combos that grow with their length', () => {
    const played: Played[] = [
      { root: 4, family: 'minor', at: 0 }, { root: 9, family: 'minor', at: 1000 },
      { root: 2, family: 'minor', at: 2000 }, { root: 7, family: 'dominant', at: 3000 }, { root: 0, family: 'major', at: 4000 },
    ]
    expect(comboLength(played.slice(0, 1))).toBe(1)
    expect(comboLength(played.slice(2, 4))).toBe(2)
    expect(comboLength(played.slice(2))).toBe(3)
    expect(comboLength(played)).toBe(5)
    expect(comboName(played, 3)).toBe('ii–V–I')
    expect(comboName(played, 5)).toBe('iii–vi–ii–V–I')
    // Without a dominant, no combo
    expect(comboLength([{ root: 2, family: 'minor', at: 0 }, { root: 7, family: 'minor', at: 500 }])).toBe(1)
    expect(comboEffect(4)!.freeze).toBeGreaterThan(comboEffect(3)!.freeze)
    expect(comboEffect(5)!.clear).toBe(true)
  })

  test('level-ups offer three different upgrades; enemies come faster as the game goes on', () => {
    const choices = upgradeChoices()
    expect(new Set(choices.map((u) => u.id)).size).toBe(3)
    expect(spawnGap(0)).toBeGreaterThan(spawnGap(300))
  })
})
