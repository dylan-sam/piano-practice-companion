// The Runner (Chord Sightreading, Display): a game instead of the chart. The runner (you, dressed
// as in your studio) runs through the song in time with the band; each chord is a crate on the
// track, its name above it, reached when the chord begins. Play the chord while it lasts and the
// crate breaks open (Perfect on the change, Good later, with hit effects on); a chord missed
// makes the runner trip. Drawn on a canvas in the game palette; a phone held upright is asked to
// turn sideways.

import { useEffect, useRef, type RefObject } from 'react'
import type { Slot } from '../../engine/timeline'
import { recordGame } from '../gameCheck'
import { useGame, type GameState } from '../gameState'
import { drawSprite, PALETTE, recolor, type Sprite } from '../pixels'
import { dressKeys, lookOf } from '../roomLayout'
import { usePortraitPhone } from '../usePortraitPhone'
import { RUNNER_ART, RUNNER_FRAMES, RUNNER_TRIP } from './runnerArt'
import '../game.css'

const AHEAD_BEATS = 8 // beats of track shown in front of the runner
const RUNNER_AT = 0.18 // of the width: where the runner is
const PERFECT_WITHIN = 0.35 // beats after the change for a Perfect
const EFFECT_MS = 700
const TRIP_MS = 600

/** What the screen tells the Runner: a chord played (and when), a chord missed. */
export interface RunnerEvents {
  hit: (slot: Slot, beat: number) => void
  miss: (slot: Slot) => void
}

interface Pop { slot: Slot; at: number; perfect: boolean }

/** The props: the chords, their names, the band's beat, and the events' ref (set here). */
export interface RunnerProps {
  slots: Slot[] // the chords of the timeline playing (or about to play)
  label: (slot: Slot) => string
  beat: () => number
  playing: boolean
  eventsRef: RefObject<RunnerEvents | null>
}

/** The runner's frames, in a look (the studio's "You"). */
function dressed(game: GameState): { run: Sprite[]; trip: Sprite } {
  const swaps = dressKeys(lookOf(game, 'char-you'))
  return { run: RUNNER_FRAMES.map((frame) => recolor(frame, swaps)), trip: recolor(RUNNER_TRIP, swaps) }
}

/** The Runner, drawn while mounted. */
export function RunnerView({ slots, label, beat, playing, eventsRef }: RunnerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useGame()
  const portrait = usePortraitPhone()
  const state = useRef({
    slots, label, beat, effects: game.settings.effects, art: dressed(game),
    broken: new Map<Slot, Pop>(), missed: new Set<Slot>(), trippedAt: -Infinity, combo: 0, score: 0, misses: 0, hits: 0,
  })
  useEffect(() => { Object.assign(state.current, { slots, label, beat, effects: game.settings.effects, art: dressed(game) }) })

  // A new song or line starts clean
  useEffect(() => {
    const s = state.current
    s.broken = new Map()
    s.missed = new Set()
    s.combo = 0
    s.score = 0
    s.misses = 0
    s.hits = 0
  }, [slots])

  // The run's end: counted for the game (a clean run, without a miss, too)
  const wasPlaying = useRef(false)
  useEffect(() => {
    const s = state.current
    const last = s.slots.at(-1)
    if (wasPlaying.current && !playing && last && s.hits > 0 && beat() >= last.start) {
      recordGame('runnerRun')
      if (!s.misses && s.hits >= 4) recordGame('runnerClean')
    }
    wasPlaying.current = playing
  }, [playing, beat])

  // The screen's events
  useEffect(() => {
    let perfect = 0
    let good = 0
    eventsRef.current = {
      hit: (slot, at) => {
        const s = state.current
        const isPerfect = at - slot.start <= PERFECT_WITHIN
        s.broken.set(slot, { slot, at: performance.now(), perfect: isPerfect })
        s.combo++
        s.hits++
        s.score += (isPerfect ? 150 : 100) * Math.min(4, Math.max(1, Math.ceil(s.combo / 4)))
        if (isPerfect) perfect++
        else good++
      },
      miss: (slot) => {
        const s = state.current
        s.missed.add(slot)
        s.trippedAt = performance.now()
        s.combo = 0
        s.misses++
      },
    }
    return () => {
      eventsRef.current = null
      if (perfect) recordGame('perfect', perfect)
      if (good) recordGame('good', good)
    }
  }, [eventsRef])

  // On a short screen (a phone held sideways) the game is brought into view when the band starts
  useEffect(() => {
    if (playing && window.innerHeight < 520) canvasRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [playing])

  // The drawing loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || portrait) return
    let frame = 0
    const draw = () => {
      paint(canvas, state.current)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [portrait])

  if (portrait) {
    return <div className="falling-turn pixel-panel"><strong className="pixel-font">Turn your phone sideways</strong>
      <span>The Runner needs the width of the screen. Or turn it off in Display to read the chart.</span></div>
  }
  return <canvas ref={canvasRef} className="runner-canvas" aria-label="Runner: play each chord before you reach its crate" />
}

/** A palette colour. */
const color = (key: string) => PALETTE[key]

/** Draw one frame of the Runner. */
function paint(canvas: HTMLCanvasElement, s: {
  slots: Slot[]; label: (slot: Slot) => string; beat: () => number; effects: boolean; art: { run: Sprite[]; trip: Sprite }
  broken: Map<Slot, Pop>; missed: Set<Slot>; trippedAt: number; combo: number; score: number
}): void {
  const ratio = window.devicePixelRatio || 1
  const width = Math.round(canvas.clientWidth * ratio)
  const height = Math.round(canvas.clientHeight * ratio)
  if (!width || !height) return
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
  const g = canvas.getContext('2d')
  if (!g) return
  const now = performance.now()
  const beat = s.beat()
  const scale = Math.max(2, Math.floor(height / 70))
  const groundY = Math.round(height * 0.74)
  const runnerX = width * RUNNER_AT
  const perBeat = (width - runnerX) / AHEAD_BEATS
  const xOf = (b: number) => runnerX + (b - beat) * perBeat

  // Sky, skyline (slower), ground
  g.fillStyle = color('b')
  g.fillRect(0, 0, width, groundY)
  const sky = RUNNER_ART.skyline
  const skyW = sky.w * scale
  const skyShift = ((beat * perBeat * 0.25) % skyW + skyW) % skyW
  for (let x = -skyShift; x < width; x += skyW) drawSprite(g, sky, x, groundY - sky.h * scale, scale)
  const tile = RUNNER_ART.ground
  const tileW = tile.w * scale
  const shift = ((beat * perBeat) % tileW + tileW) % tileW
  for (let y = groundY; y < height; y += tile.h * scale) {
    for (let x = -shift; x < width; x += tileW) drawSprite(g, y === groundY ? tile : RUNNER_ART.dirt, x, y, scale)
  }

  // The crates, their chord names, and the pieces of the broken ones. A crate reaches the
  // runner's front as its chord begins, and waits there while the chord is due
  const gate = RUNNER_ART.gate
  const front = ((s.art.run[0].w / 2 + gate.w / 2 + 1) * scale)
  const fontPx = Math.max(8, Math.round(scale * 4))
  for (const slot of s.slots) {
    const arrives = xOf(slot.start) + front
    if (arrives > width + 40 * scale) break
    if (xOf(slot.start + slot.beats) + front < -20 * scale) continue
    // The chord's span: a band on the ground, green once played
    const pop = s.broken.get(slot)
    const due = !pop && !s.missed.has(slot) && beat < slot.start + slot.beats
    const x = due || pop ? Math.max(arrives, runnerX + front) : arrives
    g.fillStyle = color(pop ? 'l' : s.missed.has(slot) ? 'r' : 'y')
    g.fillRect(Math.round(arrives), groundY, Math.max(scale, Math.round(slot.beats * perBeat) - scale), scale)
    const gx = x - (gate.w * scale) / 2
    const gy = groundY - gate.h * scale
    if (pop) {
      const t = Math.min(1, (now - pop.at) / EFFECT_MS)
      if (t < 1) {
        g.globalAlpha = 1 - t
        drawSprite(g, RUNNER_ART.splinter, gx, gy - t * 20 * scale, scale)
        drawSprite(g, RUNNER_ART.coin, gx + 4 * scale, gy - 6 * scale - t * 16 * scale, scale)
        if (s.effects) {
          g.fillStyle = color(pop.perfect ? 'y' : 'C')
          g.font = `${fontPx}px 'Press Start 2P', monospace`
          g.textAlign = 'center'
          g.fillText(pop.perfect ? 'PERFECT' : 'GOOD', runnerX, gy - 18 * scale - t * 10 * scale)
        }
        g.globalAlpha = 1
      }
    } else {
      drawSprite(g, s.missed.has(slot) ? recolor(gate, { n: 'r', u: 'o', N: 'r' }) : gate, gx, gy, scale)
    }
    if (!pop) {
      // The chord as the sheets write it, in the app's font (it has the chord signs)
      g.fillStyle = color('w')
      g.font = `700 ${Math.round(fontPx * 1.6)}px 'IBM Plex Sans Variable', system-ui, sans-serif`
      g.textAlign = 'center'
      g.fillText(s.label(slot), x, gy - 4 * scale)
    }
  }

  // The runner: running, or tripping after a miss
  const tripping = now - s.trippedAt < TRIP_MS
  const art = tripping ? s.art.trip : s.art.run[Math.floor(beat * 2) % s.art.run.length]
  const bob = tripping ? 0 : (Math.floor(beat * 2) % 2) * scale
  drawSprite(g, art, runnerX - (art.w * scale) / 2, groundY - art.h * scale - bob, scale)

  if (!s.slots.length) {
    g.font = `${fontPx}px 'Press Start 2P', monospace`
    g.textAlign = 'center'
    g.fillStyle = color('y')
    g.fillText('PRESS PLAY TO RUN', width / 2, height * 0.35)
  }

  // Score and combo
  g.font = `${fontPx}px 'Press Start 2P', monospace`
  g.textAlign = 'left'
  g.fillStyle = color('w')
  g.fillText(`SCORE ${s.score}`, scale * 3, scale * 7)
  if (s.effects && s.combo >= 2) {
    g.textAlign = 'right'
    g.fillStyle = color('y')
    g.fillText(`COMBO ${s.combo}`, width - scale * 3, scale * 7)
  }
}
