// The games' sound effects, made on the spot with the Web Audio API (no sound files): square and
// triangle tones swept in pitch and bursts of filtered noise, as arcade machines of the 1970s and
// 1980s made them. They play on their own audio context, apart from the band, and only while the
// game's sounds are on (Appearance, Game).

import { gameState } from './gameState'

export type GameSound =
  | 'shoot' // a shot fired
  | 'explode' // an enemy destroyed
  | 'hurt' // the player hit
  | 'march0' | 'march1' | 'march2' | 'march3' // the invaders' four marching steps
  | 'coin' // a pickup
  | 'levelUp' // a level gained, a wave cleared
  | 'combo' // a progression combo
  | 'wrong' // a key that does nothing
  | 'zap' // lightning
  | 'freeze' // time or enemies slowed
  | 'heal' // health won back
  | 'boss' // a boss comes
  | 'gem' // an XP gem picked up

let context: AudioContext | null = null
let noise: AudioBuffer | null = null
const VOLUME = 0.16

/** The effects' audio context, made on first use (after a click, so the browser lets it play). */
function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

/** A second of white noise, made once. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}

/** A tone swept from one pitch to another (Hz) over `seconds`, fading out. */
function tone(ctx: AudioContext, type: OscillatorType, from: number, to: number, seconds: number, at = 0, volume = VOLUME): void {
  const start = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + seconds + 0.02)
}

/** A burst of noise through a low-pass filter closing from `from` to `to` Hz. */
function burst(ctx: AudioContext, from: number, to: number, seconds: number, volume = VOLUME * 1.6): void {
  const start = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = noiseBuffer(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + seconds)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start(start)
  source.stop(start + seconds + 0.02)
}

// The four notes of the marching bass, low and short
const MARCH = [98, 87, 78, 73]

/** Play a sound effect (nothing while the game's sounds are off). */
export function playSound(sound: GameSound): void {
  if (!gameState().settings.sounds) return
  const ctx = audio()
  if (!ctx) return
  switch (sound) {
    case 'shoot': tone(ctx, 'square', 1400, 180, 0.16, 0, VOLUME * 0.7); break
    case 'explode': burst(ctx, 3000, 80, 0.35); tone(ctx, 'triangle', 220, 40, 0.3); break
    case 'hurt': burst(ctx, 900, 60, 0.5); tone(ctx, 'sawtooth', 300, 60, 0.45, 0, VOLUME * 0.6); break
    case 'coin': tone(ctx, 'square', 988, 988, 0.07, 0, VOLUME * 0.6); tone(ctx, 'square', 1319, 1319, 0.18, 0.07, VOLUME * 0.6); break
    case 'levelUp': [523, 659, 784, 1047].forEach((f, i) => tone(ctx, 'square', f, f, 0.12, i * 0.08, VOLUME * 0.6)); break
    case 'combo': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(ctx, 'triangle', f, f * 1.01, 0.14, i * 0.05)); burst(ctx, 6000, 200, 0.6, VOLUME); break
    case 'wrong': tone(ctx, 'square', 140, 110, 0.12, 0, VOLUME * 0.5); break
    case 'zap': burst(ctx, 8000, 1500, 0.25, VOLUME); tone(ctx, 'sawtooth', 1800, 90, 0.25, 0, VOLUME * 0.5); break
    case 'freeze': [1568, 1319, 1047, 784].forEach((f, i) => tone(ctx, 'triangle', f, f * 1.02, 0.25, i * 0.06, VOLUME * 0.7)); break
    case 'heal': [523, 784, 1047].forEach((f, i) => tone(ctx, 'sine', f, f, 0.2, i * 0.07, VOLUME * 0.9)); break
    case 'boss': [110, 104, 98, 92].forEach((f, i) => tone(ctx, 'sawtooth', f, f * 0.95, 0.3, i * 0.25, VOLUME)); break
    case 'gem': tone(ctx, 'square', 1760 + Math.random() * 400, 2600, 0.05, 0, VOLUME * 0.35); break
    default: {
      const step = Number(sound.slice(-1))
      tone(ctx, 'square', MARCH[step], MARCH[step] * 0.98, 0.09, 0, VOLUME * 0.9)
    }
  }
}
