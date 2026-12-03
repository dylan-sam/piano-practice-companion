// The falling-notes reader (an alternative to the sheet in the melody sightreaders): notes fall
// onto a keyboard in time with the band, the right hand in blue and the left in orange, and turn
// green when hit. With hit effects on, each hit shows Perfect or Good with a burst of pixels, and
// a combo counts the hits in a row. Drawn on a canvas in the game palette; on a phone held upright
// it asks to be turned sideways. On a phone the keyboard holds only the song's notes, and says so
// when even those are too many to draw keys that can be told apart.

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { recordGame } from '../gameCheck'
import { useGame } from '../gameState'
import { PALETTE } from '../pixels'
import { usePortraitPhone } from '../usePortraitPhone'
import type { JudgedKey } from '../../exercises/useMelodyJudging'
import { useDrawerScreen } from '../../ui/useNarrowScreen'
import { fittedRange, GOOD_WITHIN, gradeHit, isBlack, keyboardRange, whiteKeys, type FallingNote, type HitGrade } from './fallingNotes'
import '../game.css'

const LOOKAHEAD_BEATS = 6 // beats of notes shown above the keyboard
const KEYBOARD_SHARE = 0.2 // of the canvas height
const EFFECT_MS = 700
const FLUSH_MS = 4000 // grades are written to the game every few seconds
const MIN_WHITE_PX = 16 // narrower white keys (CSS pixels) cannot be told apart on a phone

interface Effect { x: number; y: number; grade: HitGrade; born: number; seed: number }

/** The props: the notes, the band's beat, the bars' starts and what is held and judged. */
export interface FallingViewProps {
  notes: FallingNote[]
  beat: () => number // the band's heard beat
  bars: number[] // beats where bars start
  playing: boolean
  held: ReadonlySet<number>
  anyOctave: boolean
  keyListenerRef: RefObject<JudgedKey | null> // set here: told of each key judged
}

/** Where each key of the range is drawn: its left edge and width, in canvas pixels. */
function keyLayout(low: number, high: number, width: number): Map<number, { x: number; w: number; black: boolean }> {
  const whites = Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((p) => !isBlack(p))
  const whiteW = width / whites.length
  const layout = new Map<number, { x: number; w: number; black: boolean }>()
  let white = 0
  for (let pitch = low; pitch <= high; pitch++) {
    if (isBlack(pitch)) {
      const w = whiteW * 0.62
      layout.set(pitch, { x: white * whiteW - w / 2, w, black: true })
    } else {
      layout.set(pitch, { x: white * whiteW, w: whiteW, black: false })
      white++
    }
  }
  return layout
}

/** The falling notes, drawn while mounted. */
export function FallingView({ notes, beat, bars, playing, held, anyOctave, keyListenerRef }: FallingViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useGame()
  const effectsOn = game.settings.effects
  const portrait = usePortraitPhone()
  // The keys drawn: on a phone only the song's notes, elsewhere whole octaves
  const phone = useDrawerScreen()
  const range = useMemo(() => (phone ? fittedRange(notes) : keyboardRange(notes)), [phone, notes])
  const width = useCanvasWidth(canvasRef, !portrait)
  const whites = whiteKeys(range[0], range[1])
  const tooWide = phone && width > 0 && whites * MIN_WHITE_PX > width
  // What changes every frame lives in refs, so the drawing loop never restarts
  const state = useRef({ hit: new Set<FallingNote>(), missed: new Set<FallingNote>(), wrong: new Map<number, number>(),
    effects: [] as Effect[], combo: 0, best: 0, perfect: 0, good: 0, lastFlush: 0, notes, held, effectsOn, anyOctave, beat, bars, range })
  // The latest props for the drawing loop, after each render
  useEffect(() => { Object.assign(state.current, { notes, held, effectsOn, anyOctave, beat, bars, range }) })

  // A new piece starts with nothing hit
  useEffect(() => {
    const s = state.current
    s.hit = new Set()
    s.missed = new Set()
    s.combo = 0
  }, [notes])

  // Grades are kept for the game a few at a time; a piece played to its end counts once
  const wasPlaying = useRef(false)
  useEffect(() => {
    const s = state.current
    if (wasPlaying.current && !playing && s.hit.size > 0 && notes.length && beat() >= notes.at(-1)!.start) recordGame('fallingRun')
    if (!playing) flush(s)
    wasPlaying.current = playing
  }, [playing, notes, beat])
  useEffect(() => () => flush(state.current), [])

  // Each key judged: a grade and an effect when right, a red key when wrong
  useEffect(() => {
    keyListenerRef.current = (at, pitch, right) => {
      const s = state.current
      if (!right) {
        s.wrong.set(pitch, performance.now())
        s.combo = 0
        return
      }
      const { note, grade } = gradeHit(s.notes, s.hit, at, pitch, s.anyOctave)
      if (note) s.hit.add(note)
      s.combo++
      s.best = Math.max(s.best, s.combo)
      if (grade === 'perfect') s.perfect++
      else s.good++
      s.effects.push({ x: note?.pitch ?? pitch, y: 0, grade, born: performance.now(), seed: Math.random() })
      if (performance.now() - s.lastFlush > FLUSH_MS) flush(s)
    }
    return () => { keyListenerRef.current = null }
  }, [keyListenerRef])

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
      <span>The falling notes need the width of the screen. Or turn them off in Display to read the sheet.</span></div>
  }
  return <>
    {tooWide && <p className="falling-wide" role="status">This song spans {whites} white keys, more than this screen can draw
      clearly: its keys are narrow. A tablet or a computer shows it better, or turn the falling notes off in Display to read the sheet.</p>}
    <canvas ref={canvasRef} className="falling-canvas" aria-label="Falling notes: play each note as it reaches the keyboard" />
  </>
}

/** The width of a canvas in CSS pixels, followed as it changes while `shown` (0 before it is drawn). */
function useCanvasWidth(canvasRef: RefObject<HTMLCanvasElement | null>, shown: boolean): number {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !shown) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [canvasRef, shown])
  return width
}

/** Write the grades counted since the last write to the game (Perfect and Good hits). */
function flush(s: { perfect: number; good: number; lastFlush: number }): void {
  if (s.perfect) recordGame('perfect', s.perfect)
  if (s.good) recordGame('good', s.good)
  s.perfect = 0
  s.good = 0
  s.lastFlush = performance.now()
}

/** A palette colour. */
const color = (key: string) => PALETTE[key]

/** Draw one frame. */
function paint(canvas: HTMLCanvasElement, s: {
  notes: FallingNote[]; hit: Set<FallingNote>; missed: Set<FallingNote>; wrong: Map<number, number>; effects: Effect[]
  combo: number; held: ReadonlySet<number>; effectsOn: boolean; beat: () => number; bars: number[]; range: [number, number]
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
  const [low, high] = s.range
  const keys = keyLayout(low, high, width)
  const keyboardH = Math.max(48 * ratio, Math.round(height * KEYBOARD_SHARE))
  const hitY = height - keyboardH
  const perBeat = hitY / LOOKAHEAD_BEATS
  const unit = Math.max(2, Math.round(ratio * 2)) // the pixel size of outlines
  const yOf = (b: number) => Math.round(hitY - (b - beat) * perBeat)

  g.fillStyle = color('k')
  g.fillRect(0, 0, width, height)
  // Lanes at each C, and the bars' lines
  g.fillStyle = color('K')
  for (const [pitch, key] of keys) if (pitch % 12 === 0) g.fillRect(Math.round(key.x), 0, unit / 2, hitY)
  for (const start of s.bars) {
    const y = yOf(start)
    if (y < 0 || y > hitY) continue
    g.fillStyle = color('g')
    g.fillRect(0, y, width, unit / 2)
  }

  // The notes, the left hand under the right
  for (const note of s.notes) {
    if (note.end < beat - 1) continue
    if (note.start > beat + LOOKAHEAD_BEATS) break
    const key = keys.get(note.pitch)
    if (!key) continue
    if (!s.hit.has(note) && !s.missed.has(note) && note.start + GOOD_WITHIN * 2 < beat) {
      s.missed.add(note) // passed without a hit: the combo ends
      s.combo = 0
    }
    const top = yOf(note.end)
    const bottom = yOf(note.start)
    const h = Math.max(unit * 3, bottom - top - unit)
    const [fill, edge] = s.hit.has(note) ? ['l', 'e'] : s.missed.has(note) ? ['g', 'K'] : note.hand === 'right' ? ['c', 'B'] : ['o', 'r']
    const x = Math.round(key.x + unit / 2)
    const w = Math.max(unit * 2, Math.round(key.w - unit))
    g.fillStyle = color(edge)
    g.fillRect(x, bottom - h, w, h)
    g.fillStyle = color(fill)
    g.fillRect(x + unit, bottom - h + unit, w - unit * 2, h - unit * 2)
  }

  // The hit line and the keyboard: white keys, then black ones; held keys lit, wrong ones red
  g.fillStyle = color('y')
  g.fillRect(0, hitY - unit, width, unit)
  const lit = (pitch: number) => {
    const wrongAt = s.wrong.get(pitch)
    if (wrongAt && now - wrongAt < 300) return 'r'
    return s.held.has(pitch) ? 'y' : null
  }
  for (const black of [false, true]) {
    for (const [pitch, key] of keys) {
      if (key.black !== black) continue
      const h = black ? Math.round(keyboardH * 0.6) : keyboardH
      g.fillStyle = color('k')
      g.fillRect(Math.round(key.x), hitY, Math.round(key.w), h)
      g.fillStyle = color(lit(pitch) ?? (black ? 'K' : 'w'))
      g.fillRect(Math.round(key.x) + unit / 2, hitY, Math.round(key.w) - unit, h - unit / 2)
      if (!black && pitch % 12 === 0) {
        g.fillStyle = color('g')
        g.font = `${Math.round(7 * ratio)}px 'Press Start 2P', monospace`
        g.textAlign = 'center'
        g.fillText(`C${Math.floor(pitch / 12) - 1}`, key.x + key.w / 2, height - 6 * ratio)
      }
    }
  }

  // Perfect and Good, a burst of pixels, and the combo
  s.effects = s.effects.filter((e) => now - e.born < EFFECT_MS)
  if (!s.effectsOn) return
  for (const effect of s.effects) {
    const key = keys.get(effect.x) ?? keys.get(Math.min(high, Math.max(low, effect.x)))
    if (!key) continue
    const t = (now - effect.born) / EFFECT_MS
    const cx = key.x + key.w / 2
    const tone = effect.grade === 'perfect' ? 'y' : 'C'
    g.globalAlpha = 1 - t
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + effect.seed
      const r = t * 34 * ratio
      g.fillStyle = color(i % 2 ? tone : 'w')
      g.fillRect(Math.round(cx + Math.cos(angle) * r), Math.round(hitY - 6 * ratio + Math.sin(angle) * r * 0.6), unit * 2, unit * 2)
    }
    g.fillStyle = color(tone)
    g.font = `${Math.round(10 * ratio)}px 'Press Start 2P', monospace`
    g.textAlign = 'center'
    g.fillText(effect.grade === 'perfect' ? 'PERFECT' : 'GOOD', cx, hitY - (18 + t * 26) * ratio)
    g.globalAlpha = 1
  }
  if (s.combo >= 2) {
    g.fillStyle = color('y')
    g.font = `${Math.round(10 * ratio)}px 'Press Start 2P', monospace`
    g.textAlign = 'left'
    g.fillText(`COMBO ${s.combo}`, 10 * ratio, 20 * ratio)
  }
}
