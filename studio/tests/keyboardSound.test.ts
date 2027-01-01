// The app sounding your MIDI keyboard's keys: on or off for each screen, at the Keyboard strip's volume

import { describe, expect, it } from 'vitest'
import { enterKeyboardMode, keyboardSound, keyVelocity, setKeyboardSound } from '../src/audio/keyboardSound'
import { channelVolumes, readingMutes } from '../src/audio/useMixer'
import { CHANNELS } from '../src/engine/arrange'
import { COUNT_IN_CHANNEL } from '../src/engine/drums'

describe('keyboard sound', () => {
  it('is off with no screen open', () => {
    expect(keyboardSound().on).toBe(false)
    expect(keyVelocity(90)).toBeNull()
  })

  it('scales the key\'s velocity by the strip\'s volume when on', () => {
    expect(keyVelocity(90, { on: true, volume: 100 })).toBe(90)
    expect(keyVelocity(90, { on: true, volume: 50 })).toBe(45)
    expect(keyVelocity(120, { on: true, volume: 127 })).toBe(127)
    expect(keyVelocity(90, { on: true, volume: 0 })).toBeNull()
  })

  it('takes each screen\'s default, and keeps a change for that screen only', () => {
    const leavePlayer = enterKeyboardMode('test-player', true)
    expect(keyboardSound().on).toBe(true)
    setKeyboardSound({ on: false })
    expect(keyboardSound().on).toBe(false)
    leavePlayer()
    const leaveReading = enterKeyboardMode('test-reading', false)
    expect(keyboardSound().on).toBe(false)
    setKeyboardSound({ volume: 60 })
    leaveReading()
    enterKeyboardMode('test-player', true)
    expect(keyboardSound()).toEqual({ on: false, volume: 60 })
    setKeyboardSound({ on: true })
    expect(keyboardSound().on).toBe(true)
  })
})

describe('mixer defaults', () => {
  it('mutes what a reading screen scores, and the keyboard', () => {
    expect(readingMutes({ melody: true, chords: false })).toEqual(['melody', 'keyboard'])
    expect(readingMutes({ melody: true, chords: true })).toEqual(['melody', 'comp', 'keyboard'])
    expect(readingMutes({ melody: false, chords: true })).toEqual(['comp', 'keyboard'])
  })

  it('keeps the count-in at the drums\' level when the drums are muted', () => {
    const volumes = channelVolumes({ bass: 110, comp: 85, melody: 100, drums: 95 }, { bass: false, comp: true, melody: false, drums: true })
    expect(volumes[CHANNELS.drums]).toBe(0)
    expect(volumes[CHANNELS.comp]).toBe(0)
    expect(volumes[COUNT_IN_CHANNEL]).toBe(95)
  })
})
