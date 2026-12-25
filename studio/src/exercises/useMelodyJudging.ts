// Judging what is played on a MIDI keyboard while reading, shared by Lead Sheet, Exercises and
// Lick Sightreading: the melody note by note, the chords in any voicing and rhythm (ChordJudge,
// broken), or both at once; their feedback on the sheet, and the reading settings. Their controls
// and the score line are in ReadingControls.tsx.

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Player } from '../audio/player'
import { useMidiKeyboard } from '../audio/useMidiKeyboard'
import { BASE_BPM, type Arrangement } from '../engine/arrange'
import type { MelodyOccurrence } from '../engine/melody'
import { chorusKeyOffset, type Slot } from '../engine/timeline'
import type { KeyPlan } from '../engine/keyOrder'
import type { Chart } from '../music/chart'
import { signatureKey } from '../music/staff'
import { allowedPitchClasses, ChordJudge, LEFT_HAND_STAGES, mistakeKey, type LeftHandStage } from './sightReading'
import {
  CHECK_MODES, checksChords, checksMelody, EMPTY_SCORE, handsTogether, MelodyJudge, noteKey, TIMING_WINDOWS, type CheckMode, type MelodyScore, type NoteResult, type Strictness,
} from './melodyReading'
import { countAnswer } from '../library/practiceLog'
import { recordRecall } from '../game/recall'
import { observeChord, observeHold, observeNote, observeTiming, type StaffContext } from '../game/skills'
import { HandSplit } from './handSplit'
import { keepWaiting, waitModeOn } from './waitMode'
import { useBarMistakes } from './barMistakes'
import type { Answers } from './useAdaptiveTempo'

/** How notes are judged, kept on this device. */
export interface ReadingSettings {
  strictness: Strictness
  anyOctave: boolean // a note counts in any octave (small keyboards, melodies written high or low)
  check?: CheckMode // what is checked (settings kept before it existed: the melody)
  leftHand?: LeftHandStage // what the chords want from the left hand (before it existed: the whole chord)
}
export const DEFAULT_READING: ReadingSettings = { strictness: 'normal', anyOctave: true, check: 'melody' }

/** What some reading settings check (a mode no longer offered: the melody). */
export const checkMode = (settings: ReadingSettings): CheckMode =>
  CHECK_MODES.find((mode) => mode.id === settings.check)?.id ?? 'melody'
/** What some reading settings want from the left hand. */
export const leftHandStage = (settings: ReadingSettings): LeftHandStage => settings.leftHand ?? 'chord'

/** The band an arrangement plays, as the judges need it: its chords and its piano's rhythm. */
export type JudgedBand = Pick<Arrangement, 'timeline' | 'pianoOnsets'>

/** Whether stored reading settings are usable. */
export function isReadingSettings(value: unknown): value is ReadingSettings {
  const v = value as Partial<ReadingSettings> | null
  return !!v && typeof v === 'object' && !!v.strictness && v.strictness in TIMING_WINDOWS &&
    typeof v.anyOctave === 'boolean' && (v.check === undefined || typeof v.check === 'string') &&
    (v.leftHand === undefined || LEFT_HAND_STAGES.some((stage) => stage.id === v.leftHand))
}

/** The chords played right and missed. */
export interface ChordScore { correct: number; missed: number }
const NO_CHORDS: ChordScore = { correct: 0, missed: 0 }

/** The judges of what some settings check, for these notes and this band. */
function makeJudges(notes: MelodyOccurrence[], band: JudgedBand, settings: ReadingSettings) {
  const mode = checkMode(settings)
  const window = TIMING_WINDOWS[settings.strictness]
  return {
    mode,
    melody: checksMelody(mode) ? new MelodyJudge(mode === 'together' ? handsTogether(notes) : notes, window, settings.anyOctave) : null,
    chords: checksChords(mode)
      ? new ChordJudge(band.timeline, { broken: true, stage: leftHandStage(settings), onsets: band.pianoOnsets, window })
      : null,
  }
}

/** A key judged while playing, for the falling notes' grades: when, which key, and whether it was right. */
export type JudgedKey = (beat: number, pitch: number, right: boolean) => void

/** The key of a chord on the sheet: its written bar and its place in the bar (as Chart.tsx keys them). */
const chordKey = (slot: Slot) => `${slot.measure}:${slot.chordIndex}`

/** Where a melody note is written (its key signature), for game/skills.ts to tell how it was misread. */
export type StaffOf = (note: MelodyOccurrence) => StaffContext | null

/** Where a note of a chart is written: the key of its chorus (Practice > Keys moves each chorus), as a key signature. */
export function staffAt(chart: Chart | null, plan: KeyPlan, transpose: number, note: MelodyOccurrence): StaffContext | null {
  if (!chart) return null
  const keyPc = (((chart.key + chorusKeyOffset(plan, note.chorus, transpose)) % 12) + 12) % 12
  return { majorPc: signatureKey(keyPc, !!chart.minor), minorPc: chart.minor ? keyPc : null }
}

/**
 * The judge of what is played on the MIDI keyboard: keys are judged against the melody notes and
 * the chords due, what has passed is settled, and every key sounds on the live piano when the Mixer's Keyboard strip is on. Checking
 * both, a key that is not the melody note due but belongs to the chord goes to the chords only.
 * `staffOf` says where each note is written (the screen knows the key of each chorus).
 */
export function useMelodyJudging(playerRef: RefObject<Player | null>, staffOf?: StaffOf) {
  const staffOfRef = useRef(staffOf)
  useEffect(() => { staffOfRef.current = staffOf }) // the latest one, read when a note is judged
  const anyOctaveRef = useRef(true) // the reading settings of this play-through
  // The long notes played right whose keys are still down: when each was struck, and its written length
  const heldRef = useRef(new Map<number, { beat: number; beats: number }>())
  const judgeRef = useRef<MelodyJudge | null>(null)
  // A new play-through is begun but its song is still loading: the clock still reads the song it
  // replaces, so its beats must not settle (and mark missed) the new notes
  const holdRef = useRef(false)
  const chordJudgeRef = useRef<ChordJudge | null>(null)
  const chordScoreRef = useRef<ChordScore>(NO_CHORDS)
  const scoringRef = useRef(false)
  const [feedback, setFeedback] = useState<Record<string, NoteResult>>({})
  const [chordFeedback, setChordFeedback] = useState<Record<string, 'correct' | 'missed'>>({})
  const [score, setScore] = useState<MelodyScore>(EMPTY_SCORE)
  const [chordScore, setChordScore] = useState<ChordScore>(NO_CHORDS)
  const [total, setTotal] = useState(0)
  const [chordTotal, setChordTotal] = useState(0)
  const [checking, setChecking] = useState<CheckMode>('melody')
  // The chords and notes missed per written bar this play-through (the mistake strip)
  const { mistakes: barMistakes, add: addBarMistake, clear: clearBarMistakes } = useBarMistakes()
  const [waiting, setWaiting] = useState(false)
  const keyListenerRef = useRef<JudgedKey | null>(null) // told of each key judged (the falling notes)
  const handsRef = useRef(new HandSplit()) // which hand plays each key (handSplit.ts), set for each play-through

  /** Add chords to the chord score, and show them on the sheet. */
  const markChords = useCallback((slots: Slot[], result: 'correct' | 'missed') => {
    if (!slots.length) return
    chordScoreRef.current = { ...chordScoreRef.current, [result]: chordScoreRef.current[result] + slots.length }
    setChordScore(chordScoreRef.current)
    setChordFeedback((current) => {
      const next = { ...current }
      for (const slot of slots) next[chordKey(slot)] = result
      return next
    })
  }, [])

  /** The band's tempo now, for game/skills.ts. */
  const bpmNow = useCallback(() => (playerRef.current?.rate ?? 1) * BASE_BPM, [playerRef])
  /** What game/skills.ts needs to know of a chord judged: its length, the chord before, the tempo. */
  const chordContext = useCallback((slot: Slot) => (
    { beats: slot.beats, before: chordJudgeRef.current?.chordBefore(slot), bpm: bpmNow() }), [bpmNow])
  /** What game/skills.ts needs to know of a melody note judged: its place in the bar, its length, the note before, the tempo. */
  const noteContext = useCallback((note: MelodyOccurrence) => ({
    at: note.at, beats: note.end - note.start, before: judgeRef.current?.pitchBefore(note), bpm: bpmNow(),
    staff: staffOfRef.current?.(note) ?? undefined, anyOctave: anyOctaveRef.current,
  }), [bpmNow])

  /** Wait mode: stop the band while a note or chord due by a beat is still to be played, else let it go on. */
  const wait = useCallback((beat: number) => {
    const due = !!judgeRef.current?.waitingFor(beat) || !!chordJudgeRef.current?.waitingFor(beat)
    setWaiting(keepWaiting(playerRef.current, due, scoringRef.current))
  }, [playerRef])

  /** Show the notes and chords whose time has ended as wrong or missed (in wait mode, the band first waits for those due). */
  const settleThrough = useCallback((targetBeat: number) => {
    if (holdRef.current) return
    wait(targetBeat)
    const missedChords = chordJudgeRef.current?.expire(targetBeat) ?? []
    if (scoringRef.current) {
      markChords(missedChords, 'missed')
      for (const slot of missedChords) {
        recordRecall('chords', mistakeKey(slot.chord), false)
        observeChord(slot.chord, false, chordJudgeRef.current?.triedFor(slot) ?? new Set(), chordContext(slot))
        countAnswer('sightreading', false)
        addBarMistake(slot.measure)
      }
    }
    const judge = judgeRef.current
    if (!judge) return
    const settled = judge.expire(targetBeat)
    if (!settled.length || !scoringRef.current) return
    // Wrong or missed (a wrong key is settled here too, once): the right ones count when played
    for (const { note, played } of settled) {
      recordRecall('notes', String(note.pitch), false)
      observeNote(note.pitch, false, played, noteContext(note))
      countAnswer('sightreading', false)
      addBarMistake(note.measure)
    }
    setFeedback((current) => {
      const next = { ...current }
      for (const { note, result } of settled) next[noteKey(note.measure, note.at)] = result
      return next
    })
    setScore({ ...judge.score })
  }, [markChords, wait, addBarMistake, chordContext, noteContext])

  /** Judge a key pressed at a beat against the chord and the melody note due (the listener is told). */
  const judgeKey = useCallback((beat: number, note: number, held: Set<number>) => {
    const chords = chordJudgeRef.current
    const chord = chords?.chordAt(beat)
    const chordTone = !!chord && allowedPitchClasses(chord).has(note % 12)
    if (chords) {
      const slot = chords.accept(beat, held, note)
      if (slot) {
        markChords([slot], 'correct')
        recordRecall('chords', mistakeKey(slot.chord), true)
        observeChord(slot.chord, true, chords.triedFor(slot), chordContext(slot))
        countAnswer('sightreading', true)
      }
    }
    const judge = judgeRef.current
    if (!judge) {
      keyListenerRef.current?.(beat, note, chordTone)
      return
    }
    // Checking both: a key of the left hand (handSplit.ts: the bass, the chord under the melody)
    // is not a wrong melody note; nor is a chord note the right hand adds under the melody it holds
    const hands = handsRef.current
    const hand = hands.press(note, { chord, melodyDue: judge.duePitches(beat) })
    const harmony = hand === 'right' && chordTone && [...held].some((key) => key > note && hands.handOf(key) === 'right')
    if ((hand === 'left' || harmony) && !judge.isDue(beat, note)) {
      keyListenerRef.current?.(beat, note, chordTone)
      return
    }
    const press = judge.press(beat, note)
    keyListenerRef.current?.(beat, note, press.result === 'correct')
    if (press.result === 'correct') {
      countAnswer('sightreading', true)
      if (press.note) {
        recordRecall('notes', String(press.note.pitch), true)
        observeNote(press.note.pitch, true, undefined, noteContext(press.note))
        // In wait mode the band waits for the note: its timing and its length say nothing
        if (!waitModeOn()) {
          if (press.offset !== undefined) observeTiming(press.offset * 60000 / bpmNow())
          heldRef.current.set(note, { beat, beats: press.note.end - press.note.start })
        }
      }
    }
    if (press.note && press.result !== 'extra') {
      const key = noteKey(press.note.measure, press.note.at)
      setFeedback((current) => ({ ...current, [key]: press.result as NoteResult }))
    }
    setScore({ ...judge.score })
  }, [markChords, chordContext, noteContext, bpmNow])

  /** Judge a key against the melody note and the chord due now, and sound it on the live piano if the Keyboard strip is on. */
  const onNoteOn = useCallback((note: number, held: Set<number>, velocity: number) => {
    const player = playerRef.current
    player?.keyNoteOn(note, velocity)
    if (!player?.isPlaying || !scoringRef.current || holdRef.current) return
    const beat = player.heardPosition * BASE_BPM / 60
    judgeKey(beat, note, held)
    if (player.isWaiting) wait(beat) // the band goes on once all that is due is played
  }, [playerRef, judgeKey, wait])

  /** Release the live piano note when a key lifts (and the key's hand); a long note let go tells how long it was held. */
  const onNoteOff = useCallback((note: number) => {
    const player = playerRef.current
    player?.liveNoteOff(note)
    handsRef.current.release(note)
    const held = heldRef.current.get(note)
    heldRef.current.delete(note)
    if (held && player?.isPlaying && scoringRef.current) observeHold(held.beats, player.heardPosition * BASE_BPM / 60 - held.beat)
  }, [playerRef])
  const keyboard = useMidiKeyboard(onNoteOn, onNoteOff)
  useEffect(() => { scoringRef.current = keyboard.devices.length > 0 }, [keyboard.devices.length])

  /**
   * Judge a new play-through of these notes and chords. With `keepScore` the score goes on (an
   * endless exercise moving to its next chunk); the totals then count every chunk.
   */
  const begin = useCallback((notes: MelodyOccurrence[], band: JudgedBand, settings: ReadingSettings, keepScore = false) => {
    const previous = judgeRef.current
    const { mode, melody, chords } = makeJudges(notes, band, settings)
    setChecking(mode)
    anyOctaveRef.current = settings.anyOctave
    heldRef.current.clear()
    if (keepScore && previous && melody) Object.assign(melody.score, previous.score)
    if (!keepScore) {
      chordScoreRef.current = NO_CHORDS
    }
    judgeRef.current = melody
    chordJudgeRef.current = chords
    // The split point starts under the written melody (an endless exercise's next chunk keeps the hands where they are)
    if (!keepScore) handsRef.current = HandSplit.forMelody(notes.map((note) => note.pitch))
    holdRef.current = true // until go(): the song of this play-through is not playing yet
    setFeedback({})
    setChordFeedback({})
    clearBarMistakes() // the bars of a new play-through (or of an endless exercise's next chunk)
    setScore(melody ? { ...melody.score } : EMPTY_SCORE)
    setChordScore(chordScoreRef.current)
    setTotal((current) => (keepScore ? current : 0) + (melody?.total ?? 0))
    setChordTotal((current) => (keepScore ? current : 0) + (chords?.total ?? 0))
  }, [clearBarMistakes])

  /**
   * Go on judging from a beat with the notes of a new arrangement of the same song (new keys, or
   * other settings): what is already judged keeps its score and colours, what is still to come is
   * judged as the new arrangement plays it.
   */
  const resume = useCallback((notes: MelodyOccurrence[], band: JudgedBand, settings: ReadingSettings, fromBeat: number) => {
    const previous = judgeRef.current
    const { timeline } = band
    const { mode, melody, chords } = makeJudges(notes.filter((note) => note.start > fromBeat), band, settings)
    setChecking(mode)
    anyOctaveRef.current = settings.anyOctave
    if (previous && melody) Object.assign(melody.score, previous.score)
    chords?.expire(fromBeat) // the chords before are judged already
    judgeRef.current = melody
    chordJudgeRef.current = chords
    setScore(melody ? { ...melody.score } : EMPTY_SCORE)
    setTotal(melody ? (previous?.judged ?? 0) + melody.total : 0)
    const doneChords = chordScoreRef.current.correct + chordScoreRef.current.missed
    setChordTotal(chords ? doneChords + chords.total - timeline.slots.filter((s) => s.chordIndex >= 0 && s.start + s.beats <= fromBeat).length : 0)
  }, [])

  /** The song of the play-through begun is playing: its beats settle its notes from now on. */
  const go = useCallback(() => { holdRef.current = false }, [])

  /** Forget the judges and the scores (another song is on the stand). */
  const clear = useCallback(() => {
    judgeRef.current = null
    chordJudgeRef.current = null
    holdRef.current = false
    chordScoreRef.current = NO_CHORDS
    setFeedback({})
    setChordFeedback({})
    clearBarMistakes()
    setScore(EMPTY_SCORE)
    setChordScore(NO_CHORDS)
    setTotal(0)
    setChordTotal(0)
  }, [clearBarMistakes])

  // The notes and chords right and judged (Practice > Adapt the tempo)
  const answers = useMemo<Answers>(() => ({
    right: score.correct + chordScore.correct,
    judged: score.correct + score.wrong + score.missed + chordScore.correct + chordScore.missed,
  }), [score, chordScore])

  return { keyboard, feedback, chordFeedback, barMistakes, answers, score, chordScore, total, chordTotal, checking, waiting, settleThrough, begin, go, resume, clear, keyListenerRef }
}
