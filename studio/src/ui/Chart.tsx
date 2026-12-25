import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { barMeters, ROW_CELLS, tuplets, type Chart as ChartData, type ChartBar, type TimeSignature } from '../music/chart'
import { chordLabel, keyPrefersFlats, parseChord, prettyNoteName, transposeChord, type Chord } from '../music/chords'
import type { StyleDefinition } from '../styles/types'
import { ChordSymbol, type ChordNotation } from './ChordSymbol'
import { FOLLOW_STEPS, stepEnd } from './followSteps'
import { Highlight } from './Highlight'
import { sheetScaleStyle, useDisplay } from './display'
import { keyChange } from '../music/roman'
import { useFitChords } from './fitChords'
import { useAutoScroll } from './useAutoScroll'
import { useTwoBarRows } from './useNarrowScreen'
import { readAheadEnd, type ReadAhead } from '../exercises/readAhead'
import { FormStrip } from './FormStrip'

// SMuFL glyphs from Petaluma Text
const GLYPH = { repeatLeft: '', repeatRight: '', segno: '', coda: '', fermata: '', repeatBar: '\uE500' }

interface ChartProps {
  chart: ChartData
  style: StyleDefinition
  transpose: number
  activeMeasure: number | null
  beatInBar: number
  barBeats: number
  bpm?: number // the band's tempo: the highlighter glides between the steps of a beat (Highlight.tsx)
  range?: [number, number] | null // looped bars
  selectedBar?: number | null // the bar being edited
  onBarClick?: (index: number, chordIndex: number) => void // chordIndex: the written chord clicked (0 by keyboard)
  startAt?: string | null // the chord the band will start from, as "bar:chord"
  header?: ReactNode // replaces the title block, e.g. with inputs in the editor
  concealHidden?: boolean // draw chords marked hidden as one blank per bar (exercises)
  concealOtherChords?: boolean // leave non-answer chords empty while preserving the bar layout
  chordFeedback?: Record<string, 'correct' | 'missed'> // written bar:chord index
  romanNumerals?: boolean // false where Roman numerals would give an answer away (default true)
  autoScroll?: boolean // keep the playing bar near the middle of the screen (player and sightreader)
  preview?: number | null // the next chorus's first bar, in this transposition, drawn faded after the last bar
  readAhead?: ReadAhead // Practice > Read ahead: hide the chords reached on the row, up to a beat, two beats, the bar line or the next bar line
  onSection?: (loop: [number, number] | null) => void // the form strip loops a section (Practice > Loop), or plays the whole song again
  showForm?: boolean // false: no form strip (an endless line has no form)
}

interface PlacedBar {
  index: number
  bar: ChartBar
  column: number
  // keyPc: the key in force where the chord starts (catalog charts carry key changes, ChartBar.keys)
  chords: { chord: Chord | null; symbol: string | null; beats: number; hidden: boolean; index: number; keyPc: number; substitute: boolean }[]
  closesRow: boolean
  repeats: boolean // the bar has the same chords, with the same lengths, as the bar before
}

/** Tell whether a bar repeats the bar before it exactly (same chords and lengths, nothing hidden). */
function repeatsBar(bar: ChartBar, previous: ChartBar | undefined): boolean {
  if (!previous || previous.spacer || bar.spacer || !bar.chords.length) return false
  if (bar.chords.length !== previous.chords.length || [...bar.chords, ...previous.chords].some((c) => c.hidden)) return false
  return bar.chords.every((c, i) => c.symbol === previous.chords[i].symbol && Math.abs(c.beats - previous.chords[i].beats) < 1e-6)
}

/**
 * Lay out bars in rows of `rowCells` cells and merge concealed chord runs without changing playback data.
 * A chart row wider than `rowCells` (on phones, half a row) continues on the next row.
 */
function rows(chart: ChartData, transpose: number, conceal: boolean, concealOtherChords: boolean,
  rowCells = ROW_CELLS): PlacedBar[][] {
  const out: PlacedBar[][] = []
  let row: PlacedBar[] = []
  let column = 0
  // Charts without row information get four bars to a row
  const hasRows = chart.bars.some((b) => b.rowStart)
  let keyPc = (chart.key + transpose + 12) % 12
  chart.bars.forEach((bar, index) => {
    // Key changes of the bar, in order; an older chart has only its "Key: ..." comment (a change at the downbeat)
    const changes = bar.keys ?? (keyChange(bar.comment) !== null ? [{ beats: 0, key: keyChange(bar.comment)! }] : [])
    // The key in force at a beat of the chart
    const keyAt = (beat: number) => {
      for (const change of changes) if (change.beats <= beat + 1e-6) keyPc = (change.key + transpose + 12) % 12
      return keyPc
    }
    let at = 0 // beats into the bar where the next chord starts
    const startsRow = hasRows ? Boolean(bar.rowStart) : index % 4 === 0
    if (row.length && (startsRow || column + Math.min(bar.cells, rowCells) > rowCells)) {
      out.push(row)
      row = []
      column = 0
    }
    const chords: PlacedBar['chords'] = []
    for (const [chordIndex, { symbol, beats, hidden, written }] of bar.chords.entries()) {
      const chordKey = keyAt(at)
      at += beats
      const last = chords.at(-1)
      // Concealed neighbours become one blank, so the number of hidden chords isn't given away
      if ((conceal && hidden && last?.hidden) || (concealOtherChords && !hidden && last && !last.hidden)) {
        last.beats += beats
        continue
      }
      const parsed = symbol ? parseChord(symbol) : null
      chords.push({ symbol, beats, hidden: !!hidden, chord: parsed ? transposeChord(parsed, transpose) : null, index: chordIndex, keyPc: chordKey,
        substitute: written !== undefined })
    }
    keyAt(Infinity) // a change after the last chord applies from the next bar
    row.push({ index, bar, column, chords, closesRow: false, repeats: repeatsBar(bar, chart.bars[index - 1]) })
    column += Math.min(bar.cells, rowCells)
  })
  if (row.length) out.push(row)
  for (const r of out) r[r.length - 1].closesRow = true
  return out
}

// A time signature written as two stacked numbers
function TimeSig({ time }: { time: TimeSignature }) {
  return (
    <span className="timesig" aria-label={`${time[0]}/${time[1]} time`}>
      <span>{time[0]}</span>
      <span>{time[1]}</span>
    </span>
  )
}

interface BarProps {
  rowCells: number // cells in a row: 16, or 8 on phones
  conceal: boolean
  concealOtherChords: boolean
  placed: PlacedBar
  prev: PlacedBar | undefined
  keyPc: number
  active: boolean
  progress: number // where the highlighter is (or, with stepTime, gets to by the end of this step)
  stepTime?: number // seconds of a step when the highlighter glides (the players); else it is drawn where it is
  showTime: TimeSignature | null
  inRange: boolean
  selected: boolean
  onClick?: (index: number, chordIndex: number) => void
  startChord: number | null // the written chord of this bar the band will start from
  chordFeedback?: Record<string, 'correct' | 'missed'>
  notation: ChordNotation & { repeatSign: boolean }
  preview: boolean // the next chorus's first bar, a faded look ahead (never clicked)
  covered: number // read ahead: the chords starting before this many beats of the bar are hidden (0: none)
}

/**
 * The written chord a click in a bar landed on: the chord symbol under the pointer (the bar's
 * chord cells, in order), or the first chord for a click elsewhere in the bar (a % sign, a margin).
 */
function clickedChord(target: EventTarget, bar: Element, chords: PlacedBar['chords']): number {
  const hit = target instanceof Element ? target.closest('.chord') : null
  const cells = [...bar.querySelectorAll(':scope > .chord')]
  const at = hit ? cells.indexOf(hit) : -1
  return at >= 0 && chords[at] ? chords[at].index : 0
}

/** Render one chart bar, leaving context chords empty when the exercise requests it. */
function Bar({ rowCells, conceal, concealOtherChords, placed, prev, keyPc, active, progress, stepTime, showTime, inRange, selected, onClick, startChord,
  chordFeedback, notation, preview, covered }: BarProps) {
  const { bar, chords, column, closesRow, index } = placed
  // Where each chord starts in the bar, for the read-ahead cover
  const starts = chords.map((_, j) => chords.slice(0, j).reduce((sum, c) => sum + c.beats, 0))
  const hiddenByCover = (j: number) => starts[j] < covered - 1e-6
  // The chords of the bar, in the notation chosen in the Display menu (Roman numerals of the local key)
  const symbolNotation = (chordKey: number): ChordNotation =>
    ({ minor: notation.minor, romanKey: notation.romanKey === null ? null : chordKey })
  // A repeated bar is drawn as % unless an exercise hides chords or marks them right or wrong
  const asRepeat = notation.repeatSign && placed.repeats && !conceal && !concealOtherChords &&
    !chords.some((c) => chordFeedback?.[`${index}:${c.index}`])
  const classes = ['bar']
  if (bar.spacer) classes.push('bar-spacer')
  // The previous bar already drew a special closing barline on this edge
  if (bar.repeatStart) classes.push('bar-repeat-start')
  else if (prev && (prev.bar.barline || prev.bar.repeatEnd)) classes.push('bar-no-left')
  if (bar.repeatEnd) classes.push('bar-repeat-end')
  else if (bar.barline) classes.push(`bar-${bar.barline}`)
  else if (closesRow && !bar.spacer) classes.push('bar-close')
  // A time signature at the start of a line is drawn before the barline, in the margin, so it leaves
  // the bar's room to the chords; inside a line it takes room at the start of the bar
  if (showTime) classes.push(column === 0 ? 'bar-time-before' : 'bar-with-time')
  if (chords.length > 2) classes.push('bar-dense')
  else if (chords.length === 2 && bar.cells <= 4) classes.push('bar-pair')
  if (inRange) classes.push('bar-in-range')
  if (selected) classes.push('bar-selected')
  if (preview) classes.push('bar-preview')
  if (covered > 0) classes.push('bar-read-covered')
  if (onClick && !bar.spacer && !preview) classes.push('bar-clickable')
  const interactive = onClick && !bar.spacer && !preview

  const style: CSSProperties = {
    gridColumn: `${column + 1} / span ${Math.min(bar.cells, rowCells)}`,
    gridTemplateColumns: chords.map((c) => `${c.beats}fr`).join(' ') || '1fr',
  }
  // Chords lasting a tuplet (three in the time of four beats...) get a bracket with its count over
  // them; the bracket shares their grid columns, so each chord is placed in its own column
  const marks = tuplets(chords.map((c) => c.beats))
  // Grid placement of a chord when the bar has tuplet marks above it
  const cell = (j: number): CSSProperties | undefined => (marks.length ? { gridColumn: j + 1, gridRow: 1 } : undefined)

  const note = [bar.comment, bar.directive, bar.repeatTimes && bar.repeatTimes > 2 ? `${bar.repeatTimes}x` : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <div
      className={classes.join(' ')}
      style={style}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Bar ${index + 1}` : undefined}
      aria-pressed={interactive ? selected : undefined}
      onClick={interactive ? (e) => onClick(index, clickedChord(e.target, e.currentTarget, chords)) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              onClick(index, 0)
            }
          : undefined
      }
    >
      {column === 0 && !bar.spacer && <span className="bar-number">{index + 1}</span>}
      {bar.section && (
        <span className="mark-section">{bar.section === 'i' ? 'Intro' : bar.section === 'v' ? 'Verse' : bar.section}</span>
      )}
      {bar.ending && <span className="mark-ending">{bar.ending}.</span>}
      {(bar.segno || bar.coda) && (
        <span className="mark-sign" aria-label={bar.segno ? 'Segno' : 'Coda'}>
          {bar.segno ? GLYPH.segno : GLYPH.coda}
        </span>
      )}
      {bar.repeatStart && (
        <span className="glyph-repeat glyph-repeat-left" aria-hidden="true">
          {GLYPH.repeatLeft}
        </span>
      )}
      {bar.repeatEnd && (
        <span className="glyph-repeat glyph-repeat-right" aria-hidden="true">
          {GLYPH.repeatRight}
        </span>
      )}
      {showTime && <TimeSig time={showTime} />}
      {active && (stepTime ? <Highlight progress={progress} stepTime={stepTime} />
        : <span className="bar-highlight" style={{ transform: `scaleX(${progress})` }} />)}
      {asRepeat && (
        <span className={`chord chord-repeat${startChord !== null ? ' chord-start' : ''}${covered > 0 ? ' chord-read-covered' : ''}`} style={{ gridColumn: '1 / -1' }} aria-label="Repeat the previous bar">
          {GLYPH.repeatBar}
        </span>
      )}
      {!asRepeat && chords.map(({ chord, symbol, hidden, index: chordIndex, keyPc: chordKey, substitute }, j) =>
        hidden && conceal ? (
          <span key={j} className="chord chord-hidden" style={cell(j)} aria-label="Hidden chords">
            ?
          </span>
        ) : !hidden && concealOtherChords ? (
          <span key={j} className="chord chord-empty" style={cell(j)} aria-hidden="true" />
        ) : chord ? (
          <ChordSymbol key={j} chord={chord} keyPc={keyPc} style={cell(j)} notation={symbolNotation(chordKey)}
            className={[hidden && 'chord-revealed', substitute && 'chord-sub', startChord === chordIndex && 'chord-start', chordFeedback?.[`${index}:${chordIndex}`] === 'correct' && 'chord-correct',
              chordFeedback?.[`${index}:${chordIndex}`] === 'missed' && 'chord-missed', hiddenByCover(j) && 'chord-read-covered'].filter(Boolean).join(' ')} />
        ) : symbol === null ? (
          <span key={j} className="chord chord-nc" style={cell(j)}>
            N.C.
          </span>
        ) : (
          <span key={j} className="chord chord-unknown" style={cell(j)} title="Unrecognized chord">
            {symbol}
          </span>
        ),
      )}
      {!asRepeat && marks.map((t) => (
        <span key={`t${t.first}`} className="tuplet" style={{ gridColumn: `${t.first + 1} / ${t.last + 2}`, gridRow: 1 }}
          aria-label={`${t.count} in the time of ${Math.round(chords.slice(t.first, t.last + 1).reduce((sum, c) => sum + c.beats, 0) * 100) / 100} beats`}>
          <span className="tuplet-count">{t.count}</span>
        </span>
      ))}
      {bar.fermata && (
        <span className="mark-fermata" aria-label="Fermata">
          {GLYPH.fermata}
        </span>
      )}
      {note && <span className="mark-text">{note}</span>}
    </div>
  )
}

/** What the form strip under a sheet's title needs: the bar playing, the Practice loop, and a way to loop a section. */
export interface SheetForm {
  activeMeasure: number | null
  loop?: [number, number] | null
  onSection?: (loop: [number, number] | null) => void
}

/** The title block of a sheet: the style, the title, the composer or the key, and the song's form (FormStrip.tsx). */
export function SheetHead({ chart, style, keyPc, form }: { chart: ChartData; style: StyleDefinition; keyPc: number; form?: SheetForm }) {
  const keyName = prettyNoteName(keyPc) + (chart.minor ? '\u2212' : '')
  return (
    <>
    <header className="sheet-head">
      <span className="sheet-meta">
        {`(${chart.sourceStyle || style.name})`}
        {/* Compound bars (6/8, 9/8, 12/8) are played straight: no swing marking when all are */}
        {style.swing > 0.5 && !barMeters(chart).every((meter) => meter.compound) && <SwingMark />}
      </span>
      <h1 className="sheet-title">{chart.title}</h1>
      <span className="sheet-meta sheet-meta-right">{chart.composer ?? `Key of ${keyName}`}</span>
    </header>
    {form && <FormStrip chart={chart} activeMeasure={form.activeMeasure} loop={form.loop} onLoop={form.onSection} />}
    </>
  )
}

/**
 * The swing marking written at the top left of a sheet whose style swings its eighths: two
 * eighth notes are played as a quarter and an eighth of a triplet.
 */
function SwingMark() {
  const label = 'Swing eighths: two eighth notes are played as a triplet quarter and eighth'
  return (
    <svg className="swing-mark" viewBox="0 0 96 34" role="img" aria-label={label}>
      <title>{label}</title>
      {/* Two eighth notes under a beam */}
      <ellipse cx="7" cy="28" rx="4.2" ry="3" transform="rotate(-20 7 28)" />
      <ellipse cx="21" cy="28" rx="4.2" ry="3" transform="rotate(-20 21 28)" />
      <path className="swing-mark-line" d="M10.6 27V9M24.6 27V9" />
      <path d="M10 8h15.2v3.4H10z" />
      {/* = */}
      <path className="swing-mark-line" d="M33 17h9M33 22h9" />
      {/* A quarter and an eighth under a triplet bracket */}
      <ellipse cx="54" cy="28" rx="4.2" ry="3" transform="rotate(-20 54 28)" />
      <ellipse cx="74" cy="28" rx="4.2" ry="3" transform="rotate(-20 74 28)" />
      <path className="swing-mark-line" d="M57.6 27V11M77.6 27V11M77.6 11c1 4 6 5 5 11" />
      <path className="swing-mark-line" d="M50 6V3h10M72 3h10v3" />
      <text x="66" y="7" textAnchor="middle">3</text>
    </svg>
  )
}

/** Render an editable or read-only chord chart with optional exercise concealment. */
/**
 * A chart with the next chorus's first bar added after its last one: the first bar played (not a
 * spacer), its chords `shift` semitones from the chart's transposition, with the key of that
 * chorus (for Roman numerals), on the last row when it fits.
 */
function withPreviewBar(chart: ChartData, shift: number): ChartData {
  const first = chart.bars.find((bar) => !bar.spacer)
  if (!first) return chart
  const key = (chart.key + shift + 120) % 12
  const flats = keyPrefersFlats(chart.minor ? (key + 3) % 12 : key)
  const chords = first.chords.map((chord) => {
    const parsed = chord.symbol ? parseChord(chord.symbol) : null
    return { beats: chord.beats, symbol: parsed ? chordLabel(transposeChord(parsed, shift), flats) : chord.symbol }
  })
  const bar: ChartBar = { chords, cells: first.cells, keys: [{ beats: 0, key, ...(chart.minor ? { minor: true } : {}) }] }
  return { ...chart, bars: [...chart.bars, bar] }
}

export function Chart(props: ChartProps) {
  const { chart: written, style, transpose, activeMeasure, beatInBar, barBeats, bpm, range, selectedBar, onBarClick, header } = props
  const [startBar, startChord] = props.startAt ? props.startAt.split(':').map(Number) : [-1, -1]
  const conceal = props.concealHidden ?? false
  const concealOtherChords = props.concealOtherChords ?? false
  const keyPc = (written.key + transpose + 12) % 12
  const display = useDisplay()
  // The next chorus's first bar after the last one (Display > Next chorus preview)
  const previewShift = display.nextChorus && props.preview !== undefined && props.preview !== null ? props.preview - transpose : null
  const chart = useMemo(() => (previewShift === null ? written : withPreviewBar(written, previewShift)), [written, previewShift])
  const notation = {
    minor: display.minor,
    romanKey: display.roman && (props.romanNumerals ?? true) ? keyPc : null, // per bar: the key in force
    repeatSign: display.repeatSign,
  }
  // On phones a chart row becomes two rows of two bars; an exercise's single line stays one line
  const narrow = useTwoBarRows()
  const rowCells = narrow && !conceal ? ROW_CELLS / 2 : ROW_CELLS
  const layout = useMemo(() => rows(chart, transpose, conceal, concealOtherChords, rowCells),
    [chart, transpose, conceal, concealOtherChords, rowCells])
  const sheetRef = useRef<HTMLElement>(null)
  const drawn = useMemo(() => [layout, keyPc, props.chordFeedback, display], [layout, keyPc, props.chordFeedback, display])
  useFitChords(sheetRef, drawn)
  useAutoScroll(sheetRef, !!props.autoScroll && display.autoScroll && props.activeMeasure !== null, `${props.activeMeasure}:${props.beatInBar}`)
  // Read ahead: the beats hidden in each bar of the playing row (and in the next bar, when the cover reaches into it)
  const coverEnd = activeMeasure === null ? null : readAheadEnd(props.readAhead ?? 'off', beatInBar, barBeats)
  const activeRow = activeMeasure === null ? -1 : layout.findIndex((row) => row.some((placed) => placed.index === activeMeasure))
  const covered = (r: number, index: number): number => {
    if (coverEnd === null || activeMeasure === null) return 0
    if (index === activeMeasure) return coverEnd
    if (index === activeMeasure + 1) return Math.max(0, coverEnd - barBeats)
    return r === activeRow && index < activeMeasure ? Infinity : 0
  }

  return (
    <article className="sheet" ref={sheetRef} aria-label={`${chart.title} chord chart`} style={sheetScaleStyle(display.sheetScale)}>
      {header ?? <SheetHead chart={written} style={style} keyPc={keyPc} form={props.showForm === false ? undefined : { activeMeasure, loop: range, onSection: props.onSection }} />}

      <div className="rows">
        {layout.map((row, r) => (
          <div className="row" key={r} style={{ '--row-cells': rowCells } as CSSProperties}>
            {row.map((placed, b) => (
              <Bar
                key={placed.index}
                rowCells={rowCells}
                conceal={conceal}
                concealOtherChords={concealOtherChords}
                placed={placed}
                prev={row[b - 1]}
                keyPc={keyPc}
                active={activeMeasure === placed.index && placed.index < written.bars.length}
                progress={Math.min(1, (bpm ? stepEnd(beatInBar) : beatInBar) / barBeats)}
                stepTime={bpm ? 60 / bpm / FOLLOW_STEPS : undefined}
                showTime={placed.index === 0 ? chart.time : placed.bar.partial ? null : (placed.bar.time ?? null)}
                inRange={!!range && placed.index >= Math.min(...range) && placed.index <= Math.max(...range)}
                selected={selectedBar === placed.index}
                onClick={onBarClick}
                startChord={startBar === placed.index ? startChord : null}
                chordFeedback={props.chordFeedback}
                notation={notation}
                preview={previewShift !== null && placed.index === written.bars.length}
                covered={covered(r, placed.index)}
              />
            ))}
          </div>
        ))}
      </div>
    </article>
  )
}
