// The player never starts (or swaps in) a song whose loading finished after a newer request: the
// question before, in its old style, cannot play over the new one (Name the progression)

import { describe, expect, it, vi } from 'vitest'

vi.mock('spessasynth_lib', () => ({ Sequencer: class {}, WorkletSynthesizer: class {} }))
vi.mock('spessasynth_lib/dist/spessasynth_processor.min.js?url', () => ({ default: '' }))
vi.mock('spessasynth_core', () => ({ MIDIControllers: { sustainPedal: 64, allNotesOff: 123 } }))

// A fake deck: a sequencer whose loads finish when the test says
function deck(name: string) {
  const seq = { name, paused: true, isFinished: false, currentTime: 0, playbackRate: 1, loaded: [] as string[],
    play() { this.paused = false }, pause() { this.paused = true } }
  const synth = { midiChannels: [], controllerChange() {}, stopAll() {}, programChange() {} }
  return { seq, synth }
}

async function makePlayer() {
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {}, setTimeout })
  vi.stubGlobal('AudioContext', class { state = 'running'; outputLatency = 0; baseLatency = 0; resume() { return Promise.resolve() } })
  vi.stubGlobal('performance', { now: () => Date.now() })
  const { Player } = await import('../src/audio/player')
  const player = new Player() as unknown as Record<string, unknown> & InstanceType<typeof Player>
  const main = deck('main')
  const spare = deck('spare')
  const pending: Array<() => void> = []
  Object.assign(player, { seq: main.seq, synth: main.synth, bank: new ArrayBuffer(1), spare,
    spareMaking: Promise.resolve(spare) })
  // Loading waits until released, and records which song went on which deck
  ;(player as unknown as { loadOn: (seq: { loaded: string[] }, midi: Uint8Array, file: string) => Promise<void> }).loadOn =
    (seq, midi) => new Promise((resolve) => pending.push(() => { seq.loaded.push(String(midi[0])); resolve() }))
  // Finish every load, those started by earlier ones too
  const release = async () => {
    for (let round = 0; round < 20; round++) {
      await new Promise((r) => setTimeout(r, 0))
      while (pending.length) pending.shift()!()
    }
  }
  return { player, main, spare, release }
}

describe('player requests', () => {
  it('Stop while a song loads: it does not start afterwards', async () => {
    const { player, main, release } = await makePlayer()
    const playing = player.play(new Uint8Array([1]))
    player.stop()
    await release()
    await playing
    expect(main.seq.paused).toBe(true)
  })

  it('a new song asked for while a new arrangement of the old one loads: the old one is not swapped in', async () => {
    const { player, main, spare, release } = await makePlayer()
    main.seq.paused = false // the old question is playing
    const takeover = player.play(new Uint8Array([2]), 3) // its style changed: goes on from where it is
    const fresh = player.play(new Uint8Array([3])) // the next question
    await release()
    await Promise.all([takeover, fresh])
    expect(spare.seq.paused).toBe(true) // the old question's new arrangement never started
    expect(main.seq.loaded.at(-1)).toBe('3')
    expect(main.seq.paused).toBe(false) // the new question plays
  })
})
