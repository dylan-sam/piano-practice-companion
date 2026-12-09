// The app sounding your MIDI keyboard's keys: off by default, at the Keyboard strip's volume when on

import { describe, expect, it } from 'vitest'
import { keyboardSound, keyVelocity } from '../src/audio/keyboardSound'

describe('keyboard sound', () => {
  it('is off by default: the keyboard makes its own sound', () => {
    expect(keyboardSound().on).toBe(false)
    expect(keyVelocity(90)).toBeNull()
  })

  it('scales the key\'s velocity by the strip\'s volume when on', () => {
    expect(keyVelocity(90, { on: true, volume: 100 })).toBe(90)
    expect(keyVelocity(90, { on: true, volume: 50 })).toBe(45)
    expect(keyVelocity(120, { on: true, volume: 127 })).toBe(127)
    expect(keyVelocity(90, { on: true, volume: 0 })).toBeNull()
  })
})
