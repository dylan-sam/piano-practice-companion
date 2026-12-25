import { SongTools } from './SongTools'
import { useRecordings } from '../audio/useRecordings'
import { Recordings } from '../ui/Recordings'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { barReadout } from './readingText'
import type { Player } from '../audio/player'
import { useMidiKeyboard } from '../audio/useMidiKeyboard'
import { useMixer } from '../audio/useMixer'
import { useHeardBeat, usePausedAt, usePlayer } from '../audio/usePlayer'
import { arrange, BASE_BPM, type Arrangement } from '../engine/arrange'
import { BASS_PATTERNS, defaultBassPatternForStyle, type BassPatternId } from '../engine/bassPatterns'
import { barAtBeat, slotAtBeat, chorusKeyOffset, nextChorusPreview, type Slot, type Timeline } from '../engine/timeline'
import { warmUpMidi } from '../engine/warmup'
import { reportError } from '../errorReports'
import { loadTunes } from '../library/db'
import { loadBundledLeadSheets } from '../library/bundled'
import { CHORD_SOURCES } from '../library/importTunes'
import { loadJson, saveJson } from '../library/storage'
import type { Chart as ChartData } from '../music/chart'
import { BPM_RANGE, applyPracticeChange, NO_PRACTICE, practiceOptions, rampedBpm, type PracticeSettings } from '../music/practice'
import { getStyle, STYLES } from '../styles'
import { Wordmark } from '../ui/AppLink'
import { Chart } from '../ui/Chart'
import { DisplayMenu } from '../ui/DisplayMenu'
import { RunnerView, type RunnerEvents } from '../game/runner/RunnerView'
import { GameSync } from '../game/GameSync'
import { chordLabel } from '../music/chords'
import { symbolText } from '../music/chordText'
import { displayText, readerFromAddress, useDisplay, useDisplayMode } from '../ui/display'
import { ImportDialog } from '../ui/ImportDialog'
import { Mixer } from '../ui/Mixer'
import { Practice } from '../ui/Practice'
import { Substitutions } from '../ui/Substitutions'
import { useSubstitutedChart } from '../ui/useSubstitutedChart'
import { Transport } from '../ui/Transport'
import { useLoopPicking } from '../ui/useLoopPicking'
import { MistakeStrip } from '../ui/MistakeStrip'
import { useBarMistakes } from './barMistakes'
import { NO_ANSWERS, useAdaptiveTempo, type Answers } from './useAdaptiveTempo'
import { ExerciseStatus, HeldNotes, KeyChoiceControl, RandomSongPicker } from './ExerciseControls'
import { transposeFor, type KeyChoice } from './nameProgression'
import { MidiButton } from './ReadingControls'
import { useLessonLink } from '../lessons/lessonLink'
import { useLessonGoal } from '../lessons/useLessonGoal'
import { LessonDone } from '../lessons/LessonDone'
import { keepWaiting } from './waitMode'
import { useReadAhead } from './readAhead'
import { ChordJudge, chordFocusBoosts, INFINITE_GROUPS, infiniteLine, mistakeKey, VOICINGS, type InfiniteLine, type Voicing } from './sightReading'
import { recallCounts, recordRecall } from '../game/recall'
import { observeChord } from '../game/skills'
import { useEndlessLine } from './useEndlessLine'
import { useProgressionSources, useSongSource, type SourceMode } from './useSongSource'
import { useBand } from './useBand'
import { SongsToggle, SongWorkspace } from './SongWorkspace'
import { countAnswer } from '../library/practiceLog'
import { useStarting } from './useStarting'
import { DrillNote } from './DrillNote'
import { chordDrill, DRILL_CHORUSES, drillTune, slipDrill, topMistake, type Drill } from '../game/drills'

type Feedback = Record<string, 'correct' | 'missed'>

const SEVENTHS_KEY = 'eartraining:sightreading:sevenths' // percent of 7th-chord versions
const VOICING_KEY = 'eartraining:sightreading:voicing' // how chords must be voiced (voicing drills)
// Chord Sightreading: you play the chords (the band's piano is muted for a MIDI keyboard)
const CHORDS_PLAYED = { melody: false, chords: true }
const INFINITE_GOAL_CHORDS = 16 // a line reaches a lesson's target after this many chords judged
const MIDI_PARTS = ['bass', 'drums'] as const
// The three sources of chords
const SOURCES: { id: SourceMode; text: string }[] = [
  { id: 'pick', text: 'Pick a song' }, { id: 'random', text: 'Random song' }, { id: 'infinite', text: 'Infinite progressions' },
]

/** One infinite chunk, already generated and arranged before it is needed. */
interface PreparedChunk {
  line: InfiniteLine
  arrangement: Arrangement
  styleId: string
  patternId: BassPatternId
}

/** Arrange a chart for bass and drums only (a lead sheet's melody left out), keeping its full chord timeline. */
function arrangeForReading(chart: ChartData, styleId: string, patternId: BassPatternId, transpose: number,
  choruses: number, practice: PracticeSettings, countIn: boolean): Arrangement {
  return arrange(chart, getStyle(styleId), transpose, choruses,
    { ...practiceOptions(practice), ending: false, countIn },
    null, { comp: false, bassPatternId: patternId, melody: false })
}

/** Whether a stored value is a voicing drill. */
const isVoicing = (value: unknown): value is Voicing => VOICINGS.some((option) => option.id === value)

/** Name a visible chord target without exposing the chart's internal slot index. */
function feedbackKey(slot: Slot): string {
  return `${slot.measure}:${slot.chordIndex}`
}

/** Practice reading song chords or an endless stream using a MIDI keyboard. */
export function ChordSightreading() {
  useDisplayMode('chord-sightreading') // this mode's own Display settings
  const playerRef = useRef<Player | null>(null)
  // Where the band was paused: Play goes on from there, the chords before it judged already
  const { pausedAt, hold: holdPause, forget: forgetPause } = usePausedAt(playerRef)
  const judgeRef = useRef<ChordJudge | null>(null)
  const runnerRef = useRef<RunnerEvents | null>(null) // told of each chord played or missed (the Runner)
  const [waiting, setWaiting] = useState(false) // wait mode: the band waits for the chord due
  const [readAhead] = useReadAhead() // Practice > Read ahead
  const scoringRef = useRef(false)
  const infiniteRef = useRef<InfiniteLine | null>(null)
  const endless = useEndlessLine<PreparedChunk>(playerRef)
  const [mistakeCounts, setMistakeCounts] = useState(() => recallCounts('chords')) // shown under Focus on mistakes

  const [line, setLine] = useState<InfiniteLine | null>(null)
  const [error, setError] = useState('')
  const { catalog, bank } = useProgressionSources(setError)
  const [playing, setPlaying] = useState(false)
  // Pressed while the band is starting, the source buttons treat it as playing (useStarting.ts)
  const { starting, whileStarting } = useStarting()
  const [beat, setBeat] = useState(0)
  const [timeline, setTimeline] = useState<Timeline | null>(null)
  const [feedback, setFeedback] = useState<Feedback>({})
  const [focus, setFocus] = useState(false)
  const [sevenths, setSevenths] = useState(() => loadJson(SEVENTHS_KEY, 50, (v) => typeof v === 'number' && v >= 0 && v <= 100))
  const seventhsRef = useRef(sevenths) // read when a chunk is prepared, so a new value applies at once
  const [voicing, setVoicing] = useState<Voicing>(() => loadJson(VOICING_KEY, 'any', isVoicing))
  const voicingRef = useRef(voicing) // read by every new judge, so a new voicing applies to the next chords
  const band = useBand<BassPatternId>(defaultBassPatternForStyle, BPM_RANGE)
  const { styleId, patternId, keyChoice, setKeyChoice, transpose, setTranspose, bpm, setBpm, choruses, setChoruses, practice, setPractice } = band

  const source = useSongSource({
    playing: playing || starting, onError: setError, onLeave: clearStand,
    // A song comes with its style, tempo and key
    onOpen: (next) => {
      clearStand()
      band.takeSong(next.chart)
    },
  })
  const { mode, tune } = source
  // Opened from a lesson step: a voicing drill, an infinite line, its tempo and style
  const lesson = useLessonLink()
  useEffect(() => {
    if (lesson?.voicing) changeVoicing(lesson.voicing, false)
    if (lesson?.bpm) setBpm(lesson.bpm)
    if (lesson?.style && STYLES.some((item) => item.id === lesson.style)) band.set({ styleId: lesson.style, patternId: defaultBassPatternForStyle(lesson.style) })
    if (lesson?.infinite) source.chooseMode('infinite')
    // Once, when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // A drill of Practice weak spots (game/drills.ts), written once the progressions are loaded:
  // its chart on the stand, in its own key, at its tempo, three times through, in its voicing
  const [drill, setDrill] = useState<Drill | null>(null)
  useEffect(() => {
    if (!lesson?.drill || drill || !bank) return
    const mistake = topMistake()
    const next = lesson.drill === 'chords' ? chordDrill(bank.progressions)
      : lesson.drill === 'mistake' && mistake?.kind === 'slip' ? slipDrill(mistake.slip, mistake.chord) : null
    if (!next) return
    setDrill(next)
    source.open(drillTune(next))
    band.set({ transpose: 0, choruses: DRILL_CHORUSES, practice: NO_PRACTICE })
    setBpm(next.bpm)
    if (next.voicing) changeVoicing(next.voicing, false)
    // Written once, when the progressions are there
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, lesson?.drill])
  /** Set the Practice loop to some bars: picked on the chart, or the hardest ones of the mistake strip. */
  const setLoop = (loop: [number, number] | null) => changeArrangement(styleId, patternId, transpose, choruses, { ...practice, loop })
  // A Practice loop picked on the chart: tap its first bar, then its last
  const loopPicking = useLoopPicking(setLoop)
  // The chords missed per bar this play-through (the mistake strip)
  const { mistakes: barMistakes, add: addBarMistake, clear: clearBarMistakes } = useBarMistakes()
  // The chords played right and judged this play-through (Practice > Adapt the tempo)
  const [answers, setAnswers] = useState<Answers>(NO_ANSWERS)

  const chart = mode === 'infinite' ? line?.chart ?? null : tune?.chart ?? null
  const display = useDisplay() // chord notation chosen in the Display menu, also for the scrolling cards
  // Opened from the Games menu: its game reader on
  useEffect(() => readerFromAddress(window.location.search), [])
  const style = getStyle(styleId)
  const position = timeline ? barAtBeat(timeline, beat) : null
  const currentChorus = playing && timeline ? slotAtBeat(timeline, beat)?.chorus ?? 0 : 0
  const shownTranspose = playing ? chorusKeyOffset(practice, currentChorus, transpose) : transpose
  const liveBpm = rampedBpm(bpm, practice, Math.min(currentChorus, choruses - 1), BPM_RANGE)
  const shownChart = useSubstitutedChart(tune?.chart, practice.subs, playing, currentChorus)
  const liveBpmRef = useRef(liveBpm)
  useEffect(() => { liveBpmRef.current = liveBpm }, [liveBpm])
  useAdaptiveTempo({ on: !!practice.adaptive && mode !== 'infinite', playing, chorus: currentChorus, answers, bpm, setBpm, range: BPM_RANGE })

  /**
   * Remember a chord missed or played right (recall.ts), for Focus on mistakes and the home screen,
   * and what made it hard and what was played instead (skills.ts; `played`: the keys held for it).
   */
  const recordChord = useCallback((slot: Slot, right: boolean, played: ReadonlySet<number>) => {
    recordRecall('chords', mistakeKey(slot.chord), right)
    setMistakeCounts(recallCounts('chords'))
    const judge = judgeRef.current
    observeChord(slot.chord, right, played, {
      beats: slot.beats, before: judge?.chordBefore(slot), bpm: (playerRef.current?.rate ?? 1) * BASE_BPM, voicing: voicingRef.current,
    })
  }, [])

  /** Mark every expired slot, so a miss turns red only after its allowed beats (in wait mode, the band first waits for the chord due). */
  const finalizeThrough = useCallback((targetBeat: number) => {
    setWaiting(keepWaiting(playerRef.current, !!judgeRef.current?.waitingFor(targetBeat), scoringRef.current))
    for (const slot of judgeRef.current?.expire(targetBeat) ?? []) {
      if (!scoringRef.current) continue
      runnerRef.current?.miss(slot)
      setFeedback((current) => ({ ...current, [feedbackKey(slot)]: 'missed' }))
      addBarMistake(slot.measure)
      setAnswers((current) => ({ ...current, judged: current.judged + 1 }))
      recordChord(slot, false, judgeRef.current?.triedFor(slot) ?? new Set())
      countAnswer('sightreading', false)
    }
  }, [recordChord, addBarMistake])

  /** Accept a complete MIDI voicing during the slot in which it is played. */
  const onNoteOn = useCallback((note: number, held: Set<number>, velocity: number) => {
    const player = playerRef.current
    player?.keyNoteOn(note, velocity)
    if (!player?.isPlaying) return
    const currentBeat = player.heardPosition * BASE_BPM / 60
    const slot = judgeRef.current?.accept(currentBeat, held)
    if (!slot) return
    runnerRef.current?.hit(slot, currentBeat)
    setFeedback((current) => ({ ...current, [feedbackKey(slot)]: 'correct' }))
    if (scoringRef.current) {
      recordChord(slot, true, held)
      countAnswer('sightreading', true)
      setAnswers((current) => ({ right: current.right + 1, judged: current.judged + 1 }))
    }
    if (player.isWaiting) setWaiting(keepWaiting(player, !!judgeRef.current?.waitingFor(currentBeat), scoringRef.current))
  }, [recordChord])
  /** Release the local piano voice when a physical key lifts. */
  const onNoteOff = useCallback((note: number) => { playerRef.current?.liveNoteOff(note) }, [])
  const keyboard = useMidiKeyboard(onNoteOn, onNoteOff)

  useEffect(() => { scoringRef.current = keyboard.devices.length > 0 }, [keyboard.devices.length])

  /**
   * Start a chart with only bass and drums while keeping its full chord timeline. From
   * `fromSeconds` (MIDI time) the band goes on where it is (new keys): the chords already past
   * keep their colours and are not judged again.
   */
  const startPlayback = useCallback(async (
    nextChart: ChartData, nextStyle = styleId, nextPattern = patternId, nextTranspose = transpose,
    nextChoruses = choruses, nextPractice = practice, countIn = true, fromSeconds = 0,
  ) => {
    const player = playerRef.current
    if (!player) return
    try {
      const arrangement = arrangeForReading(nextChart, nextStyle, nextPattern, nextTranspose, nextChoruses,
        nextPractice, countIn)
      const judge = new ChordJudge(arrangement.timeline, { voicing: voicingRef.current })
      if (fromSeconds > 0) judge.expire(fromSeconds * BASE_BPM / 60) // already judged by the arrangement before
      else {
        setFeedback({})
        clearBarMistakes()
        setAnswers(NO_ANSWERS)
        setBeat(0)
      }
      judgeRef.current = judge
      endless.started(arrangement.timeline.totalBeats, countIn)
      setTimeline(arrangement.timeline)
      forgetPause()
      await whileStarting(player.play(arrangement.midi, fromSeconds))
      player.setRate(bpm / BASE_BPM)
      setPlaying(true)
    } catch (cause) {
      setError(String(cause))
      reportError(cause, 'sight-reading playback')
    }
  }, [styleId, patternId, transpose, choruses, practice, bpm, endless, forgetPause, clearBarMistakes, whileStarting])

  /** Generate and arrange the chunk after the playing one, while the band plays. */
  const prepareNext = useCallback((after: InfiniteLine, nextStyle: string, nextPattern: BassPatternId) => {
    endless.prepare(null)
    window.setTimeout(() => {
      if (!bank || !endless.goesOn.current || infiniteRef.current !== after) return
      try {
        const line = infiniteLine(bank.progressions, chordFocusBoosts(), focus, Math.random, after.steps.at(-1),
          INFINITE_GROUPS, seventhsRef.current / 100)
        const arrangement = arrangeForReading(line.chart, nextStyle, nextPattern, 0, 1, NO_PRACTICE, false)
        endless.prepare({ line, arrangement, styleId: nextStyle, patternId: nextPattern })
      } catch (cause) {
        setError(String(cause))
      }
    }, 0)
  }, [bank, focus, endless])

  /** Hand over to the prepared chunk: the judge, chart and audio all move to it at once. */
  const switchToNext = useCallback(async () => {
    const player = playerRef.current
    if (!player || !bank || !endless.goesOn.current) return
    let pending = endless.take()
    finalizeThrough(Infinity)
    if (!pending || pending.styleId !== styleId || pending.patternId !== patternId) {
      // Not ready (or settings changed since): build it now, at the cost of a short gap
      const line = infiniteLine(bank.progressions, chordFocusBoosts(), focus, Math.random, infiniteRef.current?.steps.at(-1),
        INFINITE_GROUPS, sevenths / 100)
      pending = { line, arrangement: arrangeForReading(line.chart, styleId, patternId, 0, 1, NO_PRACTICE, false), styleId, patternId }
    }
    infiniteRef.current = pending.line
    judgeRef.current = new ChordJudge(pending.arrangement.timeline, { voicing: voicingRef.current })
    setLine(pending.line)
    setTimeline(pending.arrangement.timeline)
    setFeedback({})
    clearBarMistakes()
    setAnswers(NO_ANSWERS)
    setBeat(0)
    try {
      await endless.play(pending)
      player.setRate(liveBpmRef.current / BASE_BPM)
      endless.started(pending.arrangement.timeline.totalBeats, false)
      setPlaying(true)
      prepareNext(pending.line, pending.styleId, pending.patternId)
    } catch (cause) {
      setError(String(cause))
      endless.stop()
    }
  }, [bank, focus, sevenths, styleId, patternId, finalizeThrough, prepareNext, endless, clearBarMistakes])

  // Recordings: a take of a song (not of an endless line), the band started from its beginning
  const recordings = useRecordings(playerRef, chart?.title ?? '', 'Chord Sightreading', () => {
    if (chart && mode !== 'infinite') void startPlayback(chart)
  })
  const readiness = usePlayer(playerRef, () => {
    finalizeThrough(Infinity)
    setPlaying(false)
    forgetPause()
    // Normally the next chunk starts just before this one ends; this covers a missed switch
    if (endless.missed()) void switchToNext()
  }, () => STYLES.map(warmUpMidi))
  const mixer = useMixer(playerRef, readiness, { mode: 'chord-sightreading', mutedAtFirst: lesson?.mute, played: CHORDS_PLAYED })
  const mixerProps = mixer(style.comp.program)

  useEffect(() => {
    playerRef.current?.setRate(liveBpm / BASE_BPM)
  }, [liveBpm])

  useHeardBeat(playing, playerRef, (currentBeat) => {
    setBeat(currentBeat)
    finalizeThrough(currentBeat)
    if (mode === 'infinite' && endless.due()) void switchToNext()
  })

  useEffect(() => {
    // The saved charts, once per visit (the catalog is searched in the song list)
    let active = true
    // The saved songs and the shipped lead sheets (their chords); the catalog is searched
    void Promise.all([loadTunes(), loadBundledLeadSheets()]).then(([saved, bundled]) => { if (active) source.setTunes([...saved, ...bundled]) })
      .catch((cause) => { if (active) setError(String(cause)) })
    return () => { active = false }
    // Loaded once; setTunes is a state setter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Stop the band and cancel automatic continuation of infinite practice; the next Play starts over. */
  function stop() {
    pauseBand()
    forgetPause()
  }

  /** Pause the band where it is (an infinite line waits): the chords already due are judged, and Play goes on from there. */
  function pauseBand() {
    holdPause()
    endless.stop()
    finalizeThrough((playerRef.current?.heardPosition ?? 0) * BASE_BPM / 60)
    playerRef.current?.stop()
    setPlaying(false)
  }

  /** Go on from where the band was paused: the song, or the infinite line's chunk on the stand, after which the line goes on. */
  function goOnFrom(from: number) {
    if (!chart) return
    if (mode === 'infinite') endless.goesOn.current = true
    const endlessChunk = mode === 'infinite' // arranged as it was made
    void startPlayback(chart, styleId, patternId, endlessChunk ? 0 : transpose, endlessChunk ? 1 : choruses,
      endlessChunk ? NO_PRACTICE : practice, endless.countIn.current, from).then(() => {
      if (mode === 'infinite' && line) prepareNext(line, styleId, patternId)
    })
  }

  /** Stop and forget the judged chords and the timeline (another song or line goes on the stand). */
  function clearStand() {
    stop()
    judgeRef.current = null
    setTimeline(null)
    setBeat(0)
    setFeedback({})
    clearBarMistakes()
    setAnswers(NO_ANSWERS)
  }

  /** Start a new endless chunk, optionally weighting past mistakes. */
  const startInfinite = async () => {
    if (!bank) return
    stop()
    try {
      const next = infiniteLine(bank.progressions, chordFocusBoosts(), focus, Math.random, undefined,
        INFINITE_GROUPS, sevenths / 100)
      infiniteRef.current = next
      setLine(next)
      setTranspose(0)
      setPractice(NO_PRACTICE)
      endless.goesOn.current = true
      await startPlayback(next.chart, styleId, patternId, 0, 1, NO_PRACTICE)
      prepareNext(next, styleId, patternId)
    } catch (cause) {
      setError(String(cause))
    }
  }

  /**
   * Arrange again when a sound-affecting control changes: a new style, bass pattern or number of
   * choruses goes on from where the band is, other changes start the chart again.
   */
  function changeArrangement(nextStyle: string, nextPattern: BassPatternId, nextTranspose: number,
    nextChoruses = choruses, nextPractice = practice) {
    band.set({ styleId: nextStyle, patternId: nextPattern, transpose: nextTranspose, choruses: nextChoruses, practice: nextPractice })
    const player = playerRef.current
    // A new number of choruses goes on too, as a new style does
    const soundOnly = nextTranspose === transpose && nextPractice === practice
    if (!soundOnly && !playing) forgetPause() // a paused band starts a changed sheet from its beginning
    if (playing && chart && player) {
      // A new style or bass pattern goes on from where the band is, with the chunk's own count-in;
      // an infinite line's chunk is always arranged as it was made (one chorus, no keys or loop)
      if (soundOnly) finalizeThrough(player.heardPosition * BASE_BPM / 60)
      const endlessChunk = mode === 'infinite'
      // The next chunk is prepared again only once this one plays: preparing it while this one
      // loads would load both on the same synthesizer, and the band would stop
      if (endlessChunk) endless.prepare(null)
      void startPlayback(chart, nextStyle, nextPattern, endlessChunk ? 0 : nextTranspose, endlessChunk ? 1 : nextChoruses,
        endlessChunk ? NO_PRACTICE : nextPractice, soundOnly ? endless.countIn.current : true, soundOnly ? player.position : 0)
        .then(() => { if (endlessChunk && line) prepareNext(line, nextStyle, nextPattern) })
      return
    }
    if (mode === 'infinite' && line) prepareNext(line, nextStyle, nextPattern)
  }

  /**
   * Change the practice settings: a new loop starts over, new keys go on from where the band is
   * (with the choruses they need, the chords already played keep their colours), a tempo ramp only
   * changes the tempo.
   */
  const changePractice = (next: PracticeSettings) => {
    const player = playerRef.current
    applyPracticeChange(practice, next, choruses, playing && !!chart && !!player, {
      restart: (settings, count) => changeArrangement(styleId, patternId, transpose, count, settings),
      goOn: (settings, count) => {
        finalizeThrough(player!.heardPosition * BASE_BPM / 60)
        setPractice(settings)
        setChoruses(count)
        void startPlayback(chart!, styleId, patternId, transpose, count, settings, true, player!.position)
      },
      keep: (settings, count) => { setPractice(settings); setChoruses(count) },
    })
  }

  /**
   * Ask for another voicing: the judge playing now is made again, the chords already judged stay.
   * A lesson's voicing is for this visit only (`keep` false).
   */
  const changeVoicing = (next: Voicing, keep = true) => {
    setVoicing(next)
    voicingRef.current = next
    if (keep) saveJson(VOICING_KEY, next)
    const current = judgeRef.current
    if (current && timeline) {
      const judge = new ChordJudge(timeline, { voicing: next })
      judge.expire((playerRef.current?.heardPosition ?? 0) * BASE_BPM / 60)
      judgeRef.current = judge
    }
  }

  /** Set how often 7th-chord versions are played; the next chunk is prepared again with it. */
  const changeSevenths = (value: number) => {
    setSevenths(value)
    seventhsRef.current = value
    saveJson(SEVENTHS_KEY, value)
    if (mode === 'infinite' && endless.goesOn.current && infiniteRef.current) prepareNext(infiniteRef.current, styleId, patternId)
  }

  /** Choose a key for the current song or future song picks. */
  const chooseKey = (choice: KeyChoice) => {
    setKeyChoice(choice)
    if (!tune) return
    const nextTranspose = transposeFor(choice, tune.chart)
    changeArrangement(styleId, patternId, nextTranspose)
  }

  const keyPc = chart ? (chart.key + transpose + 12) % 12 : 0
  const activeSlot = timeline ? slotAtBeat(timeline, beat) : undefined
  const activeIndex = activeSlot && timeline ? timeline.slots.indexOf(activeSlot) : 0
  const fraction = activeSlot ? Math.max(0, Math.min(1, (beat - activeSlot.start) / activeSlot.beats)) : 0
  const visibleStart = Math.max(0, activeIndex - 1)
  const laneStyle = { '--scroll-steps': activeIndex + fraction - visibleStart } as CSSProperties
  // Held notes are spelled in the key on screen (F# rather than Gb in E), as the chords are
  const heldKey = chart ? (chart.key + shownTranspose + 12) % 12 : 0
  // The lesson's target: every chord of a song judged, or enough of an infinite line
  const results = Object.values(feedback)
  const right = results.filter((result) => result === 'correct').length
  const chordCount = timeline ? timeline.slots.filter((slot) => slot.chordIndex >= 0).length : 0
  const reachedGoal = useLessonGoal(lesson, {
    right, judged: results.length, bpm: liveBpm,
    complete: mode === 'infinite' ? results.length >= INFINITE_GOAL_CHORDS : chordCount > 0 && results.length >= chordCount,
  })
  // The Runner, instead of the chart or the scrolling cards: the chords of the timeline playing
  const runnerSlots = useMemo(() => timeline?.slots.filter((slot) => slot.chordIndex >= 0) ?? [], [timeline])
  const runnerLabel = useCallback((slot: Slot) => symbolText(chordLabel(slot.chord, true), display.minor), [display.minor])
  const runnerBeat = useCallback(() => (playerRef.current?.heardPosition ?? 0) * BASE_BPM / 60, [])
  const runner = display.runner && !!chart
  const positionLabel = !chart ? 'Choose a song or start an infinite line' :
    beat < (timeline?.countIn ?? 0) && playing ? 'Count-in' :
      mode === 'infinite' ? `Chord ${activeIndex + 1} of this line` :
        position ? barReadout(position.measure, chart.bars.length) : chart.title

  return (
    <div className="app sightreading">
      <header className="topbar">
        <Wordmark>Chord Sightreading</Wordmark>
        <span className="topbar-spacer" />
        {/* The infinite line scrolls on its own, so the sheet auto-scroller is not offered there */}
        <SongTools tune={mode === 'infinite' ? null : tune} lead={false} />
        <DisplayMenu autoScroll={mode !== 'infinite'} runner mistakes={mode !== 'infinite'} />
        <MidiButton keyboard={keyboard} delayCheck />
        <SongsToggle source={source} />
      </header>

      <SongWorkspace source={source} modes={SOURCES} label="Sight-reading mode" tunes={source.tunes} catalog>
          <ExerciseStatus error={error} readiness={readiness} keyboard={keyboard} />
          <DrillNote drill={drill} />
          <div className="sight-picker">
            <label className="control" title="How each chord must be voiced. The voicing drills of jazz piano, from shells to rootless and quartal voicings">
              <span className="label">Voicing</span>
              <select className="select" value={voicing} aria-label="Voicing" onChange={(event) => changeVoicing(event.target.value as Voicing)}>
                {VOICINGS.map((option) => <option key={option.id} value={option.id}>{option.text}</option>)}
              </select>
            </label>
          </div>
          {source.shown === 'random' && <RandomSongPicker catalog={catalog} onChoose={(id) => void source.openRandomSong(id)} />}
          {source.shown === 'infinite' && <div className="sight-picker">
            <button className="button button-primary" onClick={() => void startInfinite()}
              disabled={!bank || readiness.kind !== 'ready'}>New infinite line</button>
            <button className="chip" aria-pressed={focus} onClick={() => setFocus((current) => !current)}>
              Focus on mistakes: {focus ? 'On' : 'Off'}
            </button>
            <label className="control sight-sevenths">
              <span className="label">7th chords</span>
              <input type="range" min={0} max={100} step={10} value={sevenths} aria-label="Share of 7th-chord versions"
                title="How often a progression with a 7th-chord version (ii-7 V7 I^7, V7 ...) is played in that version"
                onChange={(event) => changeSevenths(Number(event.target.value))} />
              <output>{sevenths} %</output>
            </label>
            <span className="sight-hint">{mistakeCounts.toWork} chords to work on{mistakeCounts.resting ? `, ${mistakeCounts.resting} resting (played right three times in a row, they come back later)` : ''}</span>
          </div>}
          {runner && <RunnerView slots={runnerSlots} label={runnerLabel} beat={runnerBeat} playing={playing} eventsRef={runnerRef} />}
          {runner && <GameSync sync={mixerProps.sync} onSync={mixerProps.onSync} playClicks={mixerProps.playClicks} />}
          {!runner && mode === 'infinite' && line && <section className="sight-scroll" aria-label="Scrolling chord progression">
            <div className="sight-lane" style={laneStyle}>
              {line.steps.slice(visibleStart, activeIndex + 10).map((step, offset) => {
                const index = visibleStart + offset
                const result = feedback[`${Math.floor(index / 2)}:${index % 2}`]
                return (
                  <div key={index} className={`sight-card${step.written ? ' sight-card-sub' : ''}${index === activeIndex && playing ? ' sight-card-active' : ''}${
                    result === 'correct' ? ' sight-card-correct' : result === 'missed' ? ' sight-card-missed' : ''}`}>
                    <strong>{displayText(step.symbol, display, line.chart.key)}</strong>
                  </div>
                )
              })}
            </div>
          </section>}
          {!runner && mode !== 'infinite' && shownChart && display.mistakeStrip &&
            <MistakeStrip barCount={shownChart.bars.length} mistakes={barMistakes} onLoop={setLoop} />}
          {!runner && mode !== 'infinite' && shownChart && <Chart chart={shownChart} style={style}
            transpose={shownTranspose} activeMeasure={position?.measure ?? null}
            beatInBar={position ? beat - position.start : 0} barBeats={position?.beats ?? 4}
            chordFeedback={feedback} selectedBar={loopPicking.firstBar}
            onBarClick={loopPicking.picking ? loopPicking.chooseBar : undefined} autoScroll={playing}
            preview={nextChorusPreview(practice, choruses, playing, currentChorus, transpose)} readAhead={readAhead}
            range={practice.loop} onSection={setLoop} />}
          {reachedGoal && <LessonDone />}
          {waiting && <p className="melody-score" role="status"><span className="score-waiting">Waiting for you: play the chord due</span></p>}
          {chart && <p className="sight-hint">Play each chord on your keyboard before the next chord begins{voicing === 'any' ? '' : `, voiced as asked: ${VOICINGS.find((option) => option.id === voicing)?.text}`}. Green means correct; red means its time expired.</p>}
          {!chart && mode === 'pick' && <p className="sight-hint">Search ChoCo or a saved playlist, then select a song.</p>}
          <HeldNotes held={keyboard.held} keyPc={heldKey} />
      </SongWorkspace>

      {chart && <Transport readiness={readiness} playing={playing}
        onToggle={() => playing ? pauseBand() : pausedAt !== null ? goOnFrom(pausedAt)
          : mode === 'infinite' ? void startInfinite() : void startPlayback(chart)}
        paused={pausedAt !== null} onRestart={() => mode === 'infinite' ? void startInfinite() : void startPlayback(chart)}
        position={positionLabel} styleId={styleId}
        onStyle={(id) => { band.styleTempo(id, playing || pausedAt !== null); changeArrangement(id, defaultBassPatternForStyle(id), transpose) }}
        pianoPatternId={patternId} pianoPatterns={BASS_PATTERNS}
        onPianoPattern={(id) => changeArrangement(styleId,
          BASS_PATTERNS.find((pattern) => pattern.id === id)?.id ?? defaultBassPatternForStyle(styleId), transpose)}
        patternLabel="Bass pattern" showDefaultPattern={false}
        keyPc={keyPc} onKey={(pc) => chooseKey(pc)}
        keyControl={<KeyChoiceControl choice={keyChoice} onChoose={chooseKey} sourceKey={tune?.chart.key ?? null}
          currentKey={keyPc} fixed={mode === 'infinite' ? 'Changes with the progression' : undefined} />}
        bpm={bpm} bpmRange={BPM_RANGE} onBpm={setBpm}
        choruses={mode === 'infinite' ? 1 : choruses} maxChoruses={mode === 'infinite' ? 1 : 24}
        onChoruses={(count) => changeArrangement(styleId, patternId, transpose, count)}>
        {mode !== 'infinite' && <Recordings recordings={recordings} canRecord={!!chart && readiness.kind === 'ready'} />}
        <Practice chart={chart} settings={practice} waits={mode === 'infinite' ? 'only' : 'with'}
          onChange={changePractice}
          onPickLoop={loopPicking.start} />
        {mode !== 'infinite' && <Substitutions practice={practice} onChange={changePractice} />}
        <Mixer {...mixerProps} parts={[...MIDI_PARTS]} />
      </Transport>}
      <ImportDialog open={source.importOpen} onClose={() => source.setImportOpen(false)} sources={CHORD_SOURCES}
        onImported={(added) => source.imported(added)} />
    </div>
  )
}
