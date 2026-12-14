// Recording a take (Recordings > Start recording): what the band played and the keys of the MIDI
// keyboard, as the player gives them (player.ts calls it). Times are positions in the band's MIDI
// (seconds at its base tempo), as the screens judge the keys: so a key is where it was heard
// against the band (the Sync applied), whatever the tempo. A take is:
//
//   segments  the band's MIDI files, each from the position it started at to where the next took
//             over (a new style or piano pattern while playing) or the take ended
//   rates     the speed of the band (the tempo slider, Speed up, Adapt the tempo) from each position
//   keys      each key: its pitch, how hard it was struck, and from and to what position
//   mix       the mixer's channel volumes and master when the take started
//
// The take begins when the band starts after Start recording, and ends when it stops: Stop,
// Pause, the end of the song, a start from the beginning, or leaving the screen. recordings.ts
// keeps it; recordingExport.ts makes its files.

/** A stretch of the band: one MIDI file, played from `from` to `until` (positions in it). */
export interface TakeSegment { midi: Uint8Array; from: number; until: number }

/** A key of the MIDI keyboard: when it went down and up (positions), and how hard. */
export interface TakeKey { pitch: number; velocity: number; on: number; off: number }

/** The mixer when the take started: the volume of each MIDI channel (0 for a muted part) and the master. */
export interface TakeMix { volumes: Record<number, number>; master: number }

/** A finished take, before it is named and kept. */
export interface Take {
  segments: TakeSegment[]
  rates: { at: number; rate: number }[]
  keys: TakeKey[]
  mix: TakeMix
}

/** Where the recorder is: nothing asked, waiting for the band to start, or recording. */
export type TakeState = 'idle' | 'armed' | 'recording'

/** The recorder of one player: armed by Start recording, fed by the player, it hands each finished take on. */
export class TakeRecorder {
  state: TakeState = 'idle'
  startedAt = 0 // when the take began (performance.now()), for the time shown
  private segments: TakeSegment[] = []
  private rates: { at: number; rate: number }[] = []
  private keys: TakeKey[] = []
  private down = new Map<number, { velocity: number; on: number }>()
  private mix: TakeMix = { volumes: {}, master: 100 }

  private onTake: (take: Take) => void
  private onChange: () => void

  /** `onTake` receives each finished take; `onChange` is told when the state changes. */
  constructor(onTake: (take: Take) => void, onChange: () => void = () => {}) {
    this.onTake = onTake
    this.onChange = onChange
  }

  /** Start recording: the take begins when the band next starts. */
  arm(): void {
    this.state = 'armed'
    this.onChange()
  }

  /** Give up before the band started, or stop now (keeping what was recorded). */
  cancel(position: number): void {
    if (this.state === 'recording') this.end(position)
    this.state = 'idle'
    this.onChange()
  }

  /** The band started from `from` with this MIDI file and speed: an armed recorder begins its take. */
  begin(midi: Uint8Array, from: number, rate: number, mix: TakeMix): void {
    if (this.state !== 'armed') return
    this.state = 'recording'
    this.startedAt = performance.now()
    this.segments = [{ midi, from, until: from }]
    this.rates = [{ at: from, rate }]
    this.keys = []
    this.down.clear()
    this.mix = { volumes: { ...mix.volumes }, master: mix.master }
    this.onChange()
  }

  /** Another arrangement took over at `position` (a new style or pattern while playing). */
  segment(midi: Uint8Array, position: number): void {
    if (this.state !== 'recording') return
    this.segments.at(-1)!.until = position
    this.segments.push({ midi, from: position, until: position })
  }

  /** The band's speed changed at `position`. */
  rate(rate: number, position: number): void {
    if (this.state !== 'recording') return
    const last = this.rates.at(-1)!
    if (last.rate === rate) return
    if (position <= last.at) last.rate = rate
    else this.rates.push({ at: position, rate })
  }

  /** A key went down at `position`. */
  keyOn(pitch: number, velocity: number, position: number): void {
    if (this.state !== 'recording') return
    this.closeKey(pitch, position) // struck again before it was released
    this.down.set(pitch, { velocity, on: position })
  }

  /** A key went up at `position`. */
  keyOff(pitch: number, position: number): void {
    if (this.state === 'recording') this.closeKey(pitch, position)
  }

  /** The band stopped at `position`: the take ends and is handed on (a take with nothing heard is dropped). */
  end(position: number): void {
    if (this.state !== 'recording') return
    for (const pitch of [...this.down.keys()]) this.closeKey(pitch, position)
    this.segments.at(-1)!.until = Math.max(this.segments.at(-1)!.from, position)
    this.state = 'idle'
    const take: Take = { segments: this.segments, rates: this.rates, keys: this.keys, mix: this.mix }
    this.segments = []
    this.keys = []
    this.rates = []
    if (take.segments.some((segment) => segment.until > segment.from)) this.onTake(take)
    this.onChange()
  }

  /** A key held is let go at `position`. */
  private closeKey(pitch: number, position: number): void {
    const held = this.down.get(pitch)
    if (!held) return
    this.down.delete(pitch)
    this.keys.push({ pitch, velocity: held.velocity, on: held.on, off: Math.max(held.on, position) })
  }
}
