import { MIDIControllers } from 'spessasynth_core'
import { Sequencer, WorkletSynthesizer } from 'spessasynth_lib'
import processorUrl from 'spessasynth_lib/dist/spessasynth_processor.min.js?url'
import { lockProgram, lockVolume, masterGainFor, outputStage, SOUNDFONT_URL } from './mastering'
import type { TakeRecorder } from './takeRecorder'
import { keyVelocity } from './keyboardSound'

const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'keydown'] as const

// Download a file, reporting the share received so far
async function fetchWithProgress(url: string, onProgress: (ratio: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`Could not download the sound bank (${res.status})`)
  const total = Number(res.headers.get('content-length')) || 0
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let loaded = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    loaded += value.length
    if (total) onProgress(loaded / total)
  }
  const out = new Uint8Array(loaded)
  let offset = 0
  for (const c of chunks) {
    out.set(c, offset)
    offset += c.length
  }
  return out.buffer
}

const LIVE_PIANO_CHANNEL = 2
// An "ended" this soon after a song started may belong to the song it replaced (see Player.ended)
const LATE_END_MS = 2000
// After a hand-over, the synthesizer that played rings out this long before it loads the next chunk
const RING_OUT_MS = 2500

/** A synthesizer with the sequencer that plays songs on it. */
interface Deck { synth: WorkletSynthesizer; seq: Sequencer }

// Thin layer over SpessaSynth: sound bank loading, MIDI playback, mixer.
//
// Endless exercises hand over from one chunk to the next without a gap: loading a song makes
// SpessaSynth reset its synthesizer (cutting the reverb and the notes still ringing) and takes
// a moment, so the next chunk is loaded ahead on a second synthesizer (`queue`), paused, and
// started exactly at the hand-over (`startQueued`) while the first lets its last notes ring.
// How long after a swap of synthesizers the position is held at least where the band was (ms)
const SWAP_HOLD_MS = 250
// For a moment after a song starts, its position never runs ahead of the time gone by since: the
// sequencer can still read where the song before it stopped until its audio thread answers, which
// takes a while on a phone (the falling notes then thought the song far ahead and drew nothing)
const START_GUARD_MS = 3000
const START_SLACK_S = 0.25 // the audio clock may lead the page's a little

export class Player {
  private ctx: AudioContext
  private latencyOffset = 0 // the mixer's Sync, in seconds
  private synth: WorkletSynthesizer | null = null // the synthesizer playing now
  private seq: Sequencer | null = null // and its sequencer
  private swapFloor: { position: number; until: number } | null = null // the position held just after a swap
  private startCeiling: { position: number; at: number } | null = null // where the song started, and when (START_GUARD_MS)
  private live: WorkletSynthesizer | null = null // the synthesizer of the live piano: always the first one
  private spare: Deck | null = null // the second synthesizer, made for the first hand-over
  private spareMaking: Promise<Deck> | null = null
  private bank: ArrayBuffer | null = null // a copy of the sound bank, for the second synthesizer
  private queued: Uint8Array | null = null // the song waiting on the spare synthesizer
  private queuedReady = false
  private startedAt = 0 // when the playing song was started (performance.now())
  private volumes = new Map<number, number>()
  private programs = new Map<number, number>() // instruments chosen in the mixer (the melody's), locked on their channels
  // Loads go one at a time, so a warm-up load can't replace the song the user asked for
  private loading: Promise<void> = Promise.resolve()
  // Counts the songs asked for (play, stop, a new arrangement taking over): a load that finishes
  // after a newer request is dropped, so an older song (the question before, its old style) can
  // never start or swap in over the newer one
  private generation = 0
  private playRequested = false
  private waiting = false // wait mode: the band stands still until the keys due are played
  onEnded: () => void = () => {}
  recorder: TakeRecorder | null = null // Recordings: told of the band's songs, speed and the keys (takeRecorder.ts)

  constructor() {
    this.ctx = new AudioContext({ sampleRate: 44100 })
    // On iPhone, Web Audio is silenced by the ring/silent switch unless the session is "playback"
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    // Phones open the audio output on the first touch; doing it then, rather than on play, saves that wait
    for (const type of UNLOCK_EVENTS) window.addEventListener(type, this.unlock, true)
  }

  /** Open the audio output on a touch or click, once (and never after the player is disposed). */
  private readonly unlock = () => {
    if (this.ctx.state === 'running' || this.ctx.state === 'closed') {
      for (const type of UNLOCK_EVENTS) window.removeEventListener(type, this.unlock, true)
      return
    }
    void this.ctx.resume()
  }

  /**
   * Whether playback can start without a tap first: browsers only let a page make sound once the
   * user has touched or clicked it (here or on an earlier screen of the app).
   */
  get canPlayWithoutTap(): boolean {
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    return this.ctx.state === 'running' || !!activation?.hasBeenActive
  }

  // The output stage: the General MIDI sound bank plays well below full scale, so the band is
  // raised by about 10 dB, and a fast limiter catches the peaks so nothing distorts.
  // The mixer's master fader sets `masterGain`; the meter reads what leaves the limiter.
  private masterGain: GainNode | null = null
  private masterVolume = 100
  private meter: AnalyserNode | null = null
  private meterBuffer = new Float32Array(1024)

  private master(): AudioNode {
    if (this.masterGain) return this.masterGain
    const { input, output } = outputStage(this.ctx, this.masterVolume)
    this.masterGain = input
    this.meter = new AnalyserNode(this.ctx, { fftSize: 1024 })
    output.connect(this.ctx.destination)
    output.connect(this.meter)
    return this.masterGain
  }

  // Master volume on the mixer's 0-127 scale; 100 is the normal level, 127 about 4 dB more
  setMasterVolume(volume: number): void {
    this.masterVolume = volume
    this.masterGain?.gain.setTargetAtTime(masterGainFor(volume), this.ctx.currentTime, 0.02)
  }

  // Output level now, in dBFS: the peak and the average (RMS) of the last 23 ms
  level(): { peak: number; rms: number } {
    const buffer = this.meterBuffer
    if (!this.meter) return { peak: -100, rms: -100 }
    this.meter.getFloatTimeDomainData(buffer)
    let peak = 0
    let sum = 0
    for (const v of buffer) {
      peak = Math.max(peak, Math.abs(v))
      sum += v * v
    }
    // Convert a level to decibels (-100 for silence)
    const db = (x: number) => (x > 1e-5 ? 20 * Math.log10(x) : -100)
    return { peak: db(peak), rms: db(Math.sqrt(sum / buffer.length)) }
  }

  /**
   * The delay check (Mixer > Sync): play `count` clicks `interval` seconds apart through the
   * band's output, and return when each one leaves the speakers, in performance.now() time, as the
   * device reports it (an output that reports less than its real delay, such as Bluetooth, is
   * what the check measures).
   */
  async playClicks(count: number, interval: number): Promise<number[]> {
    await this.ctx.resume()
    const output = this.master()
    const start = this.ctx.currentTime + 0.3
    const heard: number[] = []
    const stamp = this.ctx.getOutputTimestamp?.()
    for (let k = 0; k < count; k++) {
      const at = start + k * interval
      const tone = new OscillatorNode(this.ctx, { type: 'triangle', frequency: k % 4 === 0 ? 1760 : 1320 })
      const envelope = new GainNode(this.ctx, { gain: 0 })
      envelope.gain.setValueAtTime(0, at)
      envelope.gain.linearRampToValueAtTime(0.5, at + 0.002)
      envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.06)
      tone.connect(envelope).connect(output)
      tone.start(at)
      tone.stop(at + 0.08)
      heard.push(this.outputTime(at, stamp))
    }
    return heard
  }

  /** When a moment of audio time leaves the speakers, in performance.now() time, as the device reports it. */
  private outputTime(at: number, stamp?: AudioTimestamp): number {
    if (stamp?.contextTime !== undefined && stamp.performanceTime) return stamp.performanceTime + (at - stamp.contextTime) * 1000
    const latency = (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0)
    return performance.now() + (at - this.ctx.currentTime + latency) * 1000
  }

  async init(onProgress: (ratio: number) => void): Promise<void> {
    const [soundfont] = await Promise.all([
      fetchWithProgress(SOUNDFONT_URL, onProgress),
      this.ctx.audioWorklet.addModule(processorUrl),
    ])
    this.bank = soundfont.slice(0)
    const { synth, seq } = await this.makeDeck(soundfont)
    this.synth = synth
    this.seq = seq
    this.live = synth
  }

  /** A synthesizer with the sound bank, and its sequencer (paused, playing each song once). */
  private async makeDeck(soundfont: ArrayBuffer): Promise<Deck> {
    const synth = new WorkletSynthesizer(this.ctx)
    synth.connect(this.master())
    await synth.soundBankManager.addSoundBank(soundfont, 'main')
    await synth.isReady
    const seq = new Sequencer(synth, { skipToFirstNoteOn: false })
    seq.loopCount = 0
    seq.eventHandler.addEvent('songEnded', 'player', () => this.ended(seq))
    return { synth, seq }
  }

  /**
   * A song ended. Only the playing synthesizer's end counts (the other one finishing the chunk
   * it handed over is not the end). An end arriving just after a song started, while that song
   * is far from its end, belongs to the song it replaced: the message comes from the audio thread
   * late, and the sequencer then believes it is paused, which would freeze the clock (and the
   * highlight) while the music goes on; its clock is set going again instead.
   */
  private ended(seq: Sequencer): void {
    if (seq !== this.seq) return
    const late = performance.now() - this.startedAt < LATE_END_MS && seq.currentTime < seq.duration - 0.5
    if (late) {
      // SpessaSynth keeps the paused time privately; clearing it lets the clock run again
      ;(seq as unknown as { pausedTime?: number }).pausedTime = undefined
      seq.isFinished = false
      return
    }
    this.recorder?.end(this.position)
    this.onEnded()
  }

  // Loads the MIDI and starts playing from the given time (seconds of MIDI time)
  async play(midi: Uint8Array, fromSeconds = 0): Promise<void> {
    this.requireSeq()
    // Going on from where the band is (a new style, a new piano pattern...): no reset can be heard
    if (fromSeconds > 0 && this.isPlaying && this.bank) return this.takeOver(midi)
    this.recorder?.end(this.position) // a start from the beginning ends a take
    const generation = ++this.generation
    this.swapFloor = null // a song started anew is not held where an earlier one was
    this.playRequested = true
    // A song replacing a playing one (the next chunk of an endless exercise, a new arrangement
    // going on from where the band is) never sends the note-offs of the notes still sounding
    this.releaseBand()
    this.silenceSpare()
    this.waiting = false
    const resumed = this.ctx.resume()
    await this.load(midi, 'arrangement.mid')
    await resumed
    if (generation !== this.generation) return // a newer song was asked for (or Stop) while this one loaded
    const seq = this.requireSeq() // (the deck it was loaded on: a newer request would have changed the generation)
    this.applyVolumes()
    // The start, set on the sequencer's private paused time too (see takeOver), so its clock does
    // not start from where the song before stopped
    seq.currentTime = fromSeconds
    ;(seq as unknown as { pausedTime?: number }).pausedTime = fromSeconds
    this.startedAt = performance.now()
    this.startCeiling = { position: fromSeconds, at: this.startedAt }
    seq.play()
    this.recorder?.begin(midi, fromSeconds, seq.playbackRate, { volumes: Object.fromEntries(this.volumes), master: this.masterVolume })
  }

  /** The second synthesizer, made the first time it is needed (or in the background after the warm-up). */
  private spareDeck(): Promise<Deck> {
    if (!this.bank) return Promise.reject(new Error('Player is not ready yet'))
    this.spareMaking ??= this.makeDeck(this.bank.slice(0)).then((deck) => (this.spare = deck))
    return this.spareMaking
  }

  /**
   * Go on with a new arrangement of the playing song from where the band is, without a sound of
   * the change: loading a song resets a synthesizer (cutting the ringing notes and the reverb),
   * so the new arrangement is loaded on the second synthesizer, which then starts at the band's
   * position while the first lets its notes fade. A waiting chunk (`queue`) is dropped.
   */
  private async takeOver(midi: Uint8Array): Promise<void> {
    this.queued = null
    this.queuedReady = false
    const generation = ++this.generation
    const spare = await this.spareDeck()
    const next = this.loading.then(async () => {
      if (generation !== this.generation) return // a newer song or Stop came first
      spare.seq.pause()
      await this.loadOn(spare.seq, midi, 'arrangement.mid')
      if (generation !== this.generation) return // asked for something newer while it loaded: no swap
      const playing = this.seq
      const synth = this.synth
      if (!playing || !synth) return
      spare.seq.playbackRate = playing.playbackRate
      this.applyVolumes(spare.synth)
      // The position now (the band went on while the new arrangement loaded). SpessaSynth's
      // sequencer starts its own clock from the paused time it keeps privately, which the time
      // set only updates once the audio thread answers: it is set at once, so the clock is right
      const position = playing.currentTime
      spare.seq.currentTime = position
      ;(spare.seq as unknown as { pausedTime?: number }).pausedTime = position
      if (!this.waiting) spare.seq.play() // a band waiting for the player goes on waiting
      this.recorder?.segment(midi, position)
      // For a moment after the swap the new sequencer can still read 0: the position is held up
      this.swapFloor = { position, until: performance.now() + SWAP_HOLD_MS }
      playing.pause() // its notes are released with their own fade, not cut
      this.startedAt = performance.now()
      this.spare = { synth, seq: playing }
      this.spareMaking = Promise.resolve(this.spare)
      this.synth = spare.synth
      this.seq = spare.seq
    })
    this.loading = next
    await next
  }

  /**
   * Get the next song ready on the second synthesizer, paused at its start, for `startQueued`.
   * A later call replaces the waiting song.
   */
  async queue(midi: Uint8Array): Promise<void> {
    if (!this.bank || !this.seq) return
    this.queued = midi
    this.queuedReady = false
    const spare = await this.spareDeck()
    // Loading resets that synthesizer: the chunk it just handed over first rings out
    const ringing = this.startedAt + RING_OUT_MS - performance.now()
    if (ringing > 0) await new Promise((resolve) => window.setTimeout(resolve, ringing))
    if (this.queued !== midi) return
    this.loading = this.loading.then(async () => {
      if (this.queued !== midi) return // replaced meanwhile
      // The spare synthesizer may still be ringing out the chunk it handed over
      spare.seq.pause()
      await this.loadOn(spare.seq, midi, 'next.mid')
      spare.seq.playbackRate = this.seq?.playbackRate ?? 1
      this.applyVolumes(spare.synth)
      if (this.queued === midi) this.queuedReady = true
    })
    await this.loading
  }

  /**
   * Start the queued song now, if it is this one and ready: the synthesizers swap, and the one
   * that played goes on to the end of its song, so its last notes ring. False when it is not
   * ready (then `play` it).
   */
  startQueued(midi: Uint8Array): boolean {
    this.swapFloor = null // the next chunk starts at its own beginning
    const spare = this.spare
    if (!spare || !this.synth || !this.seq || this.queued !== midi || !this.queuedReady) return false
    this.waiting = false
    this.playRequested = true
    spare.seq.play()
    this.startedAt = performance.now()
    this.spare = { synth: this.synth, seq: this.seq }
    this.spareMaking = Promise.resolve(this.spare)
    this.synth = spare.synth
    this.seq = spare.seq
    this.queued = null
    this.queuedReady = false
    return true
  }

  /** Stop the second synthesizer (a song started from the beginning replaces everything). */
  private silenceSpare(): void {
    this.queued = null
    this.queuedReady = false
    if (!this.spare) return
    this.spare.seq.pause()
    this.spare.synth.stopAll(true)
  }

  // Loads silent songs so their samples are decoded before they are needed.
  // Stops as soon as the user presses play; the rest is decoded on the way.
  async warmUp(songs: Uint8Array[]): Promise<void> {
    for (const midi of songs) {
      if (this.playRequested) break
      await this.load(midi, 'warm-up.mid')
    }
    // The second synthesizer is made now, so the first change while playing has no wait
    void this.spareDeck().catch(() => {})
  }

  private load(midi: Uint8Array, fileName: string): Promise<void> {
    // On the deck playing when its turn comes (a takeover before it may have swapped the decks)
    const next = this.loading.then(() => this.loadOn(this.requireSeq(), midi, fileName))
    this.loading = next
    return next
  }

  /** Load a song on a sequencer, resolving once it is loaded. */
  private loadOn(seq: Sequencer, midi: Uint8Array, fileName: string): Promise<void> {
    return new Promise<void>((resolve) => {
      seq.eventHandler.addEvent('songChange', 'player-load', () => {
        seq.eventHandler.removeEvent('songChange', 'player-load')
        resolve()
      })
      seq.loadNewSongList([{ binary: midi.slice().buffer, fileName }])
    })
  }

  stop(): void {
    if (!this.seq || !this.synth) return
    this.recorder?.end(this.position) // Stop or Pause ends a take
    this.generation++ // a song still loading does not start after Stop
    this.swapFloor = null
    this.startCeiling = null
    this.waiting = false
    this.seq.pause()
    this.seq.currentTime = 0
    this.synth.stopAll(true)
    this.silenceSpare()
  }

  async dispose(): Promise<void> {
    this.stop()
    for (const type of UNLOCK_EVENTS) window.removeEventListener(type, this.unlock, true)
    await this.ctx.close()
  }

  /** Whether the band is playing (or, in wait mode, standing still until the keys due are played). */
  get isPlaying(): boolean {
    return !!this.seq && (this.waiting || (!this.seq.paused && !this.seq.isFinished))
  }

  /** Whether the band stands still, waiting for the keys due (wait mode). */
  get isWaiting(): boolean {
    return this.waiting
  }

  /**
   * Wait mode: the band stops where it is, its notes released, and counts as still playing (the
   * keys played are judged, the screen stays as it is) until `goOn`.
   */
  hold(): void {
    if (!this.seq || this.waiting || !this.isPlaying) return
    this.waiting = true
    this.seq.pause()
    this.synth?.stopAll(false)
  }

  /** Wait mode: the keys due were played, the band goes on from where it stopped. */
  goOn(): void {
    if (!this.seq || !this.waiting) return
    this.waiting = false
    this.startedAt = performance.now()
    this.seq.play()
  }

  /**
   * A position as read, made sure: during the moment after a swap, raised to where the band was
   * (see takeOver); during the moment after a start, no further than the time gone by since
   * (START_GUARD_MS).
   */
  private held(position: number): number {
    const now = performance.now()
    const floor = this.swapFloor
    const raised = floor && now <= floor.until ? Math.max(position, floor.position) : position
    const start = this.startCeiling
    if (!start || now - start.at > START_GUARD_MS) return raised
    const gone = ((now - start.at) / 1000) * (this.seq?.playbackRate ?? 1)
    return Math.min(raised, start.position + gone + START_SLACK_S)
  }

  // Position inside the playing MIDI (seconds at the base tempo)
  get position(): number {
    return this.held(this.seq?.currentTime ?? 0)
  }

  // Position of what can be heard right now: the output (phone speaker, Bluetooth) plays a little
  // behind the synthesizer, so the chart follows the ears rather than the synthesizer.
  // The audio clock moves in steps; the smoothed clock keeps the chart's highlight gliding.
  /**
   * Extra delay of the output in milliseconds (the mixer's Sync), for speakers or headphones that
   * do not report theirs, such as Bluetooth: the highlight and the judging of the keys played wait for it.
   */
  setLatencyOffset(ms: number): void {
    this.latencyOffset = ms / 1000
  }

  get heardPosition(): number {
    const seq = this.seq
    if (!seq) return 0
    const latency = (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0) + this.latencyOffset
    // Just after a swap never before where the band was then (not a frame of "Count-in"), just
    // after a start never ahead of it (held), less what the output has not played yet
    return Math.max(0, this.held(seq.currentHighResolutionTime) - latency * seq.playbackRate)
  }

  /** The playback rate (1: the arrangement's own tempo, BASE_BPM). */
  get rate(): number {
    return this.seq?.playbackRate ?? 1
  }

  setRate(rate: number): void {
    if (this.seq) this.recorder?.rate(rate, this.position)
    if (this.seq) this.seq.playbackRate = rate
    if (this.spare) this.spare.seq.playbackRate = rate
  }

  setVolume(channel: number, volume: number): void {
    this.volumes.set(channel, volume)
    for (const synth of this.synths()) this.applyVolume(synth, channel, volume)
  }

  /** Play a channel on an instrument (a General MIDI program), whatever the songs loaded later ask for. */
  setProgram(channel: number, program: number): void {
    this.programs.set(channel, program)
    for (const synth of this.synths()) lockProgram(synth, channel, program)
  }

  /** Sound a player's MIDI key on a separate acoustic piano channel (always on the first synthesizer). */
  liveNoteOn(note: number, velocity: number): void {
    if (!this.live) return
    this.live.programChange(LIVE_PIANO_CHANNEL, 0)
    this.live.noteOn(LIVE_PIANO_CHANNEL, note, velocity)
  }

  /**
   * A key of the person's MIDI keyboard: sounded on the live piano only when the Mixer's Keyboard
   * strip is on (off by default: the keyboard makes its own sound), at its volume.
   */
  keyNoteOn(note: number, velocity: number): void {
    this.recorder?.keyOn(note, velocity, this.heardPosition)
    const sounded = keyVelocity(velocity)
    if (sounded !== null) this.liveNoteOn(note, sounded)
  }

  /** Release a player's monitored MIDI key without changing the backing track. */
  liveNoteOff(note: number): void {
    this.recorder?.keyOff(note, this.heardPosition)
    this.live?.noteOff(LIVE_PIANO_CHANNEL, note)
  }

  /** The synthesizers made so far. */
  private synths(): WorkletSynthesizer[] {
    return [this.synth, this.spare?.synth].filter((synth): synth is WorkletSynthesizer => !!synth)
  }

  /** Release every note of the band (all channels but the live piano) and lift the sustain pedal. */
  private releaseBand(): void {
    if (!this.synth) return
    for (let channel = 0; channel < 16; channel++) {
      if (channel === LIVE_PIANO_CHANNEL) continue
      this.synth.controllerChange(channel, MIDIControllers.sustainPedal, 0)
      this.synth.controllerChange(channel, MIDIControllers.allNotesOff, 0)
    }
  }

  // The mixer's volumes and instruments on a synthesizer (the playing one by default), after a song is loaded
  private applyVolumes(synth = this.synth): void {
    if (!synth) return
    this.volumes.forEach((v, ch) => this.applyVolume(synth, ch, v))
    this.programs.forEach((program, ch) => lockProgram(synth, ch, program))
  }

  // Locks the volume so controllers in the MIDI file cannot override the mixer
  private applyVolume(synth: WorkletSynthesizer, channel: number, volume: number): void {
    lockVolume(synth, channel, volume)
  }


  private requireSeq(): Sequencer {
    if (!this.seq) throw new Error('Player is not ready yet')
    return this.seq
  }
}
