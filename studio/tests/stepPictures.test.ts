import { describe, expect, it } from 'vitest'
import abcjs from 'abcjs'
import { ALL_STEPS } from '../src/lessons/program'
import { stepKey, stepPictures } from '../src/lessons/stepPictures'
import { buildExercise, readSpec } from '../src/exercises/builder/exerciseBuilder'
import { exerciseAbc } from '../src/lessons/songExcerpt'

/** The warnings abcjs gives on a staff (none when it reads it cleanly). */
const warnings = (abc: string): string[] => (abcjs as unknown as { parseOnly: (abc: string) => { warnings?: string[] }[] }).parseOnly(abc).flatMap((tune) => tune.warnings ?? [])
const stepById = (id: string) => ALL_STEPS.find((step) => step.id === id)!

describe('the pictures of what to do', () => {
  it('draws the first bars of every exercise and prelude step, in clean ABC, and nothing for ear training', () => {
    for (const step of ALL_STEPS) {
      const pictures = stepPictures(step, null, 4)
      if (step.link?.exercise) expect(pictures.length, step.id).toBe(1)
      if (step.kind === 'ear') expect(pictures, step.id).toEqual([])
      for (const picture of pictures) expect(warnings(picture.abc), step.id).toEqual([])
    }
  })
  it('shows a rhythm exercise on one staff, the right hand alone', () => {
    const [picture] = stepPictures(stepById('w1-hands3'), null, 4)
    expect(picture.title).toBe('The rhythm to play')
    expect(picture.abc).not.toContain('%%staves')
  })
  it('doubles a scale an octave lower in the left hand, and adds the missing guide tone over a root', () => {
    const scale = exerciseAbc(buildExercise(readSpec('scale;scale=Ionian (major)')!), 'octave', 2)
    expect(scale).toMatch(/\[V:RH\] "[^"]+"C2D2/)
    expect(scale).toMatch(/\[V:LH\] C,2D,2/)
    // Over C7 the right hand plays the 3rd (E): the left hand the root and the 7th (B♭)
    const guide = stepPictures(stepById('w6-hands1'), null, 4)[0].abc
    expect(guide).toMatch(/\[V:LH\] \[C,_B,\]/)
  })
  it('starts a prelude you make up from its chords in block chords, and stops a long one after a few bars', () => {
    const own = stepPictures(stepById('baroque1-improvise'), null, 4)[0]
    expect(own.title).toBe('The chords to start from')
    const whole = stepPictures(stepById('baroque5-hands1'), null, 4)[0]
    expect((whole.abc.match(/\[V:RH\]/g) ?? []).length).toBe(1)
  })
  it('plays a step in its link key, else in the key of its song or its exercise', () => {
    expect(stepKey(stepById('w4-avalon2'), null)).toBe(0)
    expect(stepKey(stepById('w7-studyBlues2'), null)).toBe(10)
    expect(stepKey(stepById('baroque2-hands1'), null)).toBe(9)
    // An intro and ending without a key of its own: the key of its song's chart
    expect(stepKey(stepById('w10-intro-tinRoof'), null)).toBe(3)
  })
})
