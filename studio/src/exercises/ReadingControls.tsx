// The controls shared by the melody reading screens: how notes are judged (in the Scoring button
// of the bottom bar), the sheet with its score line, and the MIDI keyboard button.

import { useReadAhead } from './readAhead'
import { Popover } from '../ui/Popover'
import { openPopover } from '../ui/openPopover'
import { setKeyboardSound, useKeyboardSound } from '../audio/keyboardSound'
import { disconnectMidi } from '../audio/midiConnection'
import type { useMidiKeyboard } from '../audio/useMidiKeyboard'
import type { Bar } from '../engine/timeline'
import type { Chart } from '../music/chart'
import type { StyleDefinition } from '../styles/types'
import { LeadSheet } from '../ui/LeadSheet'
import type { useLoopPicking } from '../ui/useLoopPicking'
import { accuracy, averageOffsetMs, CHECK_MODES, checksChords, checksMelody, type CheckMode, type NoteResult, type Strictness } from './melodyReading'
import { checkMode, leftHandStage, type ReadingSettings } from './useMelodyJudging'
import { LEFT_HAND_STAGES, type LeftHandStage } from './sightReading'
import type { ReadingScore } from './readingText'
import { TONE_COLORS, type ToneCounts } from './toneColors'
import type { BarMistakes } from './barMistakes'
import { MistakeStrip } from '../ui/MistakeStrip'
import { useDisplay } from '../ui/display'

/** The controls of how notes are judged: what is checked (and the left hand's stage), timing window, any octave. */
export function ReadingControls({ settings, onChange }: {
  settings: ReadingSettings
  onChange: (change: Partial<ReadingSettings>) => void
}) {
  return (
    <>
      <label className="control"><span className="label">Check</span>
        <select className="select" value={checkMode(settings)}
          onChange={(event) => onChange({ check: event.target.value as CheckMode })}>
          {CHECK_MODES.map((mode) => <option key={mode.id} value={mode.id}>{mode.text}</option>)}
        </select>
      </label>
      {checksChords(checkMode(settings)) && (
        <label className="control" title="What each chord wants from your left hand: the stages of learning a song's left hand">
          <span className="label">Left hand</span>
          <select className="select" value={leftHandStage(settings)}
            onChange={(event) => onChange({ leftHand: event.target.value as LeftHandStage })}>
            {LEFT_HAND_STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.text}</option>)}
          </select>
        </label>
      )}
      <label className="control"><span className="label">Timing</span>
        <select className="select" value={settings.strictness}
          onChange={(event) => onChange({ strictness: event.target.value as Strictness })}>
          <option value="easy">Easy (within 0.4 beat)</option>
          <option value="normal">Normal (within 1/4 beat)</option>
          <option value="strict">Strict (within 1/8 beat)</option>
        </select>
      </label>
      <button className="chip" aria-pressed={settings.anyOctave} onClick={() => onChange({ anyOctave: !settings.anyOctave })}
        title="Count a note played in another octave than written">
        Any octave: {settings.anyOctave ? 'On' : 'Off'}
      </button>
    </>
  )
}

/**
 * The Scoring button of the bottom bar, next to Practice and Mixer: what is checked (melody,
 * chords or both) and how (timing window, any octave). It keeps the page for the sheet, which
 * matters most on phones held sideways.
 */
export function ReadingPopover({ settings, onChange }: {
  settings: ReadingSettings
  onChange: (change: Partial<ReadingSettings>) => void
}) {
  // A dot on the button when a setting differs from the usual one
  const active = settings.strictness !== 'normal' || !settings.anyOctave || checkMode(settings) !== 'melody' ||
    leftHandStage(settings) !== 'chord'
  return (
    <Popover id="reading" className="reading" active={active} title="What is scored (melody, chords or both) and how: timing window, any octave" label={
      <>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M6 12.5V3l7-1.5V11" />
          <circle cx="4.5" cy="12.5" r="1.8" />
          <circle cx="11.5" cy="11" r="1.8" />
        </svg>
        Scoring
      </>
    }>
      {() => (
        <div className="practice-panel reading-panel">
          <ReadingControls settings={settings} onChange={onChange} />
        </div>
      )}
    </Popover>
  )
}

/**
 * The running score: for the melody, right, wrong and missed notes, extra keys, the percentage
 * and the average timing; for the chords, those played and missed.
 */
export function MelodyScoreLine({ reading, bpm }: { reading: ReadingScore; bpm: number }) {
  const { checking, score, total, chordScore, chordTotal } = reading
  const percent = accuracy(score)
  const offset = averageOffsetMs(score, bpm)
  const judged = score.correct + score.wrong + score.missed
  const chordsJudged = chordScore.correct + chordScore.missed
  return (
    <p className="melody-score" role="status" aria-label="Score">
      {reading.waiting && <span className="score-waiting">Waiting for you: play the {checksMelody(checking) ? 'note' : 'chord'} due</span>}
      {checksMelody(checking) && <>
        <span><strong className="score-correct">{score.correct}</strong> right</span>
        <span><strong className="score-wrong">{score.wrong}</strong> wrong note</span>
        <span><strong className="score-missed">{score.missed}</strong> missed</span>
        <span><strong>{score.extra}</strong> extra keys</span>
        {percent !== null && <span><strong>{percent} %</strong> of {judged}{total ? ` / ${total}` : ''} notes</span>}
        {offset !== null && <span>timing <strong>{offset > 0 ? `${offset} ms late` : offset < 0 ? `${-offset} ms early` : 'on time'}</strong> on average</span>}
      </>}
      {checksChords(checking) && <>
        <span><strong className="score-correct">{chordScore.correct}</strong> chords played</span>
        <span><strong className="score-missed">{chordScore.missed}</strong> chords missed</span>
        {chordsJudged > 0 && <span><strong>{Math.round((chordScore.correct / chordsJudged) * 100)} %</strong> of {chordsJudged}{chordTotal ? ` / ${chordTotal}` : ''} chords</span>}
      </>}
    </p>
  )
}

/**
 * Free Improvisation: how many notes landed on each kind of note, with their share.
 *
 *   12 chord tones 50 %  6 colour tones 25 %  5 approach tones 21 %  1 outside 4 %
 */
export function ToneColorsLine({ tones }: { tones: ToneCounts }) {
  const played = TONE_COLORS.reduce((sum, kind) => sum + tones[kind.id], 0)
  return (
    <p className="melody-score" role="status" aria-label="Note colours">
      {TONE_COLORS.map((kind) => (
        <span key={kind.id} title={kind.help}>
          <strong className={`tone-${kind.id}`}>{tones[kind.id]}</strong> {kind.label}
          {played > 0 && <> {Math.round((tones[kind.id] / played) * 100)} %</>}
        </span>
      ))}
    </p>
  )
}

/**
 * The MIDI keyboard button of the top bar: Connect; once connected (or looking for a keyboard), the
 * keyboard's name as a menu (like the Mixer's Melody button): Delay check (it opens the Mixer, on
 * screens that have one), whether the app plays the keys' sound too, and Disconnect.
 */
export function MidiButton({ keyboard, delayCheck = false }: { keyboard: ReturnType<typeof useMidiKeyboard>; delayCheck?: boolean }) {
  if (!keyboard.connected) {
    return (
      <button className="topbar-button" onClick={() => void keyboard.connect()} aria-label="Connect MIDI keyboard">
        <span className="topbar-verb">Connect </span>MIDI<span className="topbar-long"> keyboard</span>
      </button>
    )
  }
  const name = keyboard.devices.length ? keyboard.devices.join(', ')
    : keyboard.notFound ? <><span className="topbar-long">MIDI </span>Keyboard not found</>
      : <>Waiting for<span className="topbar-long"> MIDI</span> keyboard</>
  return (
    <Popover id="midi-keyboard" className="share midi-menu" label={<>{name} <span aria-hidden="true">▾</span></>} title="MIDI keyboard">
      {(close) => <MidiMenu delayCheck={delayCheck} close={close} />}
    </Popover>
  )
}

/** The MIDI keyboard menu's items: Delay check, the app playing the keys' sound, Disconnect. */
function MidiMenu({ delayCheck, close }: { delayCheck: boolean; close: () => void }) {
  const sound = useKeyboardSound()
  return (
    <div className="share-panel">
      {delayCheck && (
        <button className="share-option" onClick={() => { close(); openPopover('mixer') }}>
          <span className="share-name">Delay check</span>
          <span className="share-desc">Opens the Mixer, where Delay check measures the whole delay, the app's sound reaching you plus your MIDI keys reaching the app, and sets the Sync to make up for it.</span>
        </button>
      )}
      <button className="share-option" aria-pressed={sound.on} onClick={() => setKeyboardSound({ on: !sound.on })}>
        <span className="share-name">Play MIDI keys sound through the app: {sound.on ? 'On' : 'Off'}</span>
        <span className="share-desc">Turn this on only if your MIDI keyboard has no speaker or is muted, and you want to hear
          its sound through this device.</span>
      </button>
      <button className="share-option" onClick={() => { close(); void disconnectMidi() }}>
        <span className="share-name">Disconnect</span>
        <span className="share-desc">The keyboard is no longer listened to, until Connect is pressed again.</span>
      </button>
    </div>
  )
}

/**
 * The sheet being read: the lead sheet with the bar being played and the judged notes and chords, a loop
 * being picked on it, then the score line and how to play (`hint`).
 */
export function ReadingSheet({ chart, style, transpose, position, beat, playing, loopPicking, loop, feedback, chordFeedback, reading, bpm, hint, mistakes, preview = null, onSection }: {
  chart: Chart
  style: StyleDefinition
  transpose: number
  position: Bar | null // the bar sounding now
  beat: number
  playing: boolean
  loopPicking: ReturnType<typeof useLoopPicking>
  loop: [number, number] | null // the Practice loop
  feedback: Record<string, NoteResult>
  chordFeedback: Record<string, 'correct' | 'missed'>
  reading: ReadingScore
  bpm: number
  hint: string
  // The mistakes per bar and how to loop the hardest ones: the strip over the sheet (Display > Mistakes per bar)
  mistakes?: { bars: BarMistakes; onLoop: (loop: [number, number]) => void }
  preview?: number | null // the next chorus's first bar, in its transposition, shown faded after the last bar
  onSection?: (loop: [number, number] | null) => void // the form strip loops a section (none: an endless line, no strip)
}) {
  const first = loopPicking.firstBar
  const [readAhead] = useReadAhead()
  const showMistakes = useDisplay().mistakeStrip && !!mistakes
  return (
    <>
      {showMistakes && <MistakeStrip barCount={chart.bars.length} mistakes={mistakes.bars} onLoop={mistakes.onLoop} />}
      <LeadSheet chart={chart} style={style} transpose={transpose}
        activeMeasure={position && position.measure >= 0 ? position.measure : null}
        beatInBar={position ? beat - position.start : 0} barBeats={position?.beats ?? 4}
        range={first !== null ? [first, first] : loop}
        onBarClick={loopPicking.picking ? loopPicking.chooseBar : undefined} autoScroll={playing}
        noteFeedback={feedback} chordFeedback={chordFeedback} preview={preview} readAhead={readAhead}
        onSection={onSection} showForm={!!onSection} />
      <MelodyScoreLine reading={reading} bpm={bpm} />
      <p className="sight-hint">{hint}</p>
    </>
  )
}
