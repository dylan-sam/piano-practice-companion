// Interval & Chord Invaders (Ear Training): a wave of note-shaped invaders marches down. One at a
// time an invader sounds an interval or a chord of the key; name it (a button, a number key, or
// by playing it on a MIDI keyboard) and the cannon shoots it down. A wrong answer costs a heart
// and the right one is shown and heard again. The key's tonic or cadence plays first. Each wave
// is a little faster; the game ends when the hearts are gone or the invaders reach the shields.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Player } from '../../audio/player'
import { hearNotes } from '../../audio/hear'
import { usePlayer } from '../../audio/usePlayer'
import { useMidiKeyboard } from '../../audio/useMidiKeyboard'
import { BASE_BPM } from '../../engine/arrange'
import { ExerciseStatus } from '../../exercises/ExerciseControls'
import { keyReferenceMidi } from '../../exercises/nameProgression'
import { MidiButton } from '../../exercises/ReadingControls'
import { countAnswer } from '../../library/practiceLog'
import { useStoredSettings } from '../../library/useStoredSettings'
import { prettyNoteName } from '../../music/chords'
import { Wordmark } from '../../ui/AppLink'
import { recordBest, recordGame } from '../gameCheck'
import { gameState, useGame } from '../gameState'
import { drawSprite, PALETTE } from '../pixels'
import { INVADER_ART } from './invadersArt'
import { playSound, type GameSound } from '../sounds'
import {
  choicesOf, CHORDS, COLUMNS, DEFAULT_INVADERS, FORMATION_HEIGHT, FORMATION_WIDTH, formationBottom, INTERVALS, isInvadersSettings,
  keysAnswer, makeQuestion, march, questionItem, MIN_CHOICES, newWave, waveSpeed, pickTarget, points, ROWS, type Direction, type Formation, type Invader,
  type InvadersSettings, type Question,
} from './invaders'
import { GAME_SPEEDS } from '../speed'
import { loadMistakes, recordMiss, recordRight } from '../mistakes'
import { FocusOption } from '../FocusOption'
import '../game.css'

const SETTINGS_KEY = 'eartraining:invaders'
const LIVES = 3
const SHIELD_LINE = 0.8 // of the field's height: invaders reaching it win
const FAST_MS = 2500 // an answer this soon after the sound is fast (Perfect)
const SHOT_MS = 260
const NEXT_MS = 650 // the pause before the next invader asks
const REFERENCE_MS = { tonic: 2600, cadence: 4800 }
const DIRECTIONS: { id: Direction; text: string }[] = [
  { id: 'up', text: 'Up' }, { id: 'down', text: 'Down' }, { id: 'together', text: 'Together' }, { id: 'mixed', text: 'Mixed' },
]

type Phase = 'setup' | 'listen' | 'play' | 'over'

/** What the game loop keeps between frames. */
interface Run {
  formation: Formation
  target: Invader | null
  question: Question | null
  askedAt: number
  shot: { invader: Invader; at: number; fast: boolean } | null
  laser: { invader: Invader; at: number } | null
  booms: { col: number; row: number; x: number; y: number; at: number; fast: boolean }[]
  reveal: { text: string; at: number } | null
  score: number
  combo: number
  lives: number
  keyPc: number
  mistakes: Record<string, number> // the game's mistakes when it started (Focus on my mistakes)
  last: number
  banner: { text: string; at: number } | null
  waiting: boolean // between an answer and the next question
  step: number // the march's notes played
  stepAt: number // when the last one played
}

/** A new game's state, in a key (also drawn, still, before the first game). */
function freshRun(keyPc: number): Run {
  return {
    formation: newWave(1), target: null, question: null, askedAt: 0, shot: null, laser: null, booms: [], reveal: null,
    score: 0, combo: 0, lives: LIVES, keyPc, last: performance.now(), banner: null, waiting: true, step: 0, stepAt: 0,
    mistakes: loadMistakes('invaders'),
  }
}

/** The invaders screen. */
export function InvadersGame() {
  const playerRef = useRef<Player | null>(null)
  const readiness = usePlayer(playerRef, () => {}, () => [])
  const [settings, store] = useStoredSettings<InvadersSettings>(SETTINGS_KEY, DEFAULT_INVADERS, isInvadersSettings)
  const [phase, setPhase] = useState<Phase>('setup')
  const [result, setResult] = useState<{ score: number; wave: number; newBest: boolean } | null>(null)
  const game = useGame()
  const effects = game.settings.effects
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const run = useRef<Run | null>(null)
  useEffect(() => { run.current ??= freshRun(0) }, [])
  const phaseRef = useRef<Phase>('setup')
  const timers = useRef<number[]>([])
  const choices = choicesOf(settings)
  const speedRef = useRef(settings.speed)
  useEffect(() => { speedRef.current = settings.speed }, [settings.speed])
  const names = settings.mode === 'intervals'
    ? Object.fromEntries(INTERVALS.map((i) => [i.id, i.id])) : Object.fromEntries(CHORDS.map((c) => [c.id, c.id]))

  /** Run something later (forgotten when the game ends or the screen closes). */
  const later = useCallback((ms: number, act: () => void) => { timers.current.push(window.setTimeout(act, ms)) }, [])
  useEffect(() => () => { for (const t of timers.current) window.clearTimeout(t) }, [])

  /** Move to a phase (the drawing loop reads it from a ref). */
  const goTo = useCallback((next: Phase) => { phaseRef.current = next; setPhase(next) }, [])

  /** Sound the question of the invader asking. */
  const hear = useCallback(() => {
    const r = run.current
    if (r?.question && playerRef.current) hearNotes(playerRef.current, r.question.notes, r.question.together)
  }, [])

  /** The next invader asks its question. */
  const ask = useCallback(() => {
    const r = run.current
    if (!r || phaseRef.current !== 'play') return
    r.target = pickTarget(r.formation)
    r.question = r.target ? makeQuestion(settings, r.keyPc, Math.random, r.mistakes) : null
    r.askedAt = performance.now()
    r.waiting = false
    hear()
  }, [settings, hear])

  /** The end of the game: the best scores kept, the result shown. */
  const finish = useCallback(() => {
    const r = run.current
    if (!r) return
    goTo('over')
    const newBest = r.score > (gameState().best.invadersScore ?? 0)
    recordBest('invaders', r.formation.wave)
    recordBest('invadersScore', r.score)
    setResult({ score: r.score, wave: r.formation.wave, newBest })
  }, [goTo])

  /** Judge an answer to the invader asking. */
  const answer = useCallback((id: string) => {
    const r = run.current
    if (!r || phaseRef.current !== 'play' || !r.question || !r.target || r.waiting) return
    r.waiting = true
    const right = id === r.question.answer
    countAnswer('ear', right)
    const item = questionItem(settings.mode, r.question.answer)
    if (right) recordRight('invaders', item)
    else recordMiss('invaders', item)
    if (right) {
      const fast = performance.now() - r.askedAt < FAST_MS
      r.shot = { invader: r.target, at: performance.now(), fast }
      playSound('shoot')
      later(SHOT_MS, () => {
        const target = r.shot?.invader
        if (!target) return
        target.alive = false
        playSound('explode')
        r.combo++
        r.score += points(fast, r.combo)
        r.booms.push({ col: target.col, row: target.row, x: r.formation.x, y: r.formation.y, at: performance.now(), fast })
        recordGame('invadersHit')
        r.shot = null
        if (r.formation.invaders.every((i) => !i.alive)) {
          recordGame('invadersWave')
          r.formation = newWave(r.formation.wave + 1)
          r.banner = { text: `WAVE ${r.formation.wave}`, at: performance.now() }
          playSound('levelUp')
          later(1400, ask)
        } else later(NEXT_MS, ask)
      })
      return
    }
    // Wrong: the invader shoots back; the right answer is shown and heard again
    r.laser = { invader: r.target, at: performance.now() }
    later(350, () => playSound('hurt'))
    r.combo = 0
    r.lives--
    r.reveal = { text: `It was ${names[r.question.answer] ?? r.question.answer}`, at: performance.now() }
    later(500, hear)
    if (r.lives <= 0) later(900, finish)
    else later(2200, ask)
  }, [later, ask, hear, finish, names, settings.mode])

  /** Start a game: a new wave, then the key's tonic (intervals) or cadence (chords), then the first question. */
  const start = useCallback(async () => {
    const player = playerRef.current
    if (!player || choices.length < MIN_CHOICES) return
    for (const t of timers.current) window.clearTimeout(t)
    timers.current = []
    const keyPc = settings.key === 'random' ? Math.floor(Math.random() * 12) : settings.key
    run.current = { ...freshRun(keyPc), banner: { text: `KEY OF ${prettyNoteName(keyPc).toUpperCase()}`, at: performance.now() } }
    setResult(null)
    goTo('listen')
    const reference = settings.mode === 'chords' ? 'major cadence' : 'tonic'
    await player.play(keyReferenceMidi(reference, keyPc, false, BASE_BPM))
    later(settings.mode === 'chords' ? REFERENCE_MS.cadence : REFERENCE_MS.tonic, () => { goTo('play'); ask() })
  }, [choices.length, settings, goTo, later, ask])

  // Keys played on a MIDI keyboard answer too (and sound on the live piano when the Mixer's Keyboard strip is on)
  const onNoteOn = useCallback((note: number, held: Set<number>, velocity: number) => {
    playerRef.current?.keyNoteOn(note, velocity)
    const r = run.current
    if (!r?.question || r.waiting || phaseRef.current !== 'play') return
    // A chord: judged once as many different notes are held as it has (a doubled root counts once)
    const distinct = (notes: Iterable<number>) => new Set([...notes].map((n) => n % 12)).size
    if (r.question.symbol && distinct(held) < distinct(r.question.notes)) return
    const right = keysAnswer(r.question, held, note)
    if (right === null) return
    answer(right ? r.question.answer : '')
  }, [answer])
  const onNoteOff = useCallback((note: number) => { playerRef.current?.liveNoteOff(note) }, [])
  const keyboard = useMidiKeyboard(onNoteOn, onNoteOff)

  // Number keys answer, Space hears again
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (phaseRef.current !== 'play' || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
      if (event.key === ' ') { event.preventDefault(); hear(); return }
      const index = event.key === '0' ? 9 : Number(event.key) - 1
      if (index >= 0 && index < choices.length) answer(choices[index])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choices, answer, hear])

  // The drawing loop: the wave marches while the game plays
  useEffect(() => {
    let frame = 0
    const tick = () => {
      const canvas = canvasRef.current
      const r = run.current
      if (canvas && r) {
        const now = performance.now()
        const seconds = Math.min(0.05, (now - r.last) / 1000)
        r.last = now
        if (phaseRef.current === 'play') {
          r.formation = { ...march(r.formation, seconds, speedRef.current), invaders: r.formation.invaders }
          // The march's four bass notes, faster as the invaders come down and the waves go on
          const stepMs = Math.max(220, 700 - r.formation.y * 500) / waveSpeed(r.formation.wave)
          if (now - r.stepAt >= stepMs) {
            r.stepAt = now
            playSound(`march${r.step % 4}` as GameSound)
            r.step++
          }
          if (formationBottom(r.formation) >= SHIELD_LINE) finish()
        }
        paint(canvas, r, now, effects, phaseRef.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [effects, finish])

  /** Change the settings (only between games). */
  const change = (next: Partial<InvadersSettings>) => store(next)
  /** Add or take away one interval or chord. */
  const toggle = (list: 'intervals' | 'chords', id: string) =>
    change({ [list]: settings[list].includes(id) ? settings[list].filter((x) => x !== id) : [...settings[list], id] })

  return (
    <div className="app invaders">
      <header className="topbar">
        <Wordmark>Interval &amp; Chord Invaders</Wordmark>
        <span className="topbar-spacer" />
        <MidiButton keyboard={keyboard} />
      </header>
      <main className="game-main invaders-main">
        <ExerciseStatus error="" readiness={readiness} keyboard={keyboard} midiNeeded={false} />


        {(phase === 'setup' || phase === 'over') && <section className="invaders-setup pixel-panel" aria-label="Game settings">
          {result && <p className="invaders-result pixel-font">Game over · wave {result.wave} · {result.score} points
            {result.score > 0 && result.newBest ? ' · best score!' : ''}</p>}
          <div className="invaders-row" role="radiogroup" aria-label="What the invaders play">
            {(['intervals', 'chords'] as const).map((mode) => (
              <button key={mode} role="radio" aria-checked={settings.mode === mode} className="chip" onClick={() => change({ mode })}>
                {mode === 'intervals' ? 'Intervals' : 'Chords (Roman numerals)'}
              </button>
            ))}
          </div>
          {settings.mode === 'intervals' ? <>
            <fieldset className="invaders-choices"><legend>Intervals</legend>
              {INTERVALS.map((i) => <label key={i.id}><input type="checkbox" checked={settings.intervals.includes(i.id)}
                onChange={() => toggle('intervals', i.id)} /> {i.id} <small>{i.name}</small></label>)}
            </fieldset>
            <div className="invaders-row" role="radiogroup" aria-label="Notes played">
              {DIRECTIONS.map((d) => <button key={d.id} role="radio" aria-checked={settings.direction === d.id} className="chip"
                onClick={() => change({ direction: d.id })}>{d.text}</button>)}
            </div>
          </> : <fieldset className="invaders-choices"><legend>Chords of the key</legend>
            {CHORDS.map((c, i) => <span key={c.id} className="invaders-chord">
              {(i === 0 || CHORDS[i - 1].group !== c.group) && <strong className="invaders-group">{c.group}</strong>}
              <label><input type="checkbox" checked={settings.chords.includes(c.id)} onChange={() => toggle('chords', c.id)} /> {c.id}</label>
            </span>)}
          </fieldset>}
          <div className="invaders-row" role="radiogroup" aria-label="Invaders' speed">
            <span>Speed</span>
            {GAME_SPEEDS.map((speed) => <button key={speed.id} role="radio" aria-checked={(settings.speed ?? 'normal') === speed.id} className="chip"
              onClick={() => change({ speed: speed.id })}>{speed.text}</button>)}
          </div>
          <div className="invaders-row">
            <FocusOption game="invaders" checked={!!settings.focus} onChange={(focus) => change({ focus })} />
          </div>
          <label className="invaders-row">Key
            <select className="select" value={String(settings.key)} onChange={(e) => change({ key: e.target.value === 'random' ? 'random' : Number(e.target.value) })}>
              <option value="random">Random key</option>
              {Array.from({ length: 12 }, (_, pc) => <option key={pc} value={pc}>{prettyNoteName(pc)} major</option>)}
            </select>
          </label>
          <p className="sight-hint">The key's {settings.mode === 'chords' ? 'cadence (I–IV–V–I)' : 'tonic'} plays first. Answer with the buttons, the number keys,
            or play it on a MIDI keyboard: {settings.mode === 'chords' ? 'the chord, in any voicing' : 'the second note, in any octave'}.</p>
          <button className="pixel-button invaders-start" disabled={readiness.kind !== 'ready' || choices.length < MIN_CHOICES} onClick={() => void start()}>
            {choices.length < MIN_CHOICES ? `Choose ${MIN_CHOICES} at least` : phase === 'over' ? 'Play again' : 'Start'}
          </button>
        </section>}
        <canvas ref={canvasRef} className="invaders-canvas" aria-label="Invaders: name what the glowing invader plays" />
        {phase === 'play' && <div className="invaders-answers" role="group" aria-label="Answers">
          {choices.map((id, i) => (
            <button key={id} className="pixel-button" onClick={() => answer(id)} title={i < 10 ? `Key ${(i + 1) % 10}` : undefined}>{names[id]}</button>
          ))}
          <button className="chip" onClick={hear} title="Space">Hear again</button>
        </div>}
      </main>
    </div>
  )
}

/** A palette colour. */
const color = (key: string) => PALETTE[key]

/** The sprite of an invader's row, in the frame of the march. */
function invaderArt(row: number, frame: number) {
  const kind = row === 0 ? 'eighth' : row === 1 ? 'quarter' : 'whole'
  return INVADER_ART[`${kind}${frame ? 2 : 1}` as keyof typeof INVADER_ART]
}

/** Draw one frame of the game. */
function paint(canvas: HTMLCanvasElement, r: Run, now: number, effects: boolean, phase: Phase): void {
  const ratio = window.devicePixelRatio || 1
  const width = Math.round(canvas.clientWidth * ratio)
  const height = Math.round(canvas.clientHeight * ratio)
  if (!width || !height) return
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
  const g = canvas.getContext('2d')
  if (!g) return
  const scale = Math.max(2, Math.floor(width / 190))
  g.fillStyle = color('k')
  g.fillRect(0, 0, width, height)
  // Stars
  g.fillStyle = color('K')
  for (let i = 0; i < 40; i++) g.fillRect((i * 97) % width, (i * 53 + i * i) % Math.round(height * 0.75), scale, scale)

  const f = r.formation
  const cellW = (FORMATION_WIDTH * width) / COLUMNS
  const cellH = (FORMATION_HEIGHT * height) / ROWS
  const centre = (inv: { col: number; row: number }, fx = f.x, fy = f.y) =>
    ({ x: fx * width + (inv.col + 0.5) * cellW, y: fy * height + (inv.row + 0.5) * cellH })
  const frame = Math.floor(now / 500) % 2
  for (const inv of f.invaders) {
    if (!inv.alive) continue
    const art = invaderArt(inv.row, frame)
    const { x, y } = centre(inv)
    const asking = r.target === inv && phase === 'play'
    if (asking) {
      g.fillStyle = color('y')
      const pulse = Math.round(scale * (2 + Math.sin(now / 120)))
      g.fillRect(x - (art.w * scale) / 2 - pulse, y - (art.h * scale) / 2 - pulse, art.w * scale + pulse * 2, art.h * scale + pulse * 2)
      g.fillStyle = color('k')
      g.fillRect(x - (art.w * scale) / 2 - scale, y - (art.h * scale) / 2 - scale, art.w * scale + scale * 2, art.h * scale + scale * 2)
    }
    drawSprite(g, art, x - (art.w * scale) / 2, y - (art.h * scale) / 2, scale)
  }

  // Shields, one per life, and the cannon under the invader asking
  const shieldY = SHIELD_LINE * height + scale * 2
  for (let i = 0; i < LIVES; i++) {
    if (i >= r.lives) continue
    const art = INVADER_ART.shield
    drawSprite(g, art, ((i + 1) / (LIVES + 1)) * width - (art.w * scale) / 2, shieldY, scale)
  }
  const cannon = INVADER_ART.cannon
  const aim = r.target ? centre(r.target).x : width / 2
  const cannonY = height - cannon.h * scale - scale * 3
  drawSprite(g, cannon, aim - (cannon.w * scale) / 2, cannonY, scale)

  // The shot going up, the laser coming down
  if (r.shot) {
    const t = Math.min(1, (now - r.shot.at) / SHOT_MS)
    const to = centre(r.shot.invader)
    g.fillStyle = color('w')
    g.fillRect(aim - scale / 2, cannonY + (to.y - cannonY) * t, scale, scale * 5)
  }
  if (r.laser) {
    const t = (now - r.laser.at) / 400
    if (t > 1) r.laser = null
    else {
      const from = centre(r.laser.invader)
      g.fillStyle = color('r')
      g.fillRect(from.x - scale / 2, from.y + (cannonY - from.y) * t, scale * 2, scale * 4)
    }
  }

  // Explosions, and Perfect or Good
  r.booms = r.booms.filter((b) => now - b.at < 600)
  for (const b of r.booms) {
    const { x, y } = centre(b, b.x, b.y)
    const art = INVADER_ART.boom
    drawSprite(g, art, x - (art.w * scale) / 2, y - (art.h * scale) / 2, scale)
    if (effects) {
      const t = (now - b.at) / 600
      g.globalAlpha = 1 - t
      g.fillStyle = color(b.fast ? 'y' : 'C')
      g.font = `${Math.round(scale * 5)}px 'Press Start 2P', monospace`
      g.textAlign = 'center'
      g.fillText(b.fast ? 'PERFECT' : 'GOOD', x, y - cellH * 0.6 - t * 20 * ratio)
      g.globalAlpha = 1
    }
  }

  // Score, wave, combo; a banner; the answer after a mistake
  g.font = `${Math.round(scale * 4)}px 'Press Start 2P', monospace`
  g.textAlign = 'left'
  g.fillStyle = color('w')
  g.fillText(`SCORE ${r.score}`, scale * 3, scale * 7)
  g.textAlign = 'right'
  g.fillText(`WAVE ${f.wave}`, width - scale * 3, scale * 7)
  if (effects && r.combo >= 2) {
    g.textAlign = 'center'
    g.fillStyle = color('y')
    g.fillText(`COMBO x${Math.min(4, r.combo)}`, width / 2, scale * 7)
  }
  for (let i = 0; i < r.lives; i++) drawSprite(g, INVADER_ART.heart, scale * 3 + i * scale * 9, scale * 10, scale)
  const banner = r.banner && now - r.banner.at < 1600 ? r.banner : null
  if (banner) {
    g.textAlign = 'center'
    g.fillStyle = color('y')
    g.font = `${Math.round(scale * 7)}px 'Press Start 2P', monospace`
    g.fillText(banner.text, width / 2, height * 0.5)
  }
  if (r.reveal && now - r.reveal.at < 2000) {
    g.textAlign = 'center'
    g.fillStyle = color('o')
    g.font = `${Math.round(scale * 5)}px 'Press Start 2P', monospace`
    g.fillText(r.reveal.text, width / 2, height * 0.62)
  }
  if (phase === 'listen') {
    g.textAlign = 'center'
    g.fillStyle = color('G')
    g.font = `${Math.round(scale * 4)}px 'Press Start 2P', monospace`
    g.fillText('LISTEN TO THE KEY', width / 2, height * 0.62)
  }
  if (phase === 'over') {
    g.textAlign = 'center'
    g.fillStyle = color('r')
    g.font = `${Math.round(scale * 8)}px 'Press Start 2P', monospace`
    g.fillText('GAME OVER', width / 2, height * 0.45)
  }
}
