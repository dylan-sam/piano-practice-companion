// Read a MusicXML lead sheet (MuseScore, Audiveris, homr exports) into a chart with a melody.
//
// The melody is the first part's first voice (the top note of a chord); chord symbols come from
// <harmony> elements, or from short texts above the staff that read as chords (scans). Repeats,
// endings, segno, coda, rehearsal marks, key, meter and tempo are kept; a pickup keeps its own
// length (leadSheet.ts). Only DOM methods that @xmldom/xmldom also has are used, so the reader
// can be tested outside a browser.

import type { Chart, TimeSignature } from '../music/chart'
import { isChartSymbol, toChartSymbol } from '../music/notation'
import type { MelodyNote } from '../music/melody'
import { inferredMeter, leadSheetChart, type ReadMeasure } from './leadSheet'
import { readZip } from './zip'

const STEP_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
// MusicXML chord kinds as chart suffixes
const KINDS: Record<string, string> = {
  major: '', minor: '-', augmented: '+', diminished: 'o', dominant: '7', 'major-seventh': '^7',
  'minor-seventh': '-7', 'diminished-seventh': 'o7', 'augmented-seventh': '7#5', 'half-diminished': 'h7',
  'major-minor': '-^7', 'major-sixth': '6', 'minor-sixth': '-6', 'dominant-ninth': '9', 'major-ninth': '^9',
  'minor-ninth': '-9', 'dominant-11th': '11', 'major-11th': '^9#11', 'minor-11th': '-11', 'dominant-13th': '13',
  'major-13th': '^13', 'minor-13th': '-13', 'suspended-second': 'sus2', 'suspended-fourth': 'sus',
  power: '5', Neapolitan: '', Italian: '7', French: '7', German: '7', Tristan: '7',
}

// A triad kind with a seventh added by a <degree>, as chart suffixes by the seventh's size in
// semitones. MusicXML counts degrees from a dominant chord: degree 7 is the minor seventh (10),
// with alter 1 the major seventh (11), with alter -1 the diminished one (9). MuseScore writes C7sus
// as suspended-fourth plus degree 7, and Cm(maj7) as minor plus degree 7 raised.
const WITH_SEVENTH: Record<string, Partial<Record<number, string>>> = {
  major: { 10: '7', 11: '^7' },
  minor: { 10: '-7', 11: '-^7' },
  augmented: { 10: '+7', 11: '^7#5' },
  diminished: { 9: 'o7', 10: 'h7', 11: 'o^7' },
  'suspended-fourth': { 10: '7sus', 11: '^7sus' },
}

/** The child elements of an element with a tag name. */
function children(element: Element, name: string): Element[] {
  const out: Element[] = []
  for (let node = element.firstChild; node; node = node.nextSibling) {
    if (node.nodeType === 1 && (node as Element).nodeName === name) out.push(node as Element)
  }
  return out
}

/** The first child element with a tag name. */
const child = (element: Element | undefined, name: string): Element | undefined =>
  element ? children(element, name)[0] : undefined

/** The text of a child element (trimmed), or ''. */
const text = (element: Element | undefined, name: string): string => child(element, name)?.textContent?.trim() ?? ''

/** A note name from a MusicXML step and alteration (B and -1 is Bb). */
function noteName(step: string, alter: number): string {
  return step + (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter))
}

/** A chord symbol from a <harmony> element; null for N.C., undefined if it cannot be read. */
export function harmonySymbol(harmony: Element): string | null | undefined {
  const kind = child(harmony, 'kind')
  const kindValue = kind?.textContent?.trim() ?? ''
  if (kindValue === 'none') return null
  const root = child(harmony, 'root')
  const step = text(root, 'root-step')
  if (!step) return undefined
  const rootName = noteName(step, Number(text(root, 'root-alter') || 0))
  const bass = child(harmony, 'bass')
  const bassName = bass && text(bass, 'bass-step') ? noteName(text(bass, 'bass-step'), Number(text(bass, 'bass-alter') || 0)) : ''
  // The kind's own spelling (kind text="m7") is the fallback for kinds the table lacks
  let suffix = KINDS[kindValue] ?? kind?.getAttribute('text') ?? ''
  let read = children(harmony, 'degree').map((degree) => ({
    value: text(degree, 'degree-value'),
    alter: Number(text(degree, 'degree-alter') || 0),
    type: text(degree, 'degree-type'),
  }))
  // A seventh added to a triad makes it a seventh chord (sus + 7 is 7sus); a natural 9th added to
  // it then makes it a ninth chord (7sus + 9 is 9sus)
  const seventh = read.find((degree) => degree.value === '7' && degree.type !== 'subtract')
  const withSeventh = seventh && WITH_SEVENTH[kindValue]?.[10 + seventh.alter]
  if (withSeventh) {
    suffix = withSeventh
    read = read.filter((degree) => degree !== seventh)
    const ninth = read.find((degree) => degree.value === '9' && degree.alter === 0 && degree.type !== 'subtract')
    const asNinth = suffix.replace(/7(?!.*7)/, '9')
    if (ninth && isChartSymbol(`C${asNinth}`)) {
      suffix = asNinth
      read = read.filter((degree) => degree !== ninth)
    }
  }
  const degrees = read.map(({ value, alter, type }) => {
    const accidental = alter > 0 ? '#' : alter < 0 ? 'b' : ''
    if (type === 'subtract') return `no${value}`
    return type === 'add' && !accidental ? `add${value}` : `${accidental}${value}`
  }).join('')
  const slash = bassName ? `/${bassName}` : ''
  // The kind's text, when it says the whole suffix (as this app writes it: m7b5, maj7#11) with no
  // degrees beside it, comes first
  const written = kind?.getAttribute('text')?.trim()
  const asWritten = written && !children(harmony, 'degree').length ? toChartSymbol(rootName + written + slash) : null
  if (asWritten) return asWritten
  for (const candidate of [rootName + suffix + degrees + slash, rootName + suffix + slash, rootName + suffix]) {
    if (isChartSymbol(candidate)) return candidate
  }
  return undefined
}

/** A short text above the staff that reads as a chord symbol (OMR exports often write chords so). */
export function textChord(words: string): string | undefined {
  const text = words.trim()
  return text.length <= 12 && /^[A-G]/.test(text) ? toChartSymbol(text) ?? undefined : undefined
}

/** A MIDI note number from a <pitch> element. */
function midiPitch(pitch: Element): number {
  const step = STEP_PC[text(pitch, 'step')] ?? 0
  return (Number(text(pitch, 'octave')) + 1) * 12 + step + Math.round(Number(text(pitch, 'alter') || 0))
}

/** The tonic pitch class and mode of a <key> element (fifths and mode). */
function readKey(key: Element): { key: number; minor: boolean } {
  const fifths = Number(text(key, 'fifths') || 0)
  const major = (((fifths * 7) % 12) + 12) % 12
  const minor = text(key, 'mode') === 'minor'
  return { key: minor ? (major + 9) % 12 : major, minor }
}

/** Read a MusicXML document (score-partwise) into a chart with a melody. */
export function chartFromMusicXml(doc: Document): Chart {
  const score = doc.documentElement
  if (!score || score.nodeName !== 'score-partwise') {
    throw new Error(score?.nodeName === 'score-timewise' ? 'Timewise MusicXML is not supported: export it as partwise' : 'Not a MusicXML score')
  }
  const title = text(child(score, 'work'), 'work-title') || text(score, 'movement-title') || 'Untitled'
  const composer = children(child(score, 'identification') ?? score, 'creator')
    .find((c) => c.getAttribute('type') === 'composer')?.textContent?.trim()
  const part = child(score, 'part')
  if (!part) throw new Error('The score has no part')

  let divisions = 1
  let time: TimeSignature = [4, 4]
  let keyInfo: { key: number; minor: boolean } | null = null // the key of the score
  let keyNow: { key: number; minor: boolean } | null = null // the key in force
  let bpm = 0
  let voice: string | null = null // the melody voice: the first one with a note
  const measures: ReadMeasure[] = []
  let sawTime = false // a score without a time signature gets the meter its bars show
  let tied: MelodyNote | null = null // the last note, while a tie continues it

  for (const measure of children(part, 'measure')) {
    const read: ReadMeasure = { meter: time, content: 0, notes: [], chords: [], marks: {} }
    let cursor = 0 // in divisions
    let lastStart = 0
    let end = 0
    for (let node = measure.firstChild; node; node = node.nextSibling) {
      if (node.nodeType !== 1) continue
      const element = node as Element
      const name = element.nodeName
      if (name === 'attributes') {
        divisions = Number(text(element, 'divisions')) || divisions
        const timeElement = child(element, 'time')
        if (timeElement) sawTime = true
        if (timeElement && text(timeElement, 'beats')) {
          const next: TimeSignature = [Number(text(timeElement, 'beats')), Number(text(timeElement, 'beat-type'))]
          time = next
          read.meter = next
        }
        const keyElement = child(element, 'key')
        if (keyElement) {
          const next = readKey(keyElement)
          // A change of key after the first is marked on its bar
          if (keyInfo && measures.length && (next.key !== keyNow?.key || next.minor !== keyNow?.minor)) {
            read.marks.keys = [{ beats: cursor / divisions, key: next.key, minor: next.minor }]
          }
          keyInfo ??= next
          keyNow = next
        }
      } else if (name === 'backup') {
        cursor -= Number(text(element, 'duration'))
      } else if (name === 'forward') {
        cursor += Number(text(element, 'duration'))
        end = Math.max(end, cursor)
      } else if (name === 'harmony') {
        const symbol = harmonySymbol(element)
        const offset = Number(text(element, 'offset') || 0)
        if (symbol !== undefined) read.chords.push({ at: (cursor + offset) / divisions, symbol })
      } else if (name === 'direction') {
        const type = child(element, 'direction-type')
        if (child(type, 'segno')) read.marks.segno = true
        if (child(type, 'coda')) read.marks.coda = true
        const rehearsal = text(type, 'rehearsal')
        if (rehearsal) read.marks.section = rehearsal.slice(0, 6)
        const words = text(type, 'words')
        const chord = words ? textChord(words) : undefined
        if (chord) read.chords.push({ at: cursor / divisions, symbol: chord })
        else if (words && /D\.?\s?[CS]\.|Fine|To Coda/i.test(words)) read.marks.directive = words
        const tempo = child(element, 'sound')?.getAttribute('tempo')
        if (tempo && !bpm) bpm = Number(tempo)
      } else if (name === 'sound') {
        const tempo = element.getAttribute('tempo')
        if (tempo && !bpm) bpm = Number(tempo)
      } else if (name === 'barline') {
        const repeat = child(element, 'repeat')
        if (repeat?.getAttribute('direction') === 'forward') read.marks.repeatStart = true
        if (repeat?.getAttribute('direction') === 'backward') {
          read.marks.repeatEnd = true
          const times = Number(repeat.getAttribute('times'))
          if (times > 2) read.marks.repeatTimes = times
        }
        const ending = child(element, 'ending')
        if (ending?.getAttribute('type') === 'start') read.marks.ending = Number(ending.getAttribute('number')?.split(/[,\s]/)[0]) || 1
        const style = text(element, 'bar-style')
        if (style === 'none' && element.getAttribute('location') !== 'left') read.joinNext = true
        if (style === 'light-heavy') read.marks.barline = 'final'
        else if (style === 'light-light' && !repeat) read.marks.barline = 'double'
      } else if (name === 'note') {
        if (child(element, 'grace') || child(element, 'cue')) continue
        const duration = Number(text(element, 'duration') || 0)
        const isChordTone = !!child(element, 'chord')
        const start = isChordTone ? lastStart : cursor
        if (!isChordTone) {
          lastStart = cursor
          cursor += duration
          end = Math.max(end, cursor)
        }
        const noteVoice = text(element, 'voice') || '1'
        const pitch = child(element, 'pitch')
        if (!pitch) continue
        if (voice === null) voice = noteVoice
        if (noteVoice !== voice) continue
        const midi = midiPitch(pitch)
        const ties = children(element, 'tie').map((t) => t.getAttribute('type'))
        if (isChordTone) {
          // The melody is the chord's top note
          const last = read.notes.at(-1)
          if (last && Math.abs(last.at - start / divisions) < 1e-6 && midi > last.pitch) last.pitch = midi
          continue
        }
        if (ties.includes('stop') && tied && tied.pitch === midi) {
          tied.beats += duration / divisions // continues the note from before (perhaps from the bar before)
        } else {
          const note: MelodyNote = { bar: measures.length, at: start / divisions, beats: duration / divisions, pitch: midi }
          read.notes.push(note)
          tied = note
        }
        if (!ties.includes('start')) tied = null // the next note starts afresh
      }
    }
    read.content = end / divisions
    measures.push(read)
  }
  if (!measures.some((m) => m.notes.length)) throw new Error('No melody notes found in the first part')
  if (!sawTime) {
    const meter = inferredMeter(measures)
    for (const m of measures) m.meter = meter
  }
  return leadSheetChart({
    title,
    composer,
    key: keyInfo?.key ?? 0,
    minor: keyInfo?.minor,
    bpm: bpm > 0 ? bpm : 120,
    style: 'swing',
    source: 'MusicXML import',
  }, measures)
}

/** The XML text of a compressed MusicXML file (.mxl): the score its container points to. */
export async function unzipMxl(data: ArrayBuffer): Promise<string> {
  let archive: ReturnType<typeof readZip>
  try {
    archive = readZip(data)
  } catch {
    throw new Error('Not a compressed MusicXML (.mxl) file')
  }
  const container = archive.names.includes('META-INF/container.xml') ? await archive.text('META-INF/container.xml') : ''
  const root = /full-path="([^"]+)"/.exec(container)?.[1] ??
    archive.names.find((name) => !name.startsWith('META-INF') && /\.(musicxml|xml)$/i.test(name))
  if (!root) throw new Error('No score found in the .mxl file')
  return archive.text(root)
}

/** Read MusicXML text into a chart; `parse` turns text into a document (DOMParser in browsers). */
export function parseMusicXml(xml: string, parse: (text: string) => Document = (t) => new DOMParser().parseFromString(t, 'application/xml')): Chart {
  const doc = parse(xml.replace(/^\uFEFF/, ''))
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This is not valid XML')
  return chartFromMusicXml(doc)
}
