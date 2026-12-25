// A chart with a melody, engraved as a lead sheet by abcjs (MIT, Paul Rosen and Gregory Dyke):
// the melody on a staff with the chord symbols above it. While the band plays, the bar being
// played gets the yellow highlighter of the chord chart and the note being played is coloured.
// Exercises can write some notes their own way (as slashes, or as placed) and let notes be
// written on the staff (useStaffInput).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { barMeters, type Chart as ChartData } from '../music/chart'
import { melodyToAbc, type DrawnEvent, type NoteWriting } from '../music/abc'
import type { StyleDefinition } from '../styles/types'
import { sheetScaleStyle, useDisplay } from './display'
import { SheetHead } from './Chart'
import { useAutoScroll, type ReadingRow } from './useAutoScroll'
import { boxIn, classNumber, lineOf, staffBoxes, symbolBox, union, type Box, type DrawnNote } from './engraving'
import { useTwoBarRows } from './useNarrowScreen'
import { useStaffInput, type Ghost, type StaffInput } from './useStaffInput'
import { spelledName } from '../music/staff'
import { loadAbcjs, loadedAbcjs, type Abcjs } from './abcjsLoad'
import { evenBars, MIN_SCALE } from './evenBars'
import { FOLLOW_STEPS, stepEnd } from './followSteps'
import { readAheadEnd, type ReadAhead } from '../exercises/readAhead'

interface LeadSheetProps {
  chart: ChartData
  style: StyleDefinition
  transpose: number
  activeMeasure: number | null
  beatInBar: number
  barBeats: number
  bpm?: number // the band's tempo: the highlight glides between the steps of a beat (Highlight.tsx)
  range?: [number, number] | null // looped bars
  onBarClick?: (index: number) => void
  autoScroll?: boolean
  // Results of a melody played on a keyboard, by written note (melodyReading.ts noteKey: "bar:at")
  noteFeedback?: Record<string, 'correct' | 'wrong' | 'missed'>
  // Results of the chords played, by written bar and chord in the bar ("bar:index", as Chart.tsx)
  chordFeedback?: Record<string, 'correct' | 'missed'>
  writing?: NoteWriting // how some notes are written (exercises)
  noteClasses?: Record<number, string> // a class for the drawing of some melody notes, by index
  staffInput?: StaffInput | null // notes that can be written on the staff
  zoom?: number // draw the music larger (short excerpts): the layout width is divided by it
  preview?: number | null // the first bar of the next chorus, in this transposition, drawn faded after the last bar
  fixedBars?: boolean // every bar of a line exactly the same width, however crowded (notes written as they are played)
  previewNotes?: boolean // the preview shows the bar's melody (false: its chords only, the notes being yours)
  readAhead?: ReadAhead // Practice > Read ahead: cover the music reached, up to a beat, two beats, the bar line or the next bar line
  onSection?: (loop: [number, number] | null) => void // the form strip loops a section (Practice > Loop), or plays the whole song again
  showForm?: boolean // false: no form strip (an endless line has no form)
}


const STAFF_WIDTH = 900 // abcjs layout width; the drawing then scales to the sheet's width
const FIXED_MIN_SCALE = 0.25 // fixedBars: a crowded bar may be narrowed this far to keep the widths equal
const PHONE_STAFF_WIDTH = 520
const CLICK_ABOVE = 50 // a bar can be picked from this far above its staff (its chord symbols)...
const CLICK_BELOW = 20 // ...and below it
const LOOP_GAP = 10 // the pencil line under looped bars, this far below the staff
const FEEDBACK_REACH = 0.2 // a result marks a drawn note starting this close to it, in beats
const NOTE_LEAD = 2 // the highlight reaches a note just before its head
const MARGIN_GAP = 6 // a rehearsal mark before a staff line ends this far left of it
const COVER_ABOVE = 34 // the read-ahead cover reaches this far above the staff (its chord symbols)...
const COVER_BELOW = 10 // ...and below it

/**
 * Pair the writer's notes and rests with the elements abcjs drew for them. abcjs numbers the
 * bars it draws (abcjs-mm<n>), which are the chart's bars without its spacers; inside a bar
 * notes and rests come in drawing order.
 */
function pairNotes(root: HTMLElement, events: DrawnEvent[], drawnBars: number[]): DrawnNote[] {
  const byBar = new Map<number, SVGGraphicsElement[]>()
  for (const element of root.querySelectorAll<SVGGraphicsElement>('.abcjs-note, .abcjs-rest')) {
    const bar = drawnBars[classNumber(element, 'abcjs-mm')]
    if (bar === undefined) continue
    byBar.set(bar, [...(byBar.get(bar) ?? []), element])
  }
  const used = new Map<number, number>()
  return events.flatMap((event) => {
    const index = used.get(event.bar) ?? 0
    used.set(event.bar, index + 1)
    const element = byBar.get(event.bar)?.[index]
    return element ? [{ ...event, element, line: lineOf(element) }] : []
  })
}

/** Where a bar is drawn, and whether it starts its staff line. */
interface BarBox extends Box { lineStart: boolean }

/**
 * The box of a written bar: across from the barline before it to the barline after it, over its
 * staff line. Bars are found by their notes; the barlines are the nearest ones around them.
 */
function barBox(root: HTMLElement, notes: DrawnNote[], bar: number, staffs: Map<number, Box>): BarBox | null {
  const own = notes.filter((n) => n.bar === bar)
  const area = union(own.map((n) => symbolBox(n.element, root)))
  if (!area) return null
  const line = own[0].line
  const staff = staffs.get(line)
  const bars = [...root.querySelectorAll('.abcjs-bar')].filter((b) => lineOf(b) === line).map((b) => boxIn(b, root))
  const before = bars.filter((b) => b.left + b.width <= area.left + 1).map((b) => b.left + b.width)
  // The bar line after the last symbol's start (a tie from it runs on past the bar line)
  const lastStart = Math.max(...own.map((n) => symbolBox(n.element, root).left))
  const after = bars.filter((b) => b.left > lastStart).map((b) => b.left)
  // The first bar of a staff line starts after the clef and key signature, just before its first note
  const left = before.length ? Math.max(...before) : area.left - 6
  const right = after.length ? Math.min(...after) : area.left + area.width
  const top = staff ? staff.top : area.top
  const height = staff ? staff.height : area.height
  return { left, top, width: right - left, height, lineStart: !before.length }
}

/** A point of a bar's highlight: at a time of the bar (quarter notes), the highlight reaches x. */
interface Anchor { at: number; x: number }

interface Boxes {
  bars: Map<number, BarBox> // by written bar
  anchors: Map<number, Anchor[]> // by written bar, in time order
  sections: { text: string; left: number; top: number; margin: boolean }[]
}
const NO_BOXES: Boxes = { bars: new Map(), anchors: new Map(), sections: [] }


/**
 * Where the highlight of a bar is at each note: abcjs spaces notes by their kind, not their
 * length (a run of sixteenths takes more room than a half note), so the highlight runs from
 * note to note, reaching each one as it sounds, instead of sweeping the bar at a steady speed.
 */
function barAnchors(root: HTMLElement, notes: DrawnNote[], bar: number, box: Box, beats: number): Anchor[] {
  const anchors: Anchor[] = [{ at: 0, x: box.left }]
  for (const note of notes) {
    if (note.bar !== bar || note.at <= 1e-6) continue // a note on the downbeat: begin at the bar line
    const x = Math.max(symbolBox(note.element, root).left - NOTE_LEAD, anchors[anchors.length - 1].x)
    anchors.push({ at: note.at, x })
  }
  anchors.push({ at: beats, x: Math.max(box.left + box.width, anchors[anchors.length - 1].x) })
  return anchors
}

/** The highlight's right edge at a time of the bar, between the anchors around it. */
function anchorX(anchors: Anchor[], at: number): number {
  const next = anchors.findIndex((a) => a.at > at)
  if (next <= 0) return anchors[next === 0 ? 0 : anchors.length - 1].x
  const a = anchors[next - 1]
  const b = anchors[next]
  return a.x + ((b.x - a.x) * (at - a.at)) / (b.at - a.at)
}

/** A rectangle of the read-ahead cover, in the score's coordinates. */
interface Cover { left: number; top: number; width: number; height: number }

/**
 * The read-ahead cover (Practice > Read ahead): over the staff line playing, from its start to the
 * point `end` beats into the playing bar (past its length, into the next bar, which may start the
 * next line). Each piece runs from a bar's left edge, or the line's, to where the music reaches.
 */
function readAheadCovers(notes: readonly DrawnNote[], boxes: Boxes, active: number, end: number, barBeats: number): Cover[] {
  const lineOfBar = new Map<number, number>()
  for (const note of notes) if (!lineOfBar.has(note.bar)) lineOfBar.set(note.bar, note.line)
  const line = lineOfBar.get(active)
  const piece = (bar: number, at: number | null): Cover | null => {
    const box = boxes.bars.get(bar)
    const anchors = boxes.anchors.get(bar)
    if (!box || !anchors) return null
    const right = at === null ? box.left + box.width : anchorX(anchors, at)
    return right > box.left ? { left: box.left, top: box.top - COVER_ABOVE, width: right - box.left, height: box.height + COVER_ABOVE + COVER_BELOW } : null
  }
  const covers: (Cover | null)[] = []
  for (const [bar, barLine] of lineOfBar) if (barLine === line && bar < active) covers.push(piece(bar, null))
  covers.push(piece(active, Math.min(end, barBeats)))
  if (end > barBeats + 1e-6) covers.push(piece(active + 1, end - barBeats))
  return covers.filter((cover): cover is Cover => !!cover)
}

/** The screen rectangle of a staff line: around all the pieces of its five lines. */
function lineRect(root: HTMLElement, line: number): DOMRect | null {
  const rects = [...root.querySelectorAll('.abcjs-staff')].filter((s) => lineOf(s) === line).map((s) => s.getBoundingClientRect())
  if (!rects.length) return null
  const left = Math.min(...rects.map((r) => r.left))
  const top = Math.min(...rects.map((r) => r.top))
  return new DOMRect(left, top, Math.max(...rects.map((r) => r.right)) - left, Math.max(...rects.map((r) => r.bottom)) - top)
}

/**
 * Rehearsal marks (A, B, Intro...), boxed as on the chord chart: in the margin before a staff
 * line that starts with the mark, else above the chord symbols at the start of their bar.
 */
function sectionMarks(root: HTMLElement, chart: ChartData, notes: DrawnNote[], bars: Map<number, BarBox>) {
  const chords = [...root.querySelectorAll('.abcjs-chord')].map((c) => ({ line: lineOf(c), box: boxIn(c, root) }))
  return chart.bars.flatMap((bar, index) => {
    if (!bar.section) return []
    const box = bars.get(index)
    const line = notes.find((n) => n.bar === index)?.line
    if (!box || line === undefined) return []
    const text = bar.section === 'i' ? 'Intro' : bar.section === 'v' ? 'Verse' : bar.section
    if (box.lineStart) return [{ text, left: -MARGIN_GAP, top: box.top - 2, margin: true }]
    const chordTops = chords.filter((c) => c.line === line).map((c) => c.box.top)
    const top = (chordTops.length ? Math.min(...chordTops) : box.top - 30) - 30
    return [{ text, left: box.left - 14, top, margin: false }]
  })
}

/** The chord symbols abcjs drew, by written bar, in the bar's order. */
function chordElementsByBar(score: Element, drawnBars: number[]): Map<number, Element[]> {
  const byBar = new Map<number, Element[]>()
  for (const element of score.querySelectorAll('.abcjs-chord')) {
    const bar = drawnBars[classNumber(element, 'abcjs-mm')]
    if (bar !== undefined) byBar.set(bar, [...(byBar.get(bar) ?? []), element])
  }
  return byBar
}

/** Render a chart that has a melody as an engraved lead sheet that follows playback. */
const RESULT_CLASSES = ['lead-note-correct', 'lead-note-wrong', 'lead-note-missed']

/**
 * Colour the drawn notes a player has played right, wrong or missed: each result goes to the
 * drawn note of its bar that starts nearest to it (the drawing rounds starts to its grid), the
 * result given last winning. Returns the elements coloured.
 */
function paintFeedback(notes: readonly DrawnNote[], feedback: Record<string, 'correct' | 'wrong' | 'missed'> | undefined): Element[] {
  const marked: Element[] = []
  for (const [key, result] of Object.entries(feedback ?? {})) {
    const [bar, at] = key.split(':').map(Number)
    const drawn = notes.filter((n) => n.bar === bar && !n.rest && Math.abs(n.at - at) < FEEDBACK_REACH)
      .sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]
    if (!drawn) continue
    drawn.element.classList.remove(...RESULT_CLASSES)
    drawn.element.classList.add(`lead-note-${result}`)
    marked.push(drawn.element)
  }
  return marked
}

/** Give drawn notes the classes an exercise asks for, by note index. Returns each element and class given. */
function paintClasses(notes: readonly DrawnNote[], classes: Record<number, string> | undefined): [Element, string][] {
  const marked: [Element, string][] = []
  if (!classes) return marked
  for (const note of notes) {
    const name = note.note === undefined ? undefined : classes[note.note]
    if (!name) continue
    for (const part of name.split(' ')) {
      note.element.classList.add(part)
      marked.push([note.element, part])
    }
  }
  return marked
}

/** Colour a new drawing at once with the results and classes of the moment (the effects keep them up to date after). */
function paintNotes(notes: readonly DrawnNote[], feedback: Record<string, 'correct' | 'wrong' | 'missed'> | undefined,
  classes: Record<number, string> | undefined): void {
  paintFeedback(notes, feedback)
  paintClasses(notes, classes)
}

export function LeadSheet({ chart, style, transpose, activeMeasure, beatInBar, barBeats, bpm, range, onBarClick, autoScroll, noteFeedback, readAhead = 'off',
  chordFeedback, writing, noteClasses, staffInput, zoom = 1, preview: previewAsked = null, fixedBars = false, previewNotes = true, onSection, showForm = true }: LeadSheetProps) {
  const display = useDisplay()
  // Display > Next chorus preview turns the look ahead off
  const preview = display.nextChorus ? previewAsked : null
  const phone = useTwoBarRows()
  const keyPc = (chart.key + transpose + 12) % 12
  const { abc, events } = useMemo(() => melodyToAbc(chart, transpose, display, phone ? 2 : 4, writing, preview, previewNotes),
    [chart, transpose, display, phone, writing, preview, previewNotes])
  // The chart bars abcjs draws, in order (spacers are left out)
  const drawnBars = useMemo(() => chart.bars.flatMap((bar, index) => (bar.spacer ? [] : [index])), [chart])
  const sheetRef = useRef<HTMLElement>(null)
  const scoreRef = useRef<HTMLDivElement>(null)
  const [notes, setNotes] = useState<DrawnNote[]>([])
  const [layout, setLayout] = useState(0) // bumped when the drawing is laid out again (resizes)
  const clickRef = useRef(onBarClick)
  useEffect(() => {
    clickRef.current = onBarClick
  }, [onBarClick])

  // The colours to give the notes as soon as a new drawing is made (see the engraving below)
  const coloursRef = useRef({ noteFeedback, noteClasses })
  useLayoutEffect(() => { coloursRef.current = { noteFeedback, noteClasses } }, [noteFeedback, noteClasses])

  // Engrave the sheet whenever its music or the layout changes. Once the engraver is here, it is
  // drawn before the screen is painted, with the notes' colours put on at once: a note written as
  // it is played (Free Improvisation) or judged redraws the sheet, and the colours of the others
  // must not flash off for a frame
  useLayoutEffect(() => {
    let cancelled = false
    /** Draw the sheet with the engraver. */
    const engrave = (abcjs: Abcjs) => {
      const score = scoreRef.current
      if (cancelled || !score) return
      abcjs.renderAbc(score, abc, {
        add_classes: true,
        responsive: 'resize',
        staffwidth: (phone ? PHONE_STAFF_WIDTH : STAFF_WIDTH) / (zoom * display.sheetScale / 100),
        jazzchords: true,
        selectTypes: false, // clicks pick bars (loops); abcjs does not select notes
        foregroundColor: 'currentColor',
        paddingleft: 0,
        paddingright: 0,
        paddingtop: 4,
        paddingbottom: 4,
        format: {
          gchordfont: '"Petaluma Script" 20',
          annotationfont: '"Petaluma Script" 15',
          tripletfont: '"Petaluma Script" 13 italic',
          measurefont: '"IBM Plex Mono" 10',
          stretchlast: 1,
        },
        ariaLabel: `${chart.title} lead sheet`,
      })
      // Bars of a line drawn the same width, so the time reads at a glance (and a bar does not
      // change width as notes are written into it while playing)
      evenBars(score.querySelector('svg'), fixedBars ? FIXED_MIN_SCALE : MIN_SCALE)
      // The next chorus's first bar (drawn after the last written bar) is faded: a look ahead, not judged
      // (abcjs numbers a bar at the end of the bar before it)
      if (preview !== null) {
        for (const element of score.querySelectorAll(`.abcjs-mm${drawnBars.length}, .abcjs-bar-number.abcjs-mm${drawnBars.length - 1}`)) element.classList.add('lead-preview')
      }
      const drawn = pairNotes(score, events, drawnBars)
      paintNotes(drawn, coloursRef.current.noteFeedback, coloursRef.current.noteClasses)
      setNotes(drawn)
    }
    const ready = loadedAbcjs()
    if (ready) engrave(ready)
    else void loadAbcjs().then(engrave)
    return () => {
      cancelled = true
    }
  }, [abc, events, drawnBars, phone, chart.title, zoom, display.sheetScale, preview, fixedBars])

  // The drawing scales with the sheet: measure the highlight again after a resize
  useEffect(() => {
    const score = scoreRef.current
    if (!score || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setLayout((n) => n + 1))
    observer.observe(score)
    return () => observer.disconnect()
  }, [])

  // The note being played: the last one started at the current beat of the playing bar
  const current = useMemo(() => {
    if (activeMeasure === null) return null
    let found: DrawnNote | null = null
    for (const note of notes) if (note.bar === activeMeasure && note.at <= beatInBar + 1e-3) found = note
    return found
  }, [notes, activeMeasure, beatInBar])
  useLayoutEffect(() => {
    if (!current || current.rest) return
    current.element.classList.add('lead-note-playing')
    return () => current.element.classList.remove('lead-note-playing')
  }, [current])

  // Colour the notes a player has played right, wrong or missed: each result goes to the drawn
  // note of its bar that starts nearest to it (the drawing rounds starts to its grid)
  useLayoutEffect(() => {
    const marked = paintFeedback(notes, noteFeedback)
    return () => {
      for (const element of marked) element.classList.remove(...RESULT_CLASSES)
    }
  }, [notes, noteFeedback])

  // Colour the substitutes the band plays (Substitutions menu) in place of the written chords
  useLayoutEffect(() => {
    const score = scoreRef.current
    if (!score || !notes.length) return
    const byBar = chordElementsByBar(score, drawnBars)
    const marked: Element[] = []
    chart.bars.forEach((bar, index) => bar.chords.forEach((chord, at) => {
      const element = chord.written !== undefined ? byBar.get(index)?.at(at) : undefined
      if (!element) return
      element.classList.add('lead-chord-sub')
      marked.push(element)
    }))
    return () => {
      for (const element of marked) element.classList.remove('lead-chord-sub')
    }
  }, [notes, chart, drawnBars])

  // Colour the chords played and missed
  useLayoutEffect(() => {
    const score = scoreRef.current
    if (!chordFeedback || !score || !notes.length) return
    const byBar = chordElementsByBar(score, drawnBars)
    const marked: Element[] = []
    for (const [key, result] of Object.entries(chordFeedback)) {
      const [bar, index] = key.split(':').map(Number)
      const element = byBar.get(bar)?.at(index)
      if (!element) continue
      element.classList.add(`lead-chord-${result}`)
      marked.push(element)
    }
    return () => {
      for (const element of marked) element.classList.remove('lead-chord-correct', 'lead-chord-missed')
    }
  }, [notes, chordFeedback, drawnBars])

  // Classes an exercise gives some notes (hidden, selected, placed, right or wrong)
  useLayoutEffect(() => {
    const marked = paintClasses(notes, noteClasses)
    return () => {
      for (const [element, name] of marked) element.classList.remove(name)
    }
  }, [notes, noteClasses])

  const input = useStaffInput(scoreRef, notes, staffInput)

  // Where each bar and rehearsal mark is drawn, measured again after each layout
  const [boxes, setBoxes] = useState<Boxes>(NO_BOXES)
  useLayoutEffect(() => {
    const score = scoreRef.current
    if (!score || !notes.length) return setBoxes(NO_BOXES)
    const staffs = staffBoxes(score)
    const bars = new Map<number, BarBox>()
    const anchors = new Map<number, Anchor[]>()
    const meters = barMeters(chart)
    for (const bar of new Set(notes.map((n) => n.bar))) {
      const box = barBox(score, notes, bar, staffs)
      if (!box) continue
      bars.set(bar, box)
      anchors.set(bar, barAnchors(score, notes, bar, box, meters[bar]?.beats ?? 4))
    }
    setBoxes({ bars, anchors, sections: sectionMarks(score, chart, notes, bars) })
  }, [notes, layout, chart])
  const active = activeMeasure === null ? undefined : boxes.bars.get(activeMeasure)
  const loop = range
    ? [...boxes.bars].filter(([bar]) => bar >= Math.min(...range) && bar <= Math.max(...range)).map(([, box]) => box)
    : []

  // Follow the highlight down the page: its row is the staff line, the next row the line below
  const locate = useMemo(() => (): ReadingRow | null => {
    const highlight = sheetRef.current?.querySelector('.lead-highlight')
    const score = scoreRef.current
    const row = score && current && lineRect(score, current.line)
    if (!highlight || !score || !current || !row) return null
    return { highlight: highlight.getBoundingClientRect(), row, next: lineRect(score, current.line + 1) }
  }, [current])
  useAutoScroll(sheetRef, !!autoScroll && display.autoScroll && activeMeasure !== null, `${activeMeasure}:${beatInBar}`, locate)

  // A click on a bar, or above it on its chords, picks it (loops, the chord helper)
  const onClick = (event: MouseEvent) => {
    const score = scoreRef.current
    if (!score || !clickRef.current) return
    const origin = score.getBoundingClientRect()
    const x = event.clientX - origin.left
    const y = event.clientY - origin.top
    const hit = [...boxes.bars].find(([, b]) => x >= b.left && x <= b.left + b.width &&
      y >= b.top - CLICK_ABOVE && y <= b.top + b.height + CLICK_BELOW)
    if (hit) clickRef.current(hit[0])
  }

  // The highlight's right edge: from note to note, as they are played
  const activeAnchors = activeMeasure === null ? undefined : boxes.anchors.get(activeMeasure)
  // Playing, it heads for the end of the step and glides there (the players draw four times a beat)
  const headed = bpm ? stepEnd(beatInBar) : beatInBar
  const reach = active && activeAnchors ? anchorX(activeAnchors, Math.min(headed, barBeats)) - active.left : 0
  const glide = bpm ? { transition: `width ${60 / bpm / FOLLOW_STEPS}s linear` } : {}
  const coverEnd = activeMeasure === null ? null : readAheadEnd(readAhead, beatInBar, barBeats)
  const covers = coverEnd === null || activeMeasure === null ? [] : readAheadCovers(notes, boxes, activeMeasure, coverEnd, barBeats)
  return (
    <article className="sheet lead-sheet" ref={sheetRef} aria-label={`${chart.title} lead sheet`} style={sheetScaleStyle(display.sheetScale)}>
      <SheetHead chart={chart} style={style} keyPc={keyPc} form={showForm ? { activeMeasure, loop: range, onSection } : undefined} />
      <div className={`lead-score${onBarClick ? ' lead-score-clickable' : ''}${staffInput ? ' lead-score-input' : ''}`}
        onClick={onClick} {...input.handlers}>
        {boxes.sections.map((mark, i) => (
          <span key={`s${i}`} className={mark.margin ? 'mark-section lead-section lead-section-margin' : 'mark-section lead-section'}
            style={{ left: mark.left, top: mark.top }}>{mark.text}</span>
        ))}
        {loop.map((box, i) => (
          <span key={i} className="lead-loop" style={{ left: box.left, top: box.top + box.height + LOOP_GAP, width: box.width }} />
        ))}
        {active && (
          <span
            key={`${activeMeasure}:${active.left}:${active.top}`} // a new bar starts from its left edge
            className="bar-highlight lead-highlight"
            style={{ left: active.left, top: active.top, width: Math.max(0, reach), height: active.height, ...glide }}
          />
        )}
        <div ref={scoreRef} className="lead-engraving" />
        {covers.map((cover, i) => <span key={`c${i}`} className="read-cover" style={cover} aria-hidden="true" />)}
        {input.ghost && <GhostNote ghost={input.ghost} />}
      </div>
    </article>
  )
}

/** The grey note of the staff input: its head, the ledger lines it needs and its name. */
function GhostNote({ ghost }: { ghost: Ghost }) {
  const width = ghost.space * 1.35
  return (
    <span className={`staff-ghost${ghost.dragging ? ' staff-ghost-dragging' : ''}`} aria-hidden="true">
      {ghost.ledgers.map((y) => (
        <span key={y} className="staff-ghost-ledger" style={{ left: ghost.x - width, top: y, width: width * 2 }} />
      ))}
      <span className="staff-ghost-head" style={{ left: ghost.x - width / 2, top: ghost.y - ghost.space / 2, width, height: ghost.space }} />
      <span className="staff-ghost-name" style={{ left: ghost.x, top: Math.min(ghost.y, ...ghost.ledgers) - ghost.space * 2.2 }}>
        {spelledName(ghost.note)}
      </span>
    </span>
  )
}
