// Free Improvisation: the band plays a chord chart (a song, a random song or an endless line of
// progressions) while you improvise on a MIDI keyboard. Each key is written out on the chart as
// you play, coloured by how it sits on the chord (improvisation.ts, toneColors.ts); the page is
// wiped at each new chorus. Practice loops bars, goes round the keys and speeds up a song from chorus
// to chorus (an infinite line only speeds up, sheet to sheet). A lesson step can open it on the
// chords of an exercise it builds (a Baroque prelude of Unit 11), its melody left out.

import { SongTools } from './SongTools'
import { useRecordings } from '../audio/useRecordings'
import { Recordings } from '../ui/Recordings'
import { useDisplayMode } from '../ui/display'
import { barReadout } from './readingText'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Player } from '../audio/player'
import { useMixer, type Strip } from '../audio/useMixer'
import { useMidiKeyboard } from '../audio/useMidiKeyboard'
import { useHeardBeat, usePausedAt, usePlayer } from '../audio/usePlayer'
import { BASE_BPM, type Arrangement } from '../engine/arrange'
import { defaultPatternForStyle, patternsForStyle, PIANO_PATTERNS } from '../engine/pianoPatterns'
import { barAtBeat, chorusKeyOffset, nextChorusPreview, slotAtBeat, type Timeline } from '../engine/timeline'
import { warmUpMidi } from '../engine/warmup'
import { reportError } from '../errorReports'
import { loadBundledLeadSheets } from '../library/bundled'
import { loadTunes } from '../library/db'
import { useLessonLink } from '../lessons/lessonLink'
import { useLessonSong } from '../lessons/useLessonSong'
import { CHORD_SOURCES } from '../library/importTunes'
import { hasMelody, withoutMelody, type Chart as ChartData } from '../music/chart'
import type { Tune } from '../music/songs'
import { buildExercise, categoryList, exerciseCategory, exerciseTitle, readSpec } from './builder/exerciseBuilder'
import { barKeyCentres } from '../music/roman'
import { BPM_RANGE, NO_PRACTICE, applyPracticeChange, rampedBpm, type PracticeSettings } from '../music/practice'
import { Practice } from '../ui/Practice'
import { useLoopPicking } from '../ui/useLoopPicking'
import { substituteChart } from '../music/substitutions'
import { getStyle, STYLES } from '../styles'
import { Wordmark } from '../ui/AppLink'
import { DisplayMenu } from '../ui/DisplayMenu'
import { ImportDialog } from '../ui/ImportDialog'
import { LeadSheet } from '../ui/LeadSheet'
import { Mixer } from '../ui/Mixer'
import { Transport } from '../ui/Transport'
import { ExerciseStatus, HeldNotes, KeyChoiceControl, RandomSongPicker } from './ExerciseControls'
import { writeLine, type PlayedKey, type Suggest } from './improvisation'
import { HandSplit } from './handSplit'
import { keyScaleNotes, mapSuggestion } from './suggestedNotes'
import { useStoredSettings } from '../library/useStoredSettings'
import { SongScaleIdeas } from '../lessons/ScaleMap'
import { ChordHelperButton, ChordHelperPanel } from '../ui/ChordHelper'
import { Substitutions } from '../ui/Substitutions'
import { useChordHelper } from '../ui/useChordHelper'
import { useHear } from '../audio/hear'
import { keysWithPassages, scaleMapFor } from '../lessons/scaleMaps'
import { arrangeMelody } from './melodyReading'
import { transposeFor, type KeyChoice } from './nameProgression'
import { MidiButton, ToneColorsLine } from './ReadingControls'
import { infiniteLine, lineKeys, type InfiniteLine } from './sightReading'
import { SongsToggle, SongWorkspace } from './SongWorkspace'
import { TONE_COLORS, type ToneCounts } from './toneColors'
import { countTones } from '../library/practiceLog'
import { useBand } from './useBand'
import { useEndlessLine } from './useEndlessLine'
import { useProgressionSources, useSongSource, type SourceMode } from './useSongSource'
import { useStarting } from './useStarting'

// There is no melody here, and your keyboard's own sound is enough: both are muted at first
const IMPRO_MUTES: Strip[] = ['melody', 'keyboard']
const CHUNK_GROUPS = 12 // progressions in each sheet of an infinite line
const CHECK_KEY = 'eartraining:impro-check' // Lesson scales only, kept on this device
const SOURCES: { id: SourceMode; text: string }[] = [
  { id: 'pick', text: 'Pick a song' }, { id: 'random', text: 'Random song' }, { id: 'infinite', text: 'Infinite progressions' },
]
const HINT = 'Improvise over the chords as the band plays. Nothing is right or wrong. Each melody note is written out and ' +
  'coloured by how it sits on the chord, as described in the colour scheme below. The keys of your left hand (the bass ' +
  'and the chords, told apart by where your hands are, starting from middle C) are not written; of the keys your right ' +
  'hand plays together, the highest is the melody. The page starts again at each chorus.'

/** A chord chart arranged for the band (its melody, if any, is left out), and the infinite line it comes from. */
interface Prepared {
  chart: ChartData
  arrangement: Arrangement
  line?: InfiniteLine
  countIn?: boolean
}

/** Arrange a chord chart for the band alone (with a lesson's substitutions, if any). */
function prepare(chart: ChartData, styleId: string, patternId: string | null, transpose: number, choruses: number,
  chunk?: { countIn: boolean }, practice: PracticeSettings = NO_PRACTICE): Prepared {
  const { melody: _melody, ...chords } = chart
  return { chart: chords, arrangement: arrangeMelody(chords, styleId, patternId, transpose, choruses, practice, chunk).arrangement }
}

/** Improvise freely over a chord chart with the band; every key is written out and coloured. */
export function FreeImprovisation() {
  useDisplayMode('free-improvisation') // this mode's own Display settings
  const playerRef = useRef<Player | null>(null)
  // Where the band was paused: Play goes on from there, the page kept
  const { pausedAt, hold: holdPause, forget: forgetPause } = usePausedAt(playerRef)
  const lineRef = useRef<InfiniteLine | null>(null)
  const endless = useEndlessLine<Prepared>(playerRef)
  const [line, setLine] = useState<InfiniteLine | null>(null)
  const [error, setError] = useState('')
  const { catalog, bank } = useProgressionSources(setError)
  const [playing, setPlaying] = useState(false)
  // Pressed while the band is starting, the source buttons treat it as playing (useStarting.ts)
  const { starting, whileStarting } = useStarting()
  const [beat, setBeat] = useState(0)
  const [timeline, setTimeline] = useState<Timeline | null>(null)
  const [keys, setKeys] = useState<PlayedKey[]>([])
  const band = useBand<string | null>(defaultPatternForStyle, BPM_RANGE)
  const { styleId, patternId, keyChoice, setKeyChoice, transpose, setTranspose, bpm, setBpm, choruses, practice } = band
  const source = useSongSource({
    playing: playing || starting, onError: setError, onLeave: clearStand,
    onOpen: (next) => {
      clearStand()
      band.takeSong(next.chart, lessonSong.bandFor(next.id))
    },
  })
  const { mode, tune } = source
  // Opened from a lesson step: its song (with its band), an infinite line, muted parts
  const lesson = useLessonLink()
  const lessonSong = useLessonSong(lesson, source.tunes, source.open)
  useEffect(() => {
    if (lesson?.infinite) source.chooseMode('infinite')
    // Once, when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const chords = mode === 'infinite' ? line?.chart ?? null : tune?.chart ?? null
  const style = getStyle(styleId)
  const position = timeline ? barAtBeat(timeline, beat) : null
  const chorus = position?.chorus ?? 0
  // Practice: the key of this chorus (Keys) and its tempo (Speed up), for a song
  const shownTranspose = playing && mode !== 'infinite' ? chorusKeyOffset(practice, chorus, transpose) : transpose
  const liveBpm = mode === 'infinite' ? bpm : rampedBpm(bpm, practice, Math.min(chorus, choruses - 1), BPM_RANGE)
  const liveBpmRef = useRef(liveBpm)
  useEffect(() => { liveBpmRef.current = liveBpm }, [liveBpm])

  /** The beat the band is heard at, for a key going down or up now (null when the band is not playing). */
  const heardBeat = () => {
    const player = playerRef.current
    return player?.isPlaying ? player.heardPosition * BASE_BPM / 60 : null
  }
  // Each key down starts a note, given to a hand (handSplit.ts: only the right hand's melody is
  // written); its key up ends it
  const handsRef = useRef(new HandSplit())
  const keyboard = useMidiKeyboard((note, _held, velocity) => {
    playerRef.current?.keyNoteOn(note, velocity)
    const at = heardBeat()
    const slot = at !== null && timeline ? slotAtBeat(timeline, at) : null
    const hand = handsRef.current.press(note, { chord: slot && slot.chordIndex >= 0 ? slot.chord : null })
    if (at !== null) setKeys((current) => [...current, { pitch: note, start: at, end: null, hand }])
  }, (note) => {
    playerRef.current?.liveNoteOff(note)
    handsRef.current.release(note)
    const at = heardBeat() ?? Infinity
    setKeys((current) => current.map((key) => (key.pitch === note && key.end === null ? { ...key, end: at } : key)))
  })

  /** Start a prepared chart: the band, the sheet and a clean page. From `fromSeconds` the band goes on where it is. */
  const startPrepared = useCallback(async (prepared: Prepared, fromSeconds = 0) => {
    const player = playerRef.current
    if (!player) return
    forgetPause()
    if (fromSeconds === 0) {
      setKeys([])
      setBeat(0)
      handsRef.current = new HandSplit() // the split point back at middle C
    }
    endless.started(prepared.arrangement.timeline.totalBeats, prepared.countIn ?? true)
    setTimeline(prepared.arrangement.timeline)
    await whileStarting(fromSeconds > 0 ? player.play(prepared.arrangement.midi, fromSeconds) : endless.play(prepared))
    player.setRate(liveBpmRef.current / BASE_BPM)
    setPlaying(true)
  }, [endless, forgetPause, whileStarting])

  /** Arrange and play a song (with the substitutions of `nextPractice`). */
  const startPlayback = useCallback(async (chart: ChartData, nextStyle = styleId, nextPattern = patternId,
    nextTranspose = transpose, nextChoruses = choruses, fromSeconds = 0, nextPractice = practice) => {
    try {
      await startPrepared(prepare(chart, nextStyle, nextPattern, nextTranspose, nextChoruses, undefined, nextPractice), fromSeconds)
    } catch (cause) {
      setError(String(cause))
      reportError(cause, 'free improvisation playback')
    }
  }, [styleId, patternId, transpose, choruses, practice, startPrepared])

  /** The next sheet of an infinite line. */
  const nextChunk = useCallback((after: InfiniteLine | null, countIn: boolean, nextStyle = styleId, nextPattern = patternId): Prepared | null => {
    if (!bank) return null
    const next = infiniteLine(bank.progressions, {}, false, Math.random, after?.steps.at(-1), CHUNK_GROUPS, 1)
    return { ...prepare(next.chart, nextStyle, nextPattern, 0, 1, { countIn }), line: next, countIn }
  }, [bank, styleId, patternId])

  /** Prepare the sheet after a line's last one, once the playing sheet has started. */
  const prepareAfter = useCallback((after: InfiniteLine, nextStyle = styleId, nextPattern = patternId) => {
    window.setTimeout(() => {
      if (endless.goesOn.current) endless.prepare(nextChunk(after, false, nextStyle, nextPattern))
    }, 0)
  }, [endless, nextChunk, styleId, patternId])

  /** Hand over to the next sheet of the infinite line (a clean page). */
  const switchToNext = useCallback(async () => {
    if (!endless.goesOn.current) return
    const prepared = endless.take() ?? nextChunk(lineRef.current, false)
    if (!prepared?.line) return
    // Practice > Speed up: each new sheet a little faster
    if (practice.ramp) {
      const faster = Math.min(BPM_RANGE[1], bpm + practice.ramp)
      liveBpmRef.current = faster
      setBpm(faster)
    }
    lineRef.current = prepared.line
    setLine(prepared.line)
    try {
      await startPrepared(prepared)
      prepareAfter(prepared.line)
    } catch (cause) {
      setError(String(cause))
      endless.stop()
    }
  }, [endless, nextChunk, startPrepared, prepareAfter, practice.ramp, bpm, setBpm])

  // Recordings: a take over a song (not over an endless line), the band started from its beginning
  const recordings = useRecordings(playerRef, chords?.title ?? '', 'Free Improvisation', () => {
    if (chords && mode !== 'infinite') void startPlayback(chords)
  })
  const readiness = usePlayer(playerRef, () => {
    setPlaying(false)
    forgetPause()
    if (endless.missed()) void switchToNext()
  }, () => STYLES.map(warmUpMidi))
  const mixer = useMixer(playerRef, readiness, { mode: 'free-improvisation', muted: IMPRO_MUTES, mutedAtFirst: lesson?.mute })
  useEffect(() => { playerRef.current?.setRate(liveBpm / BASE_BPM) }, [liveBpm])

  useHeardBeat(playing, playerRef, (current) => {
    setBeat(current)
    if (mode === 'infinite' && endless.due()) void switchToNext()
  })
  // A new chorus: a clean page (the keys of the choruses before are forgotten)
  useEffect(() => {
    if (!timeline) return
    setKeys((current) => current.filter((key) => (barAtBeat(timeline, key.start)?.chorus ?? chorus) >= chorus))
  }, [chorus, timeline])

  useEffect(() => {
    // Saved chord charts and the shipped lead sheets (their chords), once per visit (the catalog
    // is searched in the song list)
    let active = true
    // A lesson step can give the exercise to improvise over (the exercise builder's settings): its chords alone
    const spec = lesson?.exercise ? readSpec(lesson.exercise) : null
    const exercise: Tune[] = spec ? [{ id: 'lesson-exercise', source: 'example', playlist: categoryList(exerciseCategory(spec)), addedAt: 0,
      chart: { ...withoutMelody(buildExercise(spec)), title: lesson?.song ?? exerciseTitle(spec) } }] : []
    void Promise.all([loadTunes(), loadBundledLeadSheets()])
      .then(([saved, bundled]) => { if (active) source.setTunes([...exercise, ...saved.filter((t) => !hasMelody(t.chart)), ...bundled]) })
      .catch((cause) => { if (active) setError(String(cause)) })
    return () => { active = false }
    // Loaded once; setTunes is a state setter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Stop the band (an infinite line stops going on); the next Play starts over. */
  function stop() {
    pauseBand()
    forgetPause()
  }

  /** Pause the band where it is (an infinite line waits): the page stays, and Play goes on from there. */
  function pauseBand() {
    holdPause()
    endless.stop()
    playerRef.current?.stop()
    setPlaying(false)
  }

  /**
   * Arrange the band again and go on from `from` (MIDI time), the page kept: the song, or the
   * infinite line's sheet on the stand, after which the line goes on (a new style while playing,
   * or Play after a pause).
   */
  function goOnFrom(from: number, nextStyle = styleId, nextPattern = patternId, nextChoruses = choruses) {
    if (!chords) return
    if (mode !== 'infinite') return void startPlayback(chords, nextStyle, nextPattern, transpose, nextChoruses, from)
    // The sheet on the stand is arranged again; the next one is prepared again
    endless.prepare(null)
    endless.goesOn.current = true
    const countIn = endless.countIn.current
    void startPrepared({ ...prepare(chords, nextStyle, nextPattern, 0, 1, { countIn }), line: lineRef.current ?? undefined, countIn },
      from).then(() => { if (lineRef.current) prepareAfter(lineRef.current, nextStyle, nextPattern) })
  }

  /** Stop and wipe the page (another song or line goes on the stand). */
  function clearStand() {
    stop()
    setKeys([])
    setTimeline(null)
    setBeat(0)
  }

  /** Start a new infinite line of progressions. */
  const startInfinite = async () => {
    stop()
    try {
      const prepared = nextChunk(null, true)
      if (!prepared?.line) return
      lineRef.current = prepared.line
      setLine(prepared.line)
      setTranspose(0)
      endless.goesOn.current = true
      await startPrepared(prepared)
      prepareAfter(prepared.line)
    } catch (cause) {
      setError(String(cause))
    }
  }

  /**
   * Change what the band plays: a new style, piano pattern or number of choruses goes on from where
   * the band is (the page stays); a new key starts the song again.
   */
  function changeArrangement(nextStyle: string, nextPattern: string | null, nextTranspose: number, nextChoruses = choruses) {
    band.set({ styleId: nextStyle, patternId: nextPattern, transpose: nextTranspose, choruses: nextChoruses })
    const player = playerRef.current
    // A new number of choruses goes on too, as a new style does
    const soundOnly = nextTranspose === transpose
    if (!soundOnly && !playing) forgetPause() // a paused band starts a changed sheet from its beginning
    if (!playing || !chords || !player) return
    if (soundOnly) goOnFrom(player.position, nextStyle, nextPattern, nextChoruses)
    else if (mode === 'infinite') void startInfinite()
    else void startPlayback(chords, nextStyle, nextPattern, nextTranspose, nextChoruses)
  }

  /**
   * Change the Practice settings (loop, keys, speed up) or the substitutions (songs only): a new
   * loop starts the song over, the rest goes on from where the band is, the page kept.
   */
  const changePractice = (next: PracticeSettings) => {
    const player = playerRef.current
    const goOn = (changed: PracticeSettings, count: number, from: number) => {
      band.set({ practice: changed, choruses: count })
      void startPlayback(chords!, styleId, patternId, transpose, count, from, changed)
    }
    applyPracticeChange(practice, next, choruses, playing && !!chords && !!player && mode !== 'infinite', {
      restart: (changed, count) => goOn(changed, count, 0),
      goOn: (changed, count) => goOn(changed, count, player!.position),
      keep: (changed, count) => band.set({ practice: changed, choruses: count }),
    })
  }

  /** Set the Practice loop to some bars, picked on the sheet (tap its first bar, then its last). */
  const loopPicking = useLoopPicking((loop: [number, number]) => changePractice({ ...practice, loop }))

  /** Choose the key for this song and the next ones. */
  const chooseKey = (choice: KeyChoice) => {
    setKeyChoice(choice)
    if (tune) changeArrangement(styleId, patternId, transposeFor(choice, tune.chart))
  }

  // The keys of this chorus written out, and the chart with them as its melody. A held key grows
  // with the band, a sixteenth at a time (the sheet is drawn again only when it changes)
  const held = keys.some((key) => key.end === null)
  const now = held ? Math.floor(beat * 4) / 4 : 0
  // A lesson song's scale ideas, under the sheet; its key passages also set the key's scales of the colours
  const scaleMap = mode === 'infinite' ? undefined : scaleMapFor(tune?.chart.title)
  // An infinite line takes the key of each progression in turn
  const keysOfBars = useMemo(() => !chords ? [] : mode === 'infinite' && line && bank ? lineKeys(line, bank.progressions) :
    keysWithPassages(barKeyCentres(chords), scaleMap), [chords, scaleMap, mode, line, bank])
  // The chords as the band plays them: without the song's melody (the band does not play it, so
  // no substitution is held back for it), with the Substitutions menu's
  const bandChart = useMemo(() => chords && withoutMelody(chords), [chords])
  // An infinite line plays no substitutions (the menu is for songs)
  const subs = mode === 'infinite' ? undefined : practice.subs
  const keyPlan = useMemo(() => ({ subs }), [subs])
  // The chord helper (tap a bar): its chords and the bar's key, with a lesson map's key passages
  const chordHelper = useChordHelper({ chart: bandChart, transpose: shownTranspose, keys: keysOfBars, keyPlan, chorus,
    sounding: position && position.measure >= 0 ? { measure: position.measure, beatInBar: beat - position.start } : null })
  const hear = useHear(playerRef, readiness.kind === 'ready')
  // Lesson scales only: a lesson song's scale map, or the key's scale of a lesson's exercise
  const [check, setCheck] = useStoredSettings(CHECK_KEY, { suggestedOnly: true }, (value) => typeof (value as { suggestedOnly?: unknown })?.suggestedOnly === 'boolean')
  const exercise = tune?.id === 'lesson-exercise' && mode !== 'infinite'
  const suggestable = !!scaleMap || exercise
  const suggest = useMemo<Suggest | undefined>(() => {
    if (!check.suggestedOnly) return undefined
    if (scaleMap) {
      const mapKey = (scaleMap.tonic + shownTranspose + 12) % 12
      return (measure, chord, next) => mapSuggestion(scaleMap, mapKey, measure, chord, next)
    }
    return exercise ? (_measure, _chord, _next, key) => (key ? keyScaleNotes(key) : null) : undefined
  }, [check.suggestedOnly, scaleMap, shownTranspose, exercise])
  const written = useMemo(() => (timeline ? writeLine(keys, timeline, chorus, shownTranspose, style.swing, now, keysOfBars, suggest) : null),
    [keys, timeline, chorus, shownTranspose, style.swing, now, keysOfBars, suggest])
  const sheet = useMemo(() => (bandChart ? { ...substituteChart(bandChart, subs, chorus), melody: { notes: written?.notes ?? [] } } : null),
    [bandChart, subs, chorus, written])
  const noteClasses = useMemo(() => Object.fromEntries((written?.colors ?? []).map((color, index) => [index, `tone-note-${color}`])),
    [written])
  useChorusTones(written?.counts, chorus, playing)

  const keyPc = chords ? (chords.key + shownTranspose + 12) % 12 : 0
  const positionLabel = !chords ? 'Choose a song or start an infinite line' :
    playing && timeline && beat < timeline.countIn ? 'Count-in' :
      position ? barReadout(position.measure, chords.bars.length) : chords.title
  const patterns = patternsForStyle(styleId).length ? patternsForStyle(styleId) : PIANO_PATTERNS

  return (
    <div className="app sightreading">
      <header className="topbar">
        <Wordmark>Free Improvisation</Wordmark>
        <span className="topbar-spacer" />
        <SongTools tune={mode === 'infinite' ? null : tune} lead={false} />
        <DisplayMenu autoScroll />
        <MidiButton keyboard={keyboard} delayCheck />
        <SongsToggle source={source} />
      </header>

      <SongWorkspace source={source} modes={SOURCES} label="Where the chords come from" tunes={source.tunes} catalog>
        <ExerciseStatus error={error} readiness={readiness} keyboard={keyboard} />
        {source.shown === 'random' && <RandomSongPicker catalog={catalog} onChoose={(id) => void source.openRandomSong(id)} />}
        {source.shown === 'infinite' && <div className="sight-picker">
          <button className="button button-primary" onClick={() => void startInfinite()}
            disabled={!bank || readiness.kind !== 'ready'}>New infinite line</button>
        </div>}
        {sheet && <>
          <LeadSheet chart={sheet} style={style} transpose={shownTranspose}
            activeMeasure={position && position.measure >= 0 ? position.measure : null}
            beatInBar={position ? beat - position.start : 0} barBeats={position?.beats ?? 4} autoScroll={playing}
            range={loopPicking.firstBar !== null ? [loopPicking.firstBar, loopPicking.firstBar] : mode === 'infinite' ? null : practice.loop}
            noteClasses={noteClasses} onBarClick={loopPicking.picking ? loopPicking.chooseBar : chordHelper.open} fixedBars previewNotes={false}
            preview={mode === 'infinite' ? null : nextChorusPreview(practice, choruses, playing, chorus, transpose)}
            showForm={mode !== 'infinite'} onSection={(loop) => changePractice({ ...practice, loop })} />
          <ToneColorsLine tones={written?.counts ?? { chord: 0, color: 0, approach: 0, outside: 0 }} />
          {suggestable && <label className="check impro-check">
            <input type="checkbox" checked={check.suggestedOnly} onChange={(event) => setCheck({ suggestedOnly: event.target.checked })} />
            Lesson scales only: a note turns green only when it is in the {scaleMap ? 'scales suggested below for that chord' : "key's scale"} (off: every colour tone counts)
          </label>}
          {scaleMap && <SongScaleIdeas map={scaleMap} mapKey={(scaleMap.tonic + shownTranspose + 12) % 12}
            bar={playing && position && position.measure >= 0 ? position.measure : null} />}
          <p className="sight-hint">{HINT}</p>
          <p className="sight-hint tone-legend">
            {TONE_COLORS.map((kind) => <span key={kind.id}><strong className={`tone-${kind.id}`}>{kind.label}</strong>: {kind.help}</span>)}
          </p>
        </>}
        {lessonSong.missing && <p className="sight-hint">The lesson's song, {lessonSong.missing}, is not in the app yet: choose another one, or import it.</p>}
        {!chords && mode === 'pick' && <p className="sight-hint">Choose a song (the shipped lead sheets, the ChoCo catalog, or your own imported charts), press play and improvise: every key you play is written out over the chords.</p>}
        <HeldNotes held={keyboard.held} keyPc={keyPc} />
      </SongWorkspace>
      <ChordHelperPanel helper={chordHelper} onHear={hear} />

      {chords && <Transport readiness={readiness} playing={playing}
        onToggle={() => playing ? pauseBand() : pausedAt !== null ? goOnFrom(pausedAt)
          : mode === 'infinite' ? void startInfinite() : void startPlayback(chords)}
        paused={pausedAt !== null} onRestart={() => mode === 'infinite' ? void startInfinite() : void startPlayback(chords)}
        position={positionLabel} styleId={styleId}
        onStyle={(id) => { band.styleTempo(id, playing || pausedAt !== null); changeArrangement(id, defaultPatternForStyle(id), transpose) }}
        pianoPatternId={patternId} pianoPatterns={patterns}
        onPianoPattern={(id) => changeArrangement(styleId, id, transpose)}
        keyPc={keyPc} onKey={(pc) => chooseKey(pc)}
        keyControl={<KeyChoiceControl choice={keyChoice} onChoose={chooseKey} sourceKey={tune?.chart.key ?? null}
          currentKey={keyPc} fixed={mode === 'infinite' ? 'Changes with the progression' : undefined} />}
        bpm={bpm} bpmRange={BPM_RANGE} onBpm={setBpm}
        choruses={mode === 'infinite' ? 1 : choruses} maxChoruses={mode === 'infinite' ? 1 : 24}
        onChoruses={(count) => changeArrangement(styleId, patternId, transpose, count)}>
        {mode !== 'infinite' && <Recordings recordings={recordings} canRecord={!!chords && readiness.kind === 'ready'} />}
        <ChordHelperButton helper={chordHelper} />
        <Practice chart={chords} settings={practice} onChange={changePractice} onPickLoop={loopPicking.start} endless={mode === 'infinite'} />
        {mode !== 'infinite' && <Substitutions practice={practice} onChange={changePractice} />}
        <Mixer {...mixer(style.comp.program)} />
      </Transport>}
      <ImportDialog open={source.importOpen} onClose={() => source.setImportOpen(false)} sources={CHORD_SOURCES}
        onImported={(added) => source.imported(added)} />
    </div>
  )
}

/**
 * Count each chorus's notes for the home screen's statistics when the band moves on or stops:
 * how many sat inside the harmony (chord, colour and approach tones) of all played.
 */
function useChorusTones(counts: ToneCounts | undefined, chorus: number, playing: boolean): void {
  const last = useRef<{ counts: ToneCounts | undefined; chorus: number; playing: boolean }>({ counts, chorus, playing })
  useEffect(() => {
    const before = last.current
    if (before.counts && before.playing && (!playing || chorus !== before.chorus)) countTones(before.counts)
    last.current = { counts, chorus, playing }
  }, [counts, chorus, playing])
}
