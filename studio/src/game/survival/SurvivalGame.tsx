// Survival (Games menu): you stand in the middle, enemies come from every side, and the only way
// to fight is to play. Each enemy has what destroys it written on it: a chord bat (its chord, any
// inversion), a scale ghost (five notes of its scale in a row, up or down), an interval slime (its
// two notes). Every chord played also fires its family's weapon when it is ready (each has a
// cooldown; another family shortens them all), and chords moving round the cycle of fifths make
// combos that grow with their length. XP gems bring level-ups with upgrades to choose. Survive ten
// minutes. Plays with a MIDI keyboard.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Player } from '../../audio/player'
import { usePlayer } from '../../audio/usePlayer'
import { useMidiKeyboard } from '../../audio/useMidiKeyboard'
import { ExerciseStatus } from '../../exercises/ExerciseControls'
import { MidiButton } from '../../exercises/ReadingControls'
import { countAnswer, markActivity } from '../../library/practiceLog'
import { useStoredSettings } from '../../library/useStoredSettings'
import { Wordmark } from '../../ui/AppLink'
import { useDisplay } from '../../ui/display'
import { recordBest, recordGame } from '../gameCheck'
import { gameState, useGame } from '../gameState'
import { drawSprite, PALETTE, recolor, type Sprite } from '../pixels'
import { personArt } from '../roomLayout'
import { playSound } from '../sounds'
import { SURVIVAL_ART } from './survivalArt'
import { loadMistakes, recordMiss, recordRight } from '../mistakes'
import { FocusOption } from '../FocusOption'
import { GAME_SPEEDS, speedFactor } from '../speed'
import {
  BOSS_EVERY, comboEffect, comboLength, comboName, COOLDOWN_S, DEFAULT_SURVIVAL, destroys, enemySpeed, FAMILIES, fireWeapon, heldChord,
  isSurvivalSettings, labelLines, makeTarget, nextTarget, spawnGap, upgradeChoices, WEAPONS, WIN_SECONDS, xpFor,
  type EnemyKind, type Family, type Played, type Press, type SurvivalSettings, type Target, type Upgrade,
} from './survival'
import '../game.css'

const SETTINGS_KEY = 'eartraining:survival'
const START_HP = 100
const TOUCH_DAMAGE = 14 // health a second while an enemy touches you
const TOUCH = 0.06 // how close an enemy must be to touch you (field heights)
const PICK_UP = 0.12 // how close XP gems fly to you
const BOSS_HP = 3
const FAMILY_COLORS: Record<Family, string> = { major: 'y', minor: 'c', dominant: 'o', diminished: 'p' }
const KIND_NAMES: Record<EnemyKind, string> = { chord: 'Chord bats', scale: 'Scale ghosts', interval: 'Interval slimes' }

interface Enemy { id: number; target: Target; x: number; y: number; hp: number; boss: boolean; flash: number; phase: number; touched: boolean }
interface Gem { x: number; y: number; value: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; born: number; color: string; size: number }
interface Floater { x: number; y: number; text: string; color: string; born: number; size: number }
interface Ring { x: number; y: number; to: number; born: number; ms: number; color: string }
interface Bolt { points: [number, number][]; born: number; color: string }

type Phase = 'setup' | 'play' | 'levelup' | 'over' | 'won'

/** Everything a game keeps between frames (positions in field heights; the player at the centre). */
interface Run {
  t: number
  mistakes: Record<string, number> // Survival's mistakes when the game started (Focus on my mistakes)
  hp: number
  maxHp: number
  xp: number
  level: number
  enemies: Enemy[]
  gems: Gem[]
  sparks: Spark[]
  floaters: Floater[]
  rings: Ring[]
  bolts: Bolt[]
  nextSpawn: number
  nextBoss: number
  cooldowns: Record<Family, number>
  lastFamily: Family | null
  played: Played[]
  presses: Press[]
  chordShape: string // the chord held last read (not read again until the keys change)
  freezeUntil: number
  slowUntil: number
  shieldUntil: number
  doubleXpUntil: number
  shake: number
  ups: Record<string, number>
  kills: number
  score: number
  banner: { text: string; sub: string; at: number; color: string } | null
  last: number
  nextId: number
  aspect: number
}

/** A new game. */
function freshRun(): Run {
  return {
    t: 0, hp: START_HP, maxHp: START_HP, xp: 0, level: 1, enemies: [], gems: [], sparks: [], floaters: [], rings: [], bolts: [],
    nextSpawn: 1, nextBoss: BOSS_EVERY, cooldowns: { major: 0, minor: 0, dominant: 0, diminished: 0 }, lastFamily: null,
    played: [], presses: [], chordShape: '', freezeUntil: 0, slowUntil: 0, shieldUntil: 0, doubleXpUntil: 0, shake: 0, ups: {},
    kills: 0, score: 0, banner: null, last: performance.now(), nextId: 1, aspect: 1.6, mistakes: loadMistakes('survival'),
  }
}

/** The Survival screen. */
export function SurvivalGame() {
  const playerRef = useRef<Player | null>(null)
  const readiness = usePlayer(playerRef, () => {}, () => [])
  const [settings, store] = useStoredSettings<SurvivalSettings>(SETTINGS_KEY, DEFAULT_SURVIVAL, isSurvivalSettings)
  const [phase, setPhaseState] = useState<Phase>('setup')
  const [choices, setChoices] = useState<Upgrade[]>([])
  const [levelShown, setLevelShown] = useState(1) // the level just reached
  const [result, setResult] = useState<{ seconds: number; kills: number; level: number; won: boolean; newBest: boolean } | null>(null)
  const game = useGame()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const run = useRef<Run>(freshRun())
  const phaseRef = useRef<Phase>('setup')
  const settingsRef = useRef(settings)
  useEffect(() => { settingsRef.current = settings }, [settings])
  // Chords on enemies are written as the sheets write them (Display: minor as − or m)
  const minor = useDisplay().minor
  const minorRef = useRef(minor)
  useEffect(() => { minorRef.current = minor }, [minor])

  /** Move to a phase (the loop reads it from a ref). */
  const setPhase = useCallback((next: Phase) => { phaseRef.current = next; setPhaseState(next) }, [])

  /** The end: the time survived kept, the result shown. */
  const finish = useCallback((won: boolean) => {
    const r = run.current
    setPhase(won ? 'won' : 'over')
    playSound(won ? 'levelUp' : 'hurt')
    const newBest = Math.floor(r.t) > (gameState().best.survival ?? 0)
    recordBest('survival', Math.floor(r.t))
    if (r.t >= 60) recordGame('survivalRun')
    if (r.kills) recordGame('survivalKill', r.kills)
    setResult({ seconds: Math.floor(r.t), kills: r.kills, level: r.level, won, newBest })
  }, [setPhase])

  /** Start a game. */
  const start = useCallback(() => {
    if (!settingsRef.current.kinds.length) return
    run.current = { ...freshRun(), aspect: run.current.aspect }
    run.current.banner = { text: 'SURVIVE!', sub: 'Play what each enemy carries', at: performance.now(), color: 'y' }
    setResult(null)
    setPhase('play')
  }, [setPhase])

  /** Choose an upgrade at a level-up, and play on. */
  const choose = useCallback((upgrade: Upgrade) => {
    const r = run.current
    r.ups[upgrade.id] = (r.ups[upgrade.id] ?? 0) + 1
    if (upgrade.id === 'heart') { r.maxHp += 25; r.hp = r.maxHp }
    playSound('coin')
    r.last = performance.now()
    setPhase('play')
  }, [setPhase])

  // Keys played: enemies destroyed, chords read for the weapons and combos (and heard on the piano)
  const onNoteOn = useCallback((note: number, held: Set<number>, velocity: number) => {
    playerRef.current?.liveNoteOn(note, velocity)
    markActivity()
    if (phaseRef.current === 'levelup') {
      const index = [0, 2, 4].indexOf(note % 12) // C, D or E chooses
      if (index >= 0 && choices[index]) choose(choices[index])
      return
    }
    if (phaseRef.current !== 'play') return
    play(run.current, note, held)
  }, [choices, choose])
  const onNoteOff = useCallback((note: number) => {
    playerRef.current?.liveNoteOff(note)
    run.current.chordShape = '' // a chord let go can be struck again
  }, [])
  const keyboard = useMidiKeyboard(onNoteOn, onNoteOff)

  // Number keys choose an upgrade
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (phaseRef.current !== 'levelup') return
      const index = Number(event.key) - 1
      if (choices[index]) choose(choices[index])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choices, choose])

  // The loop: the game moves while it plays, and is drawn always
  useEffect(() => {
    let frame = 0
    const tick = () => {
      const canvas = canvasRef.current
      const r = run.current
      const now = performance.now()
      const seconds = Math.min(0.05, (now - r.last) / 1000)
      r.last = now
      if (phaseRef.current === 'play') {
        const outcome = step(r, seconds, now, settingsRef.current)
        if (outcome === 'levelup') { setChoices(upgradeChoices()); setLevelShown(r.level); setPhase('levelup'); playSound('levelUp') }
        if (outcome === 'dead') finish(false)
        if (outcome === 'won') finish(true)
      }
      if (canvas) paint(canvas, r, now, phaseRef.current, gameState().settings.effects, minorRef.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [finish, setPhase])

  /** Change the settings (between games). */
  const change = (next: Partial<SurvivalSettings>) => store(next)
  const toggleKind = (kind: EnemyKind) =>
    change({ kinds: settings.kinds.includes(kind) ? settings.kinds.filter((k) => k !== kind) : [...settings.kinds, kind] })
  const best = game.best.survival ?? 0

  return (
    <div className="app survival">
      <header className="topbar">
        <Wordmark>Survival</Wordmark>
        <span className="topbar-spacer" />
        <MidiButton keyboard={keyboard} />
      </header>
      <main className="game-main survival-main">
        <ExerciseStatus error="" readiness={readiness} keyboard={keyboard} />
        {(phase === 'setup' || phase === 'over' || phase === 'won') && <section className="invaders-setup pixel-panel" aria-label="Game settings">
          {result && <p className="invaders-result pixel-font">{result.won ? 'You survived!' : 'Game over'} · {clock(result.seconds)} · {result.kills} enemies · level {result.level}
            {result.newBest ? ' · best time!' : ''}</p>}
          <fieldset className="invaders-choices"><legend>Enemies</legend>
            {(['chord', 'scale', 'interval'] as const).map((kind) => (
              <label key={kind}><input type="checkbox" checked={settings.kinds.includes(kind)} onChange={() => toggleKind(kind)} /> {KIND_NAMES[kind]}</label>
            ))}
          </fieldset>
          <div className="invaders-row">
            <label><input type="checkbox" checked={settings.sevenths} onChange={(e) => change({ sevenths: e.target.checked })} /> 7th chords too</label>
            <label><input type="checkbox" checked={settings.roots === 'all'} onChange={(e) => change({ roots: e.target.checked ? 'all' : 'naturals' })} /> Sharps and flats (all twelve roots)</label>
            <label><input type="checkbox" checked={settings.practice} onChange={(e) => change({ practice: e.target.checked })} /> Practice (enemies do no harm)</label>
            <FocusOption game="survival" checked={!!settings.focus} onChange={(focus) => change({ focus })} />
          </div>
          <div className="invaders-row" role="radiogroup" aria-label="Enemy speed">
            <span>Enemy speed</span>
            {GAME_SPEEDS.map((speed) => <button key={speed.id} role="radio" aria-checked={(settings.speed ?? 'normal') === speed.id} className="chip"
              onClick={() => change({ speed: speed.id })}>{speed.text}</button>)}
          </div>
          <div className="survival-help">
            <p><strong>Destroy an enemy by playing what it carries:</strong> a <em>bat</em> its chord (any inversion), a <em>ghost</em> five notes of its scale in a row, up or down, a <em>slime</em> an interval, its two notes (E↑M3: E, then the G♯ a major 3rd above; ↓ goes down; m minor, M major, P perfect). Chords are written as on the sheets: C−7 (or Cm7, Display), C△ for a major 7th, Cø7, C°.</p>
            <p><strong>Weapons:</strong> the four circles at the bottom fire by themselves when you play a chord of their family:
              {FAMILIES.map((f) => <span key={f} className="survival-weapon"> <strong>{WEAPONS[f].label}</strong>, {WEAPONS[f].chords}: {WEAPONS[f].text};</span>)}
              {' '}a circle is bright when ready; once fired it turns grey and its colour comes back clockwise over {COOLDOWN_S} seconds,
              and a chord of another family than the last one fired takes 2 seconds off every circle.</p>
            <p><strong>Combos:</strong> chords round the cycle of fifths with a dominant (ii–V, ii–V–I, vi–ii–V–I, iii–vi–ii–V–I) set off ever stronger blasts: Spark, Shockwave, Fermata (time stops), Encore (the screen cleared).</p>
          </div>
          <button className="pixel-button invaders-start" disabled={!settings.kinds.length} onClick={start}>
            {phase === 'setup' ? 'Start' : 'Play again'}
          </button>
          {best > 0 && <span className="sight-hint">Best time: {clock(best)}</span>}
        </section>}
        <div className="survival-stage">
          <canvas ref={canvasRef} className="survival-canvas" aria-label="Survival: play what each enemy carries before it reaches you" />
          {phase === 'levelup' && <div className="survival-levelup pixel-panel" role="dialog" aria-label="Level up: choose an upgrade">
            <strong className="pixel-font">Level {levelShown}! Choose an upgrade</strong>
            <div className="survival-choices">
              {choices.map((upgrade, i) => (
                <button key={upgrade.id} className="pixel-button" onClick={() => choose(upgrade)}>
                  <span>{i + 1} · {['C', 'D', 'E'][i]}</span><strong>{upgrade.name}</strong><small>{upgrade.text}</small>
                </button>
              ))}
            </div>
            <span className="sight-hint">Click, press 1 to 3, or play C, D or E.</span>
          </div>}
        </div>
      </main>
    </div>
  )
}

/** Seconds as m:ss. */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** A burst of pixels at a place. */
function burst(r: Run, x: number, y: number, color: string, count: number, now: number, speed = 0.4): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const v = speed * (0.4 + Math.random())
    r.sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: 400 + Math.random() * 400, born: now, color, size: 1 + Math.floor(Math.random() * 2) })
  }
}

/** Text that floats up and fades. */
function float(r: Run, x: number, y: number, text: string, color: string, now: number, size = 1): void {
  r.floaters.push({ x, y, text, color, born: now, size })
}

/** A lightning bolt from the player to a place, jagged. */
function bolt(r: Run, x: number, y: number, now: number, color = 'C'): void {
  const cx = r.aspect / 2
  const points: [number, number][] = [[cx, 0.5]]
  for (let i = 1; i < 6; i++) {
    const t = i / 6
    points.push([cx + (x - cx) * t + (Math.random() - 0.5) * 0.04, 0.5 + (y - 0.5) * t + (Math.random() - 0.5) * 0.04])
  }
  points.push([x, y])
  r.bolts.push({ points, born: now, color })
}

/** Destroy an enemy (a boss loses one of its lives): gems, sparks, the score; with Chord splash, its neighbours too. */
function hit(r: Run, enemy: Enemy, now: number, color = 'y', splash = true): void {
  if (enemy.hp <= 0) return
  enemy.hp--
  enemy.flash = now
  bolt(r, enemy.x, enemy.y, now, color)
  if (enemy.hp > 0) { burst(r, enemy.x, enemy.y, color, 8, now); playSound('shoot'); return }
  r.kills++
  r.score += enemy.boss ? 500 : 100
  burst(r, enemy.x, enemy.y, color, enemy.boss ? 40 : 16, now, enemy.boss ? 0.7 : 0.4)
  r.gems.push({ x: enemy.x, y: enemy.y, value: enemy.boss ? 10 : 1 })
  r.shake = Math.max(r.shake, enemy.boss ? 10 : 3)
  playSound('explode')
  if (splash && r.ups.splash) {
    for (const other of r.enemies) {
      if (other !== enemy && other.hp > 0 && !other.boss && Math.hypot(other.x - enemy.x, other.y - enemy.y) < 0.09 * r.ups.splash) hit(r, other, now, color, false)
    }
  }
}

/** The living enemies, nearest the player first. */
function nearest(r: Run): Enemy[] {
  const cx = r.aspect / 2
  return r.enemies.filter((e) => e.hp > 0).sort((a, b) => Math.hypot(a.x - cx, a.y - 0.5) - Math.hypot(b.x - cx, b.y - 0.5))
}

/** A key played during the game: enemies it destroys, and a chord's weapon and combo. */
function play(r: Run, note: number, held: Set<number>): void {
  const now = performance.now()
  r.presses = [...r.presses.slice(-8), { pitch: note, at: now }]
  // Enemies destroyed by what is played now
  let destroyed = false
  for (const enemy of nearest(r)) {
    if (!destroys(enemy.target, held, r.presses)) continue
    hit(r, enemy, now)
    countAnswer('sightreading', true)
    if (!enemy.touched) recordRight('survival', enemy.target.item) // in time: one miss taken off
    destroyed = true
    if (enemy.target.kind !== 'chord') r.presses = [] // a run or an interval counts once
  }
  // A chord newly made: its weapon, and the combo it extends
  const chord = heldChord(held)
  const shape = chord ? chord.symbol : ''
  if (chord && shape !== r.chordShape) {
    r.chordShape = shape
    // A triad that grows into its 7th chord (a fourth key added: G to G7) is the same chord, not a new one
    const previous = r.played.at(-1)
    const grown = !!previous && previous.root === chord.chord.root && now - previous.at < 1500
    const played = { root: chord.chord.root, family: chord.family, at: now }
    r.played = grown ? [...r.played.slice(0, -1), played] : [...r.played.slice(-8), played]
    if (grown && previous.family === chord.family) return
    if (r.cooldowns[chord.family] <= 0) fire(r, chord.family, now)
    const length = comboLength(r.played)
    const effect = comboEffect(length)
    if (effect) combo(r, effect, comboName(r.played, length), now)
  } else if (!destroyed && held.size === 1 && !r.enemies.some((e) => e.target.kind !== 'chord')) playSound('wrong')
}

/** Fire a family's weapon. */
function fire(r: Run, family: Family, now: number): void {
  const length = COOLDOWN_S * Math.pow(0.8, r.ups.hands ?? 0)
  r.cooldowns = fireWeapon(r.cooldowns, family, r.lastFamily, length)
  r.lastFamily = family
  const cx = r.aspect / 2
  const color = FAMILY_COLORS[family]
  float(r, cx, 0.4, `${WEAPONS[family].label}!`, color, now, 1.2)
  if (family === 'major') {
    r.hp = Math.min(r.maxHp, r.hp + 10)
    r.rings.push({ x: cx, y: 0.5, to: 0.3, born: now, ms: 500, color })
    for (const e of r.enemies) {
      const d = Math.hypot(e.x - cx, e.y - 0.5)
      if (d < 0.3 && d > 0) { e.x += ((e.x - cx) / d) * 0.12; e.y += ((e.y - 0.5) / d) * 0.12 }
    }
    playSound('heal')
  } else if (family === 'minor') {
    r.slowUntil = now + 4000
    r.rings.push({ x: cx, y: 0.5, to: 1.2, born: now, ms: 700, color })
    playSound('freeze')
  } else if (family === 'dominant') {
    for (const e of nearest(r).slice(0, 4)) if (!e.boss) hit(r, e, now, color)
    playSound('zap')
  } else {
    r.shieldUntil = now + 3000
    const targets = nearest(r).filter((e) => !e.boss)
    for (let i = 0; i < 2 && targets.length; i++) hit(r, targets.splice(Math.floor(Math.random() * targets.length), 1)[0], now, color)
    playSound('zap')
  }
}

/** Set off a combo. */
function combo(r: Run, effect: NonNullable<ReturnType<typeof comboEffect>>, name: string, now: number): void {
  const reach = 1 + 0.3 * (r.ups.combo ?? 0)
  const cx = r.aspect / 2
  r.banner = { text: `${name}!`, sub: effect.name.toUpperCase(), at: now, color: 'y' }
  recordGame('combo')
  playSound('combo')
  r.shake = Math.max(r.shake, 6 + effect.radius * 8)
  r.score += 200 * name.split('–').length
  if (effect.strikes) for (const e of nearest(r).slice(0, effect.strikes)) hit(r, e, now, 'y')
  if (effect.radius) {
    r.rings.push({ x: cx, y: 0.5, to: effect.radius * reach, born: now, ms: 600, color: 'w' })
    for (const e of nearest(r)) {
      if (effect.clear || Math.hypot(e.x - cx, e.y - 0.5) < effect.radius * reach) {
        while (e.hp > 0 && (!e.boss || effect.clear)) hit(r, e, now, 'w', false)
        if (e.boss && e.hp > 0) hit(r, e, now, 'w', false)
      }
    }
  }
  if (effect.heal) { r.hp = Math.min(r.maxHp, r.hp + effect.heal); playSound('heal') }
  if (effect.freeze) { r.freezeUntil = now + effect.freeze * 1000 * reach; playSound('freeze') }
  if (effect.doubleXp) r.doubleXpUntil = now + effect.doubleXp * 1000
}

/** Move the game on by `seconds`; returns what happened that stops it, if anything. */
function step(r: Run, seconds: number, now: number, settings: SurvivalSettings): 'levelup' | 'dead' | 'won' | null {
  r.t += seconds
  for (const f of FAMILIES) r.cooldowns[f] = Math.max(0, r.cooldowns[f] - seconds)
  if (r.ups.regen) r.hp = Math.min(r.maxHp, r.hp + r.ups.regen * seconds)
  const cx = r.aspect / 2
  // New enemies at the edges, and a boss every two minutes
  r.nextSpawn -= seconds
  if (r.nextSpawn <= 0 && settings.kinds.length) {
    r.nextSpawn = spawnGap(r.t) / speedFactor(settings.speed)
    spawn(r, nextTarget(settings, r.mistakes), false)
  }
  if (r.t >= r.nextBoss) {
    r.nextBoss += BOSS_EVERY
    spawn(r, makeTarget('chord', settings), true)
    r.banner = { text: 'BOSS!', sub: 'Play its chord three times', at: now, color: 'r' }
    playSound('boss')
  }
  // Enemies come (slower when frozen or slowed); touching you hurts
  const frozen = now < r.freezeUntil
  const speed = enemySpeed(r.t) * speedFactor(settings.speed) * Math.pow(0.9, r.ups.tempo ?? 0) * (now < r.slowUntil ? 0.45 : 1)
  for (const e of r.enemies) {
    if (e.hp <= 0) continue
    const dx = cx - e.x
    const dy = 0.5 - e.y
    const d = Math.hypot(dx, dy)
    if (d > TOUCH) {
      if (!frozen) { e.x += (dx / d) * speed * (e.boss ? 0.6 : 1) * seconds; e.y += (dy / d) * speed * (e.boss ? 0.6 : 1) * seconds }
    } else {
      // An enemy that reaches you is a mistake to work on (once per enemy, in practice too)
      if (!e.touched) { e.touched = true; recordMiss('survival', e.target.item) }
      if (settings.practice || now <= r.shieldUntil) continue
      r.hp -= TOUCH_DAMAGE * seconds * (e.boss ? 2 : 1)
      r.shake = Math.max(r.shake, 4)
      if (Math.random() < seconds * 3) playSound('hurt')
    }
  }
  r.enemies = r.enemies.filter((e) => e.hp > 0 || now - e.flash < 150)
  // Gems fly to you
  const reach = PICK_UP * (1 + (r.ups.magnet ?? 0))
  for (const gem of r.gems) {
    const dx = cx - gem.x
    const dy = 0.5 - gem.y
    const d = Math.hypot(dx, dy)
    if (d < reach) { gem.x += (dx / Math.max(d, 0.001)) * 1.2 * seconds; gem.y += (dy / Math.max(d, 0.001)) * 1.2 * seconds }
    if (d < 0.03) {
      gem.value *= now < r.doubleXpUntil ? 2 : 1
      r.xp += gem.value
      gem.value = 0
      playSound('gem')
    }
  }
  r.gems = r.gems.filter((g) => g.value > 0)
  // Gems not picked up drift slowly to you, so none is lost
  for (const gem of r.gems) { gem.x += (cx - gem.x) * 0.25 * seconds; gem.y += (0.5 - gem.y) * 0.25 * seconds }
  r.shake *= Math.pow(0.02, seconds)
  if (r.hp <= 0) return 'dead'
  if (r.t >= WIN_SECONDS) return 'won'
  if (r.xp >= xpFor(r.level)) {
    r.xp -= xpFor(r.level)
    r.level++
    return 'levelup'
  }
  return null
}

/** An enemy at a random place just outside the field. */
function spawn(r: Run, target: Target, boss: boolean): void {
  const angle = Math.random() * Math.PI * 2
  const rx = r.aspect / 2 + 0.08
  r.enemies.push({ id: r.nextId++, target, x: r.aspect / 2 + Math.cos(angle) * rx, y: 0.5 + Math.sin(angle) * 0.58, hp: boss ? BOSS_HP : 1, boss, flash: 0, phase: Math.random(), touched: false })
}

/** A palette colour. */
const color = (key: string) => PALETTE[key] ?? key

// The pictures of each kind, frame by frame
const ENEMY_ART: Record<EnemyKind, [Sprite, Sprite]> = {
  chord: [SURVIVAL_ART.bat1, SURVIVAL_ART.bat2],
  scale: [SURVIVAL_ART.ghost1, SURVIVAL_ART.ghost2],
  interval: [SURVIVAL_ART.slime1, SURVIVAL_ART.slime2],
}
const BOSS_ART: [Sprite, Sprite] = [recolor(SURVIVAL_ART.bat1, { r: 'o' }), recolor(SURVIVAL_ART.bat2, { r: 'o' })]
const flashed = new Map<Sprite, Sprite>()
/** An enemy's picture all white, the moment it is hit (made once per picture). */
function flashArt(art: Sprite): Sprite {
  let white = flashed.get(art)
  if (!white) { white = recolor(art, { p: 'w', r: 'w', l: 'w', e: 'w', y: 'w', c: 'w' }); flashed.set(art, white) }
  return white
}

let dressed: { look: string; art: Sprite } | null = null
/** You, as dressed in your studio (made again only when the look changes). */
function youArt(): Sprite {
  const game = gameState()
  const look = game.room['look:char-you'] ?? ''
  if (!dressed || dressed.look !== look) dressed = { look, art: personArt(game, 'char-you') }
  return dressed.art
}

/**
 * Text with a dark outline, readable on anything; `plain` writes it in the app's own font, which
 * has the chord signs (△ − ø ° ♭ ♯), for what enemies carry.
 */
function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, plain = false): void {
  g.font = plain ? `700 ${Math.round(size * 1.5)}px 'IBM Plex Sans Variable', system-ui, sans-serif` : `${size}px 'Press Start 2P', monospace`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = color('k')
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) g.fillText(text, x + ox * 2, y + oy * 2)
  g.fillStyle = color(fill)
  g.fillText(text, x, y)
}

/** Draw one frame. */
function paint(canvas: HTMLCanvasElement, r: Run, now: number, phase: Phase, effects: boolean, minor: '-' | 'm'): void {
  const ratio = window.devicePixelRatio || 1
  const width = Math.round(canvas.clientWidth * ratio)
  const height = Math.round(canvas.clientHeight * ratio)
  if (!width || !height) return
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
  const g = canvas.getContext('2d')
  if (!g) return
  r.aspect = width / height
  const unit = height // a field height in pixels
  const scale = Math.max(2, Math.floor(height / 150))
  const shake = effects ? r.shake : 0
  g.save()
  g.translate((Math.random() - 0.5) * shake * ratio, (Math.random() - 0.5) * shake * ratio)

  // The ground: a dark checkerboard (quiet, so the enemies stand out), tinted blue while frozen
  g.fillStyle = '#131522'
  g.fillRect(-20, -20, width + 40, height + 40)
  const tile = 16 * scale
  g.fillStyle = '#1a1d2e'
  for (let y = 0; y < height; y += tile) for (let x = (Math.floor(y / tile) % 2) * tile; x < width; x += tile * 2) g.fillRect(x, y, tile, tile)
  if (now < r.freezeUntil || now < r.slowUntil) { g.fillStyle = 'rgba(115, 239, 247, 0.12)'; g.fillRect(0, 0, width, height) }

  // Rings
  r.rings = r.rings.filter((ring) => now - ring.born < ring.ms)
  for (const ring of r.rings) {
    const t = (now - ring.born) / ring.ms
    g.strokeStyle = color(ring.color)
    g.globalAlpha = 1 - t
    g.lineWidth = scale * 3
    g.beginPath()
    g.arc(ring.x * unit, ring.y * unit, ring.to * unit * t, 0, Math.PI * 2)
    g.stroke()
    g.globalAlpha = 1
  }

  // Gems
  for (const gem of r.gems) {
    const art = gem.value >= 5 ? SURVIVAL_ART.bigGem : SURVIVAL_ART.gem
    drawSprite(g, art, gem.x * unit - (art.w * scale) / 2, gem.y * unit - (art.h * scale) / 2 + Math.sin(now / 200 + gem.x * 10) * scale, scale)
  }

  // You, with a shield's glow
  const cx = (r.aspect / 2) * unit
  const cy = 0.5 * unit
  if (now < r.shieldUntil) {
    g.fillStyle = 'rgba(93, 39, 93, 0.45)'
    g.beginPath(); g.arc(cx, cy, 16 * scale, 0, Math.PI * 2); g.fill()
  }
  const you = youArt()
  drawSprite(g, you, cx - (you.w * scale) / 2, cy - (you.h * scale) / 2, scale)

  // Enemies, with what destroys them written on them
  const frame = Math.floor(now / 220) % 2
  for (const e of r.enemies) {
    const frames = e.boss ? BOSS_ART : ENEMY_ART[e.target.kind]
    let art = frames[(frame + Math.round(e.phase)) % 2]
    if (now - e.flash < 120) art = flashArt(art)
    const s = e.boss ? scale * 2 : scale
    const x = e.x * unit - (art.w * s) / 2
    const y = e.y * unit - (art.h * s) / 2 + (e.target.kind === 'interval' ? 0 : Math.sin(now / 180 + e.phase * 6) * scale)
    drawSprite(g, art, x, y, s)
    if (e.hp > 0) {
      const size = Math.round(scale * (e.boss ? 6 : 4.5))
      const lines = labelLines(e.target, minor)
      lines.forEach((line, i) => label(g, line, e.x * unit, y - scale * 5 - (lines.length - 1 - i) * size * 1.6, size, e.boss ? 'y' : 'w', true))
    }
    if (e.boss && e.hp > 0) for (let i = 0; i < e.hp; i++) drawSprite(g, SURVIVAL_ART.bigGem, x + i * 10 * scale, y - 10 * scale, scale)
  }

  // Bolts, sparks, floating text
  r.bolts = r.bolts.filter((b) => now - b.born < 160)
  for (const b of r.bolts) {
    g.strokeStyle = color(b.color)
    g.lineWidth = scale * 2
    g.beginPath()
    b.points.forEach(([x, y], i) => (i ? g.lineTo(x * unit, y * unit) : g.moveTo(x * unit, y * unit)))
    g.stroke()
  }
  r.sparks = r.sparks.filter((p) => now - p.born < p.life)
  if (effects) {
    for (const p of r.sparks) {
      const t = (now - p.born) / 1000
      g.globalAlpha = 1 - (now - p.born) / p.life
      g.fillStyle = color(p.color)
      g.fillRect((p.x + p.vx * t) * unit, (p.y + p.vy * t + 0.3 * t * t) * unit, p.size * scale, p.size * scale)
    }
    g.globalAlpha = 1
  }
  r.floaters = r.floaters.filter((f) => now - f.born < 900)
  for (const f of r.floaters) {
    const t = (now - f.born) / 900
    g.globalAlpha = 1 - t
    label(g, f.text, f.x * unit, (f.y - t * 0.08) * unit, Math.round(scale * 4 * f.size), f.color)
    g.globalAlpha = 1
  }
  g.restore()

  // The heads-up: health, XP and level, time, weapons, score; a banner
  const pad = scale * 4
  const barW = Math.min(width * 0.4, 120 * scale)
  g.fillStyle = color('k'); g.fillRect(pad, pad, barW, scale * 5)
  g.fillStyle = color(r.hp / r.maxHp > 0.3 ? 'e' : 'r'); g.fillRect(pad, pad, barW * Math.max(0, r.hp / r.maxHp), scale * 5)
  g.fillStyle = color('k'); g.fillRect(pad, pad + scale * 7, barW, scale * 3)
  g.fillStyle = color('C'); g.fillRect(pad, pad + scale * 7, barW * Math.min(1, r.xp / xpFor(r.level)), scale * 3)
  g.font = `${Math.round(scale * 4)}px 'Press Start 2P', monospace`
  g.textBaseline = 'top'
  g.textAlign = 'left'
  g.fillStyle = color('w')
  g.fillText(`LV ${r.level}`, pad, pad + scale * 12)
  g.textAlign = 'center'
  g.fillText(clock(r.t), width / 2, pad)
  g.textAlign = 'right'
  g.fillText(`${r.kills} ☠  ${r.score}`, width - pad, pad)
  // The weapons: a circle each, bright when ready; a cooldown greys it and the colour comes back
  // clockwise as it runs out
  const radius = 9 * scale
  FAMILIES.forEach((family, i) => {
    const x = pad + radius + i * (radius * 2 + scale * 4)
    const y = height - pad - radius
    const left = r.cooldowns[family] / (COOLDOWN_S * Math.pow(0.8, r.ups.hands ?? 0))
    g.fillStyle = color('k')
    g.beginPath(); g.arc(x, y, radius + scale, 0, Math.PI * 2); g.fill()
    g.fillStyle = color('g')
    g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fill()
    if (left < 1) {
      g.fillStyle = color(FAMILY_COLORS[family])
      g.beginPath()
      g.moveTo(x, y)
      g.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - Math.max(0, left)))
      g.closePath()
      g.fill()
    }
    if (left <= 0 && effects) {
      g.strokeStyle = color('w')
      g.lineWidth = scale
      g.globalAlpha = 0.5 + 0.5 * Math.sin(now / 200)
      g.beginPath(); g.arc(x, y, radius + scale * 0.5, 0, Math.PI * 2); g.stroke()
      g.globalAlpha = 1
    }
    label(g, WEAPONS[family].label, x, y, Math.round(scale * 3.6), left <= 0 ? 'w' : 'G')
  })
  g.textBaseline = 'alphabetic'
  if (r.banner && now - r.banner.at < 1800) {
    const t = (now - r.banner.at) / 1800
    g.globalAlpha = t < 0.8 ? 1 : (1 - t) * 5
    label(g, r.banner.text, width / 2, height * 0.24, Math.round(scale * 9), r.banner.color)
    label(g, r.banner.sub, width / 2, height * 0.24 + scale * 12, Math.round(scale * 4.5), 'w')
    g.globalAlpha = 1
  }
  if (phase === 'setup') label(g, 'PLAY TO SURVIVE', width / 2, height * 0.32, Math.round(scale * 7), 'y')
  if (phase === 'over') label(g, 'GAME OVER', width / 2, height * 0.32, Math.round(scale * 9), 'r')
  if (phase === 'won') label(g, 'YOU SURVIVED!', width / 2, height * 0.32, Math.round(scale * 8), 'l')
}
