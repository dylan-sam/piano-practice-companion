// The falling-notes reader (an alternative to the sheet in the melody sightreaders): notes fall
// onto a keyboard in time with the band, as rounded bars with their note's name, the right hand in
// the theme's light and the left in its second colour (stageColors.ts), and turn green when hit.
// A faint line crosses the stage at each chord change, the chord's name at its right end.
// The key played lights in the colour of its note. With hit effects on, each hit shows Perfect or
// Good with a ring, and a combo counts the hits in a row. Drawn on a canvas; on a phone held
// upright it asks to be turned sideways. On a phone the keyboard holds only the song's notes, and says so
// when even those are too many to draw keys that can be told apart.

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { recordGame } from '../gameCheck'
import { useGame } from '../gameState'
import { chordName } from '../../music/abc'
import { spellRoot, type Chord } from '../../music/chords'
import { useDisplay } from '../../ui/display'
import { usePortraitPhone } from '../usePortraitPhone'
import type { JudgedKey } from '../../exercises/useMelodyJudging'
import { useDrawerScreen } from '../../ui/useNarrowScreen'
import { fittedRange, GOOD_WITHIN, gradeHit, isBlack, keyboardRange, whiteKeys, type FallingNote, type HitGrade } from './fallingNotes'
import { useStageColors, type StageColors } from './stageColors'
import '../game.css'

const LOOKAHEAD_BEATS = 4 // beats of notes shown above the keyboard: a beat is tall, so a note is long and slim
const KEYBOARD_SHARE = 0.16 // of the canvas height
const BAR_SHARE = 0.68 // of a key's width: a note is a slim bar over its key
const EFFECT_MS = 700
const FLUSH_MS = 4000 // grades are written to the game every few seconds
const MIN_WHITE_PX = 16 // narrower white keys (CSS pixels) cannot be told apart on a phone
const WHITE_PX = 40 // a comfortable white key: a wider screen shows more octaves, each key about this wide

interface Effect { x: number; y: number; grade: HitGrade; born: number; seed: number }

/** The props: the notes, the band's beat, the bars' starts and what is held and judged. */
export interface FallingViewProps {
  notes: FallingNote[]
  beat: () => number // the band's heard beat
  bars: number[] // beats where bars start
  chords: { at: number; chord: Chord }[] // where the chord changes, and to what
  playing: boolean
  held: ReadonlySet<number>
  anyOctave: boolean
  keyListenerRef: RefObject<JudgedKey | null> // set here: told of each key judged
  keyPc: number // the key played in (its tonic's pitch class): the notes' names are spelled in it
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
export function FallingView({ notes, beat, bars, chords, playing, held, anyOctave, keyListenerRef, keyPc }: FallingViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const colors = useStageColors()
  const game = useGame()
  const effectsOn = game.settings.effects
  const portrait = usePortraitPhone()
  // The keys drawn: on a phone only the song's notes, elsewhere whole octaves, as many as the
  // width holds with keys about WHITE_PX wide (two at least)
  const phone = useDrawerScreen()
  const width = useCanvasWidth(canvasRef, !portrait)
  const octaves = Math.max(2, Math.min(7, Math.floor(width / (7 * WHITE_PX))))
  const range = useMemo(() => (phone ? fittedRange(notes) : keyboardRange(notes, octaves)), [phone, notes, octaves])
  const whites = whiteKeys(range[0], range[1])
  // The chord changes, named in the Display menu's notation
  const display = useDisplay()
  const changes = useMemo(() => chords.map(({ at, chord }) => ({ at, name: chordName(chord, keyPc, display) })), [chords, keyPc, display])
  const tooWide = phone && width > 0 && whites * MIN_WHITE_PX > width
  // What changes every frame lives in refs, so the drawing loop never restarts
  const state = useRef({ hit: new Set<FallingNote>(), missed: new Set<FallingNote>(), wrong: new Map<number, number>(),
    effects: [] as Effect[], combo: 0, best: 0, perfect: 0, good: 0, lastFlush: 0, notes, held, effectsOn, anyOctave, beat, bars, changes, range, keyPc })
  // The latest props for the drawing loop, after each render
  useEffect(() => { Object.assign(state.current, { notes, held, effectsOn, anyOctave, beat, bars, changes, range, keyPc }) })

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
      if (colors.current) paint(canvas, state.current, colors.current)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [portrait, colors])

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

/**
 * A rectangle with rounded corners (a plain one where the browser has no roundRect). `top` false
 * keeps the top corners square, for a key hanging from the hit line.
 */
function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number, top = true): void {
  const r = Math.min(radius, w / 2, h / 2)
  g.beginPath()
  if (g.roundRect) g.roundRect(x, y, w, h, top ? r : [0, 0, r, r])
  else g.rect(x, y, w, h)
  g.fill()
}

/**
 * Set the largest font, up to `most` pixels, at which a text fits in `room` pixels of width.
 * Returns the size set.
 */
function fitText(g: CanvasRenderingContext2D, text: string, most: number, room: number, family: string): number {
  let size = Math.floor(most)
  g.font = `700 ${size}px ${family}`
  const width = g.measureText(text).width
  if (width > room) size = Math.floor(size * room / width)
  g.font = `700 ${size}px ${family}`
  return size
}

/** A note's name for its bar, spelled in the key played (F♯ in D major, B♭ in C), with typeset signs. */
const nameOf = (pitch: number, keyPc: number) => spellRoot(((pitch % 12) + 12) % 12, keyPc).replace('b', '\u266d').replace('#', '\u266f')

/** Draw one frame in the theme's colours. */
function paint(canvas: HTMLCanvasElement, s: {
  notes: FallingNote[]; hit: Set<FallingNote>; missed: Set<FallingNote>; wrong: Map<number, number>; effects: Effect[]
  combo: number; held: ReadonlySet<number>; effectsOn: boolean; beat: () => number; bars: number[]
  changes: { at: number; name: string }[]; range: [number, number]; keyPc: number
}, c: StageColors): void {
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
  const yOf = (b: number) => hitY - (b - beat) * perBeat
  const gap = Math.max(1, Math.round(ratio)) // between the keys and around the notes

  g.fillStyle = c.stage
  g.fillRect(0, 0, width, height)
  // Lanes at each C, and the bars' lines
  g.fillStyle = c.lane
  for (const [pitch, key] of keys) if (pitch % 12 === 0) g.fillRect(Math.round(key.x), 0, gap, hitY)
  for (const start of s.bars) {
    const y = yOf(start)
    if (y >= 0 && y <= hitY) g.fillRect(0, Math.round(y), width, gap)
  }
  // A faint line at each chord change, under the notes (its name is written over them, below)
  // The chords' names at the size of the notes' names on a white key
  const whiteW = width / whiteKeys(low, high)
  const chordSize = Math.round(Math.max(12 * ratio, Math.min(20 * ratio, whiteW * BAR_SHARE * 0.7)))
  const shownChanges = s.changes.filter(({ at }) => yOf(at) >= chordSize && yOf(at) <= hitY)
  g.globalAlpha = 0.45
  g.fillStyle = c.line
  for (const { at } of shownChanges) g.fillRect(0, Math.round(yOf(at)), width, Math.max(1, Math.round(1.5 * ratio)))
  g.globalAlpha = 1

  // The notes, the left hand under the right, each named at its foot when there is room
  const sounding = new Map<number, string>() // the keys a note is reaching now, and its colour
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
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
    const w = Math.max(gap * 3, Math.round(key.w * (key.black ? 0.9 : BAR_SHARE)))
    const radius = Math.min(w / 2, 8 * ratio) // round ends, like a pill on a narrow key
    const h = Math.max(radius * 2, bottom - top - gap * 2)
    const fill = s.hit.has(note) ? c.hit : s.missed.has(note) ? c.missed : note.hand === 'right' ? c.right : c.left
    const x = key.x + (key.w - w) / 2
    g.fillStyle = fill
    rounded(g, x, bottom - h, w, h, radius)
    if (note.start <= beat && note.end > beat) sounding.set(note.pitch, fill)
    // The name inside the bar, clear of its edges: a margin on each side and below
    const name = nameOf(note.pitch, s.keyPc)
    const margin = Math.max(3 * ratio, w * 0.14)
    const size = fitText(g, name, Math.min(20 * ratio, w * 0.7), w - margin * 2, c.font)
    if (size >= 9 * ratio && h >= size + margin * 2) {
      g.fillStyle = c.label
      g.fillText(name, x + w / 2, bottom - margin)
    }
  }

  // Each chord's name at the right end of its line, on a dark tab so a note under it cannot hide it
  g.font = `700 ${chordSize}px ${c.font}`
  g.textAlign = 'right'
  g.textBaseline = 'bottom'
  for (const { at, name } of shownChanges) {
    const y = Math.round(yOf(at))
    const pad = 5 * ratio
    const w = g.measureText(name).width + pad * 2
    g.globalAlpha = 0.75
    g.fillStyle = c.stage
    rounded(g, width - w - 4 * ratio, y - chordSize - pad, w, chordSize + pad, 4 * ratio)
    g.globalAlpha = 0.9
    g.fillStyle = c.text
    g.fillText(name, width - 4 * ratio - pad, y - pad / 2)
    g.globalAlpha = 1
  }
  g.textBaseline = 'alphabetic'

  // The keyboard under the stage: ivory keys with round feet and a gap between them, a shaded
  // foot on the white keys, a lit edge on the black ones. A held key lights in its note's colour
  // (the hit line's when no note is there), a wrong one in red for a moment
  const lit = (pitch: number) => {
    const wrongAt = s.wrong.get(pitch)
    if (wrongAt && now - wrongAt < 300) return c.wrong
    return s.held.has(pitch) ? sounding.get(pitch) ?? c.line : null
  }
  const keyGap = Math.max(2 * ratio, Math.round(gap * 2))
  const keyRadius = 6 * ratio
  const foot = 5 * ratio
  for (const [pitch, key] of keys) {
    if (key.black) continue
    const x = key.x + keyGap / 2
    const w = key.w - keyGap
    const h = keyboardH - keyGap
    const light = lit(pitch)
    g.fillStyle = light ?? c.whiteShade
    rounded(g, x, hitY, w, h, keyRadius, false)
    g.fillStyle = light ?? c.white
    rounded(g, x, hitY, w, h - foot, keyRadius, false)
    if (pitch % 12 === 0) {
      // The C's name at the key's foot, clear of its edges
      const name = `C${Math.floor(pitch / 12) - 1}`
      const margin = Math.max(3 * ratio, w * 0.12)
      fitText(g, name, Math.min(18 * ratio, w * 0.6), w - margin * 2, c.font)
      g.fillStyle = light ? c.label : c.keyLabel
      g.fillText(name, key.x + key.w / 2, hitY + h - foot - margin)
    }
  }
  for (const [pitch, key] of keys) {
    if (!key.black) continue
    const w = key.w * 0.86
    const x = key.x + (key.w - w) / 2
    const h = Math.round(keyboardH * 0.6)
    const light = lit(pitch)
    g.fillStyle = c.stage // a thin outline against the white keys
    rounded(g, x - keyGap / 2, hitY, w + keyGap, h + keyGap / 2, keyRadius * 0.7, false)
    g.fillStyle = light ?? c.black
    rounded(g, x, hitY, w, h, keyRadius * 0.6, false)
    if (!light) {
      g.fillStyle = c.blackShine
      rounded(g, x + w * 0.2, hitY + h - 7 * ratio, w * 0.6, 3 * ratio, 1.5 * ratio)
    }
  }

  // The hit line over the keys, softly lit
  g.save()
  g.shadowColor = c.line
  g.shadowBlur = 14 * ratio
  g.fillStyle = c.line
  g.fillRect(0, hitY - 3 * ratio, width, 3 * ratio)
  g.restore()

  // Perfect and Good with a widening ring, and the combo
  s.effects = s.effects.filter((e) => now - e.born < EFFECT_MS)
  if (!s.effectsOn) return
  for (const effect of s.effects) {
    const key = keys.get(effect.x) ?? keys.get(Math.min(high, Math.max(low, effect.x)))
    if (!key) continue
    const t = (now - effect.born) / EFFECT_MS
    const cx = key.x + key.w / 2
    const tone = effect.grade === 'perfect' ? c.hit : c.line
    g.globalAlpha = 1 - t
    g.strokeStyle = tone
    g.lineWidth = 2 * ratio
    g.beginPath()
    g.ellipse(cx, hitY, (8 + t * 26) * ratio, (4 + t * 10) * ratio, 0, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = tone
    g.font = `700 ${Math.round(12 * ratio)}px ${c.font}`
    g.textAlign = 'center'
    g.fillText(effect.grade === 'perfect' ? 'Perfect' : 'Good', cx, hitY - (18 + t * 26) * ratio)
    g.globalAlpha = 1
  }
  if (s.combo >= 2) {
    g.fillStyle = c.text
    g.font = `700 ${Math.round(13 * ratio)}px ${c.font}`
    g.textAlign = 'left'
    g.fillText(`Combo ${s.combo}`, 12 * ratio, 22 * ratio)
  }
}
