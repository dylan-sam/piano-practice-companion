// The screen kept on in the native app: the Midi plugin's keep-screen-on flag, set while
// practising and cleared after (the web views have no Screen Wake Lock)

import { describe, expect, it, vi } from 'vitest'

const calls: string[] = []
vi.mock('../src/audio/nativeMidi', () => ({
  usesNativeMidi: () => true,
  Midi: { keepAwake: async () => { calls.push('keepAwake') }, allowSleep: async () => { calls.push('allowSleep') } },
}))
vi.mock('../src/library/practiceLog', () => ({ lastActivityAt: () => Date.now(), markActivity: () => {} }))
vi.mock('../src/audio/midiConnection', () => ({ onMidiData: () => () => {} }))

describe('screen kept on in the native app', () => {
  it('sets the flag once while practising and clears it after', async () => {
    vi.stubGlobal('document', { visibilityState: 'visible' })
    const { update } = await import('../src/library/wakeLock')
    await update(true)
    await update(true)
    expect(calls).toEqual(['keepAwake'])
    await update(false)
    expect(calls).toEqual(['keepAwake', 'allowSleep'])
    vi.unstubAllGlobals()
  })
})
