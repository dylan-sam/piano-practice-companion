// Write a chart as a MusicXML score (partwise, version 4.0), for Export > MusicXML: one part with
// the melody (rests only for a chord chart), the chord symbols as <harmony> elements, and the
// chart's key, meters, repeats, endings, rehearsal marks, segno, coda and tempo. MuseScore,
// Finale, Sibelius, Dorico and this app's own MusicXML import (musicxml.ts) read it.
//
// Lengths are counted in 24 divisions of a quarter note, which holds 32nd notes and eighth- and
// sixteenth-note triplets; a note is cut into tied notes where one symbol cannot write it, and
// where it runs into the next bar.

import { melodyClef, SIGNATURE_FIFTHS, spellPitch } from '../music/abc'
import { barMeters, type Chart, type ChartBar, type TimeSignature } from '../music/chart'
import { parseChord, type Quality } from '../music/chords'

const DIVISIONS = 24 // per quarter note
const MAX_ENDING_BARS = 8 // an ending bracket without a repeat sign closes after this many bars

/** A written value: its length in divisions, its note type, a dot, and whether it is a triplet note. */
interface NoteValue { length: number; type: string; dot?: boolean; triplet?: boolean }

// The values one note symbol writes, longest first: plain and dotted values, then triplet notes
const PLAIN_VALUES: NoteValue[] = [
  { length: 96, type: 'whole' }, { length: 72, type: 'half', dot: true }, { length: 48, type: 'half' },
  { length: 36, type: 'quarter', dot: true }, { length: 24, type: 'quarter' }, { length: 18, type: 'eighth', dot: true },
  { length: 12, type: 'eighth' }, { length: 9, type: '16th', dot: true }, { length: 6, type: '16th' }, { length: 3, type: '32nd' },
]
const TRIPLET_VALUES: NoteValue[] = [
  { length: 16, type: 'quarter', triplet: true }, { length: 8, type: 'eighth', triplet: true }, { length: 4, type: '16th', triplet: true },
]

// MusicXML chord kinds of the chart's chord families
const KIND_OF: Record<Quality, string> = {
  maj: 'major', maj7: 'major-seventh', maj6: 'major-sixth', dom7: 'dominant', sus7: 'suspended-fourth', min: 'minor',
  min7: 'minor-seventh', min6: 'minor-sixth', minMaj7: 'major-minor', half: 'half-diminished', dim7: 'diminished-seventh',
  dimMaj7: 'diminished', dim: 'diminished', aug: 'augmented', sus: 'suspended-fourth', sus2: 'suspended-second',
  power: 'power', root: 'other',
}

/** An ending bracket being written: its number, its last bar, and whether a repeat sign closes it. */
interface OpenEnding { number: number; last: number; repeat: boolean }

const NO_TIES = { stop: false, start: false }

/** A run of a bar to write: a note (pitch) or a rest (null), with ties to the notes before and after. */
interface Run { start: number; length: number; pitch: number | null; tieBefore: boolean; tieAfter: boolean }

/** Escape a text for XML. */
const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A length in quarter notes as a whole number of divisions. */
const toDivisions = (beats: number): number => Math.round(beats * DIVISIONS)

/**
 * Cut a length into values one symbol each can write: plain values while the length allows,
 * triplet notes for the rest. A remainder no symbol writes (from an odd placement) stays one
 * value without a type, which readers still place by its duration.
 */
export function noteValues(length: number): NoteValue[] {
  const out: NoteValue[] = []
  let left = length
  while (left > 0) {
    const values = left % 3 === 0 ? PLAIN_VALUES : TRIPLET_VALUES
    const value = values.find((v) => v.length <= left)
    if (!value) {
      out.push({ length: left, type: '' })
      break
    }
    out.push(value)
    left -= value.length
  }
  return out
}

/** The key signature of a major key and the mode, as <key> writes them. */
function keyXml(tonic: number, minor: boolean): string {
  const majorPc = minor ? (tonic + 3) % 12 : tonic
  return `<key><fifths>${SIGNATURE_FIFTHS[majorPc]}</fifths><mode>${minor ? 'minor' : 'major'}</mode></key>`
}

/** A time signature as <time> writes it. */
const timeXml = ([beats, unit]: TimeSignature): string => `<time><beats>${beats}</beats><beat-type>${unit}</beat-type></time>`

/** A note name (Bb, F#) as a MusicXML step and alteration. */
function stepXml(name: string, tag: 'root' | 'bass'): string {
  const alter = [...name.slice(1)].reduce((sum, sign) => sum + (sign === '#' ? 1 : -1), 0)
  return `<${tag}-step>${name[0]}</${tag}-step>${alter ? `<${tag}-alter>${alter}</${tag}-alter>` : ''}`
}

/**
 * A chord symbol as a <harmony> element: its root, its kind, and its suffix written the usual
 * way (m7, maj7, m7b5, dim7) as the kind's text, so the score shows the chord as written here.
 */
export function harmonyXml(symbol: string | null, offset: number): string {
  const at = offset ? `<offset>${offset}</offset>` : ''
  const parts = symbol ? /^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]{0,2}))?$/.exec(symbol) : null
  const chord = symbol ? parseChord(symbol) : null
  if (!parts || !chord) return `<harmony><root><root-step>C</root-step></root><kind text="N.C.">none</kind>${at}</harmony>`
  const [, root, suffix, bass] = parts
  const text = suffix.replace(/^-\^/, 'mMaj').replace(/\^/, 'maj').replace(/^-/, 'm').replace(/^h7?/, 'm7b5').replace(/^o/, 'dim')
  return `<harmony><root>${stepXml(root, 'root')}</root><kind text="${escape(text)}">${KIND_OF[chord.quality]}</kind>` +
    `${bass ? `<bass>${stepXml(bass, 'bass')}</bass>` : ''}${at}</harmony>`
}

/** A note or rest of `value`, with its pitch spelled in the major key `majorPc` (or the minor key of `minorPc`, its tonic). */
function noteXml(pitch: number | null, value: NoteValue, majorPc: number, ties: { stop: boolean; start: boolean }, wholeBar: boolean, minorPc: number | null = null): string {
  let head = wholeBar ? '<rest measure="yes"/>' : '<rest/>'
  if (pitch !== null) {
    const { letter, accidental, octave } = spellPitch(pitch, majorPc, minorPc)
    head = `<pitch><step>${letter}</step>${accidental ? `<alter>${accidental}</alter>` : ''}<octave>${octave}</octave></pitch>`
  }
  const tie = (ties.stop ? '<tie type="stop"/>' : '') + (ties.start ? '<tie type="start"/>' : '')
  const tied = (ties.stop ? '<tied type="stop"/>' : '') + (ties.start ? '<tied type="start"/>' : '')
  return `<note>${head}<duration>${value.length}</duration>${tie}<voice>1</voice>` +
    (value.type && !wholeBar ? `<type>${value.type}</type>` : '') + (value.dot ? '<dot/>' : '') +
    (value.triplet ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : '') +
    (tied ? `<notations>${tied}</notations>` : '') + '</note>'
}

/**
 * The runs of each written bar: the melody's notes cut at the bar lines (tied across them),
 * the gaps between them as rests. A spacer bar has no length; a note overlapping the next one
 * ends where it starts.
 */
function barRuns(chart: Chart, lengths: number[]): Run[][] {
  const starts: number[] = []
  lengths.reduce((at, length, i) => { starts[i] = at; return at + length }, 0)
  const notes = (chart.melody?.notes ?? [])
    .map((note) => ({ start: starts[note.bar] + toDivisions(note.at), end: starts[note.bar] + toDivisions(note.at + note.beats), pitch: note.pitch }))
    .filter((note) => note.end > note.start)
    .sort((a, b) => a.start - b.start)
  notes.forEach((note, i) => { if (notes[i + 1] && note.end > notes[i + 1].start) note.end = notes[i + 1].start })
  return lengths.map((length, bar) => {
    const from = starts[bar]
    const to = from + length
    const runs: Run[] = []
    let cursor = from
    for (const note of notes) {
      if (note.end <= from || note.start >= to || note.end <= note.start) continue
      const start = Math.max(note.start, from)
      const end = Math.min(note.end, to)
      if (start > cursor) runs.push({ start: cursor - from, length: start - cursor, pitch: null, tieBefore: false, tieAfter: false })
      runs.push({ start: start - from, length: end - start, pitch: note.pitch, tieBefore: note.start < from, tieAfter: note.end > to })
      cursor = end
    }
    if (cursor < to) runs.push({ start: cursor - from, length: to - cursor, pitch: null, tieBefore: false, tieAfter: false })
    return runs
  })
}

/** Where each chord of a bar starts, in divisions: an empty bar keeps the chord before. */
function chordStarts(bar: ChartBar): { at: number; symbol: string | null }[] {
  let at = 0
  return bar.chords.map((chord) => {
    const start = at
    at += toDivisions(chord.beats)
    return { at: start, symbol: chord.symbol }
  })
}

/** The last bar of the ending bracket that starts at `first`, and whether a repeat sign closes it. */
function endingClose(bars: ChartBar[], first: number): { last: number; repeat: boolean } {
  let last = first
  while (!bars[last].repeatEnd && last + 1 < bars.length && last - first + 1 < MAX_ENDING_BARS) {
    const next = bars[last + 1]
    if (next.ending !== undefined || next.section || next.repeatStart || next.spacer) break
    last++
  }
  return { last, repeat: !!bars[last].repeatEnd }
}

/** The <direction> elements written at the start of a bar: rehearsal mark, segno, coda, directive. */
function barDirections(bar: ChartBar): string {
  /** One direction above the staff. */
  const direction = (type: string) => `<direction placement="above"><direction-type>${type}</direction-type></direction>`
  return (bar.section ? direction(`<rehearsal>${escape(bar.section)}</rehearsal>`) : '') +
    (bar.segno ? direction('<segno/>') : '') + (bar.coda ? direction('<coda/>') : '') +
    (bar.directive ? direction(`<words>${escape(bar.directive)}</words>`) : '')
}

/** A chart as the text of a MusicXML file. */
export function chartToMusicXml(chart: Chart): string {
  const meters = barMeters(chart)
  const lengths = chart.bars.map((bar, i) => (bar.spacer ? 0 : toDivisions(meters[i].beats)))
  const runs = barRuns(chart, lengths)
  const clef = melodyClef((chart.melody?.notes ?? []).map((note) => note.pitch)) === 'bass'
    ? '<clef><sign>F</sign><line>4</line></clef>' : '<clef><sign>G</sign><line>2</line></clef>'
  let tonic = chart.key
  let minor = !!chart.minor
  let written: TimeSignature = chart.time
  let openEnding = null as OpenEnding | null
  const measures: string[] = []
  let number = 0
  chart.bars.forEach((bar, index) => {
    if (bar.spacer) return
    const length = lengths[index]
    const pickup = index === 0 && !!bar.partial
    if (!pickup) number++
    // Attributes: everything on the first bar, then changes of meter and key
    let attributes = ''
    // (a change on the first bar is the chart's analysis: the score keeps the chart's written key)
    const change = measures.length ? bar.keys?.find((k) => k.beats === 0) : undefined
    if (change && (change.key !== tonic || !!change.minor !== minor)) {
      tonic = change.key
      minor = !!change.minor
      attributes += keyXml(tonic, minor)
    }
    if (!measures.length) {
      const first: TimeSignature = bar.time && !bar.partial ? bar.time : chart.time
      written = first
      attributes = `<divisions>${DIVISIONS}</divisions>${keyXml(tonic, minor)}${timeXml(first)}${clef}`
    } else if (bar.time && !bar.partial && (bar.time[0] !== written[0] || bar.time[1] !== written[1])) {
      written = bar.time
      attributes += timeXml(bar.time)
    }
    const majorPc = minor ? (tonic + 3) % 12 : tonic
    // Left bar line: a repeat sign and the start of an ending
    let left = ''
    if (bar.ending !== undefined) {
      openEnding = { number: bar.ending, ...endingClose(chart.bars, index) }
      left += `<ending number="${bar.ending}" type="start"/>`
    }
    if (bar.repeatStart) left += '<repeat direction="forward"/>'
    const leftXml = left ? `<barline location="left">${bar.repeatStart ? '<bar-style>heavy-light</bar-style>' : ''}${left}</barline>` : ''
    // The notes and rests, with each chord symbol before the note it starts on. A bar without
    // notes is one rest of the bar's length, whatever the meter.
    const chords = chordStarts(bar)
    const bodyRuns = runs[index]
    let body = ''
    if (bodyRuns.length === 1 && bodyRuns[0].pitch === null) {
      body = chords.map((chord) => harmonyXml(chord.symbol, chord.at)).join('') + noteXml(null, { length, type: '' }, majorPc, NO_TIES, true)
    } else {
      for (const run of bodyRuns) {
        const values = noteValues(run.length)
        let at = run.start
        values.forEach((value, v) => {
          for (const chord of chords.filter((c) => c.at >= at && c.at < at + value.length)) body += harmonyXml(chord.symbol, chord.at - at)
          const ties = run.pitch === null ? NO_TIES : { stop: v > 0 || run.tieBefore, start: v < values.length - 1 || run.tieAfter }
          body += noteXml(run.pitch, value, majorPc, ties, false, minor ? tonic : null)
          at += value.length
        })
      }
    }
    const tempo = measures.length ? '' :
      `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(chart.bpm)}</per-minute></metronome></direction-type><sound tempo="${Math.round(chart.bpm)}"/></direction>`
    // Right bar line: a repeat sign, the end of an ending, a double or final bar line
    let right = ''
    const ending: OpenEnding | null = openEnding
    if (ending && ending.last === index) {
      right += `<ending number="${ending.number}" type="${ending.repeat ? 'stop' : 'discontinue'}"/>`
      openEnding = null
    }
    if (bar.repeatEnd) right += `<repeat direction="backward"${bar.repeatTimes && bar.repeatTimes > 2 ? ` times="${bar.repeatTimes}"` : ''}/>`
    const style = bar.repeatEnd || bar.barline === 'final' ? 'light-heavy' : bar.barline === 'double' ? 'light-light' : ''
    const rightXml = right || style ? `<barline location="right">${style ? `<bar-style>${style}</bar-style>` : ''}${right}</barline>` : ''
    measures.push(`<measure number="${pickup ? 0 : number}"${pickup ? ' implicit="yes"' : ''}>${leftXml}` +
      `${attributes ? `<attributes>${attributes}</attributes>` : ''}${tempo}${barDirections(bar)}${body}${rightXml}</measure>`)
  })
  const composer = chart.composer ? `<creator type="composer">${escape(chart.composer)}</creator>` : ''
  return '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' +
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n' +
    '<score-partwise version="4.0">\n' +
    `<work><work-title>${escape(chart.title)}</work-title></work>\n` +
    `<identification>${composer}<encoding><software>Piano Practice Companion</software></encoding></identification>\n` +
    '<part-list><score-part id="P1"><part-name>Melody</part-name></score-part></part-list>\n' +
    `<part id="P1">\n${measures.join('\n')}\n</part>\n</score-partwise>\n`
}

/** A file name for a chart's export: its title, without characters file systems refuse. */
export function chartFileName(chart: Chart, extension: string): string {
  // oxlint-disable-next-line no-control-regex -- control characters are what file systems refuse
  const base = chart.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'song'
  return `${base.slice(0, 80)}.${extension}`
}
