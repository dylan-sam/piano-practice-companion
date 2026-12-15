import { describe, expect, test } from 'vitest'
import bundled from '../public/leadsheets/catalog.json'
import lessonSongs from '../public/leadsheets/lessons.json'
import bachParts from '../public/leadsheets/bach-parts.json'
import licks from '../public/licks/licks.json'
import { PIANO_PATTERNS, patternsForStyle } from '../src/engine/pianoPatterns'
import { findByTitle, lessonUrl, readLessonLink, transposeTo } from '../src/lessons/lessonLink'
import { ALL_STEPS, PROGRAM, type LessonStep } from '../src/lessons/program'
import { isLessonProgress, nextStep } from '../src/lessons/useLessonProgress'
import { reachesGoal } from '../src/lessons/useLessonGoal'
import { parseChord } from '../src/music/chords'
import { ROUTES } from '../src/router'
import { exerciseTitle, readSpec } from '../src/exercises/builder/exerciseBuilder'
import { LEVELS } from '../src/exercises/nameProgression'

const charts = (file: { playlists: { charts: { title: string; style?: string }[] }[] }) =>
  file.playlists.flatMap((list) => list.charts.map((chart) => ({ chart })))
const leadSheets = [...charts(bundled), ...charts(lessonSongs)]

describe('lesson links', () => {
  test('a link goes to its address and back', () => {
    const link = { route: ROUTES.leadSheetSightreading, song: "'S Wonderful", key: 5, bpm: 90, check: 'both' as const, leftHand: 'pattern' as const, mute: ['comp' as const] }
    const url = lessonUrl(link)
    expect(url.startsWith('/sightreading/lead-sheets?')).toBe(true)
    expect(url.endsWith('&from=lessons')).toBe(true) // the back button leads to the Lessons tab
    expect(readLessonLink(url.slice(url.indexOf('?')))).toMatchObject({ song: "'S Wonderful", key: 5, bpm: 90, check: 'both', leftHand: 'pattern', mute: ['comp'] })
  })

  test('an ordinary visit has no lesson, and unknown values are left out', () => {
    expect(readLessonLink('')).toBeNull()
    expect(readLessonLink('?check=sing&key=13&mute=voice,bass')).toMatchObject({ check: undefined, key: undefined, mute: ['bass'] })
  })

  test('songs are found by the start of their title, keys by the nearest way', () => {
    expect(findByTitle(leadSheets, "'S Wonderful")?.chart.title).toBe("'S Wonderful!")
    const saved = { id: 'saved', source: 'own', chart: { title: "'S Wonderful" } }
    const bundledSong = { id: 'bundled', source: 'bundled', chart: { title: "'S Wonderful!" } }
    expect(findByTitle([saved, bundledSong], "'S Wonderful", (item) => item.source === 'bundled'))
      .toBe(bundledSong)
    expect(transposeTo(0, 5)).toBe(5)
    expect(transposeTo(0, 10)).toBe(-2)
    expect(transposeTo(3, undefined)).toBeUndefined()
  })
})

describe('the program', () => {
  test('61 weeks in order, with unique step ids', () => {
    expect(PROGRAM.flatMap((unit) => unit.weekList.map((week) => week.week))).toEqual(Array.from({ length: 61 }, (_, i) => i + 1))
    expect(new Set(ALL_STEPS.map((item) => item.id)).size).toBe(ALL_STEPS.length)
    expect(PROGRAM.every((unit) => unit.introduction.trim() && unit.recap.trim())).toBe(true)
  })

  test('a step that names another week names it as the Lessons tab numbers it', () => {
    const weekOf = (id: string) => PROGRAM.flatMap((unit) => unit.weekList).find((week) => week.steps.some((step) => step.id === id))!.week
    expect(weekOf(ALL_STEPS.find((step) => step.id === 'w11-hands1')!.id)).toBe(13) // the guide tones named by week 15's lick
    expect(weekOf(ALL_STEPS.find((step) => step.id === 'w3-hands2')!.id)).toBe(3) // the dominant 7th arpeggios named by week 6's Mixolydian
  })

  test('every link opens something the app has', () => {
    for (const item of ALL_STEPS) {
      const link = item.link
      if (!link) continue
      const lickCharts = [...licks.playlists, ...bachParts.playlists].flatMap((list) => list.charts.map((chart) => ({ chart, list: list.name })))
      // An exercise built for the step (Exercises Sightreading, or its chords in Free Improvisation)
      if (link.exercise) {
        const spec = readSpec(link.exercise)
        expect(spec, `${item.id} ${link.exercise}`).toBeTruthy()
        expect(link.song).toBe(exerciseTitle(spec!))
      }
      // A lick over a progression (Exercises Sightreading), or the lick of a lick playlist (Lick Sightreading)
      else if (link.route === ROUTES.exerciseSightreading) expect(findByTitle(lickCharts, link.song!), `${item.id} ${link.song}`).toBeDefined()
      else if (link.route === ROUTES.lickSightreading) expect(findByTitle(lickCharts.filter((c) => c.list === link.playlist), link.song!)?.chart.bars.length, `${item.id} ${link.song}`).toBeLessThanOrEqual(2)
      else if (link.song) expect(findByTitle(leadSheets, link.song), link.song).toBeDefined()
      if (link.pattern) {
        const style = link.style ?? findByTitle(leadSheets, link.song!)?.chart.style ?? 'swing'
        expect(patternsForStyle(style).map((pattern) => pattern.id), `${item.id} ${link.pattern} in ${style}`).toContain(link.pattern)
        expect(PIANO_PATTERNS.some((pattern) => pattern.id === link.pattern)).toBe(true)
      }
      if (link.playlist) expect(licks.playlists.some((list) => list.name === link.playlist), link.playlist).toBe(true)
    }
  })

  test('units 1 to 3 and 5 end with a substitution week, its steps keeping ids of their own', () => {
    const ending = (id: string) => PROGRAM.find((unit) => unit.id === id)!.weekList.at(-1)!.steps.every((item) => item.id.startsWith('sub'))
    expect(['u1', 'u2', 'u3', 'u4'].map(ending)).toEqual([true, true, true, true])
    expect(PROGRAM.map((unit) => `${unit.number} ${unit.weeks}`)).toEqual(['1 Weeks 1 to 5', '2 Weeks 6 to 12', '3 Weeks 13 to 19',
      '4 Weeks 20 to 25', '5 Weeks 26 to 32', '6 Weeks 33 to 36', '7 Weeks 37 to 40', '8 Weeks 41 to 44', '9 Weeks 45 to 47', '10 Weeks 48 to 50', '11 Weeks 51 to 61'])
    // Steps written before keep their ids (the progress kept by id stays)
    expect(ALL_STEPS.some((item) => item.id === 'w23-embraceable2')).toBe(true)
    const avalon = ALL_STEPS.find((item) => item.id === 'sub1-avalon3')!
    expect(avalon.link).toMatchObject({ song: 'Avalon', subs: ['addII'], pattern: 'open_fifths' })
  })

  test('every week has the four parts of a session', () => {
    for (const unit of PROGRAM.filter((u) => u.id !== 'review')) {
      for (const week of unit.weekList) {
        const kinds = new Set(week.steps.map((item) => item.kind))
        expect(kinds.has('hands') && kinds.has('ear') && (kinds.has('song') || kinds.has('improvise')), `week ${week.week}`).toBe(true)
      }
    }
  })
})

describe('practice that leads somewhere', () => {
  const index = (id: string) => ALL_STEPS.findIndex((item) => item.id === id)
  test('every jazz drill ends with the place in its song where it is used', () => {
    const drills = ALL_STEPS.filter((item) => item.kind === 'hands' && !item.id.startsWith('baroque'))
    for (const item of drills) expect(item.what.at(-1)!.startsWith('In the song:'), item.id).toBe(true)
  })
  test('a song stage says what to try when stuck', () => {
    for (const item of ALL_STEPS.filter((step) => step.kind === 'song' && step.link?.leftHand && ['bass', 'beats', 'pattern'].includes(step.link.leftHand) && !step.id.includes('-review-') && !step.id.startsWith('baroque') && !step.id.startsWith('review3'))) {
      expect(item.stuck?.length, item.id).toBeGreaterThan(1)
    }
  })
  test('recordings: each asks for a take on a screen, and compares with earlier steps that keep one', () => {
    const recorded = ALL_STEPS.filter((item) => item.record)
    expect(recorded.map((item) => item.id)).toEqual(expect.arrayContaining(['sub1-record', 'w10-record', 'mblues4-record', 'review2-record', 'review3-record1', 'review3-record2', 'baroque5-check']))
    for (const item of recorded) expect(item.link, item.id).toBeDefined()
    for (const item of ALL_STEPS.filter((step) => step.compare)) {
      for (const id of item.compare!) {
        expect(ALL_STEPS.find((step) => step.id === id)?.record, `${item.id} compares with ${id}`).toBe(true)
        expect(index(id), `${item.id} compares with ${id}`).toBeLessThan(index(item.id))
      }
    }
  })
  test('the review comes back to a song of every jazz unit, then a standard of your own', () => {
    const songsOf = (id: string) => new Set(PROGRAM.find((unit) => unit.id === id)!.weekList.flatMap((week) => week.steps)
      .filter((item) => item.kind === 'song').map((item) => item.link?.song))
    const review = songsOf('review')
    for (const id of ['u1', 'u2', 'u3', 'uMinor', 'u4', 'uAltered', 'uMinorBlues', 'u5', 'u6']) {
      expect([...songsOf(id)].some((song) => review.has(song)), id).toBe(true)
    }
    expect(PROGRAM.find((unit) => unit.id === 'review')!.weekList.at(-1)!.steps.map((item) => item.id)).toEqual(['review3-standard1', 'review3-standard2', 'review3-record1', 'review3-record2'])
  })
  test('the first step gives each key\'s fingering for both hands, slowly', () => {
    const first = ALL_STEPS[0]
    expect(first.link?.bpm).toBe(60)
    for (const key of ['C:', 'F:', 'B♭:', 'E♭:']) expect(first.what.some((line) => line.startsWith(key) && line.includes('left hand')), key).toBe(true)
  })
})

describe('progress', () => {
  test('suggests the first step not done, and checks what it reads', () => {
    expect(nextStep(ALL_STEPS, { done: [], ticked: {} })).toBe(ALL_STEPS[0])
    expect(nextStep(ALL_STEPS, { done: [ALL_STEPS[0].id], ticked: {} })).toBe(ALL_STEPS[1])
    expect(isLessonProgress({ done: ['w1-hands1'], ticked: { 'w10-check': [0, 2] } })).toBe(true)
    expect(isLessonProgress({ done: 'w1' })).toBe(false)
    expect(isLessonProgress({ done: [], ticked: {}, kept: { 'w10-record': 'take-1' } })).toBe(true)
    expect(isLessonProgress({ done: [], ticked: {}, kept: { 'w10-record': 3 } })).toBe(false)
  })
})

describe('targets', () => {
  test('a step with a target sends its id, percent and tempo with its link', () => {
    const scored = ALL_STEPS.filter((item) => item.goal)
    expect(scored.length).toBeGreaterThan(60)
    for (const item of scored) {
      expect(item.link).toMatchObject({ step: item.id, goal: item.goal!.percent })
      expect(item.link!.bpm).toBe(item.goal!.bpm || undefined)
    }
    expect(ALL_STEPS.filter((item) => item.kind === 'check').every((item) => !item.goal)).toBe(true)
    // Ear training: 80% right, no tempo
    for (const item of ALL_STEPS.filter((each) => each.kind === 'ear')) expect([item.link!.goal, item.link!.bpm]).toEqual([80, undefined])
    expect(ALL_STEPS.find((item) => item.id === 'w23-embraceable2')?.link).toMatchObject({ goal: 90, bpm: 60, timing: 60 })
  })

  test('the target is reached through the whole piece, right enough, fast enough', () => {
    const lesson = { goal: 90, bpm: 80 }
    expect(reachesGoal(lesson, { right: 19, judged: 20, complete: true, bpm: 80 })).toBe(true)
    expect(reachesGoal(lesson, { right: 19, judged: 20, complete: true, bpm: 70 })).toBe(false)
    expect(reachesGoal(lesson, { right: 17, judged: 20, complete: true, bpm: 90 })).toBe(false)
    expect(reachesGoal(lesson, { right: 10, judged: 10, complete: false, bpm: 90 })).toBe(false)
    expect(reachesGoal({ bpm: 80 }, { right: 10, judged: 10, complete: true, bpm: 90 })).toBe(false)
    // With a timing target, the mean absolute error must be within it.
    const timed = { goal: 90, bpm: 60, timing: 60 }
    expect(reachesGoal(timed, { right: 20, judged: 20, complete: true, bpm: 60, absoluteOffsetMs: 45 })).toBe(true)
    expect(reachesGoal(timed, { right: 20, judged: 20, complete: true, bpm: 60, absoluteOffsetMs: 80 })).toBe(false)
    expect(reachesGoal(timed, { right: 20, judged: 20, complete: true, bpm: 60, absoluteOffsetMs: null })).toBe(false)
    // Ear training has no tempo
    expect(reachesGoal({ goal: 80 }, { right: 8, judged: 10, complete: true, bpm: 0 })).toBe(true)
  })
})

describe('the lesson tunes', () => {
  test('every chord reads, every bar is full, What Is This Thing Called Love? has its refrain', () => {
    for (const chart of lessonSongs.playlists[0].charts) {
      for (const bar of chart.bars) for (const chord of bar.chords) if (chord.symbol) expect(parseChord(chord.symbol), chord.symbol).not.toBeNull()
    }
    const tune = lessonSongs.playlists[0].charts.find((chart) => chart.title.startsWith('What Is This'))!
    expect(tune.bars).toHaveLength(33) // the pickup and 32 bars, AABA
    expect(tune.bars[1].chords[0].symbol).toBe('Gh7')
    expect(tune.melody.notes[0]).toMatchObject({ bar: 0, at: 3, pitch: 70 }) // the pickup Bb
  })

  test('the minor ii-V-i, altered dominants and minor blues units, their songs and exercises', () => {
    expect(PROGRAM.map((unit) => unit.id)).toEqual(['u1', 'u2', 'u3', 'uMinor', 'u4', 'uAltered', 'uMinorBlues', 'u5', 'u6', 'review', 'baroque'])
    const songs = (id: string) => new Set(PROGRAM.find((unit) => unit.id === id)!.weekList.flatMap((week) => week.steps)
      .map((item) => item.link?.song).filter(Boolean))
    expect(songs('uMinor').has('Love Me Or Leave Me')).toBe(true)
    expect(songs('uMinorBlues')).toEqual(new Set(['Minor blues: guide tones, one per chord, from the 3rd', 'Minor Study Blues',
      'Minor blues: guide tones, two per chord', 'Minor blues: chord scales in eighth notes', 'Black And Tan Fantasy',
      'Minor blues: guide tones, one per chord, from the 7th', 'Tin Roof Blues']))
    // The altered unit's songs play the altered dominant substitution (a review of an earlier song apart)
    const altered = PROGRAM.find((unit) => unit.id === 'uAltered')!.weekList.flatMap((week) => week.steps)
    expect(altered.filter((item) => item.kind === 'song' && !item.id.includes('-review-')).every((item) => item.link?.subs?.includes('altered'))).toBe(true)
    // Intros and endings on several songs, each with its frame of bars
    const intros = ALL_STEPS.filter((item) => item.id.includes('-intro-'))
    expect(new Set(intros.map((item) => item.link?.song)).size).toBe(8)
    expect(intros.every((item) => item.link?.frame && item.what.some((line) => line.includes('bars added before the head')))).toBe(true)
  })
})

describe('Baroque improvisation (Unit 11)', () => {
  const unit = PROGRAM.find((item) => item.id === 'baroque')!
  const steps = unit.weekList.flatMap((week) => week.steps)
  const specOf = (step: LessonStep) => readSpec(step.link!.exercise!)!
  const played = steps.filter((step) => step.link?.exercise)

  test('is Unit 11, its steps keeping ids of their own, every prelude played by the Baroque band', () => {
    expect([unit.number, unit.title]).toEqual([11, 'Baroque Improvisation'])
    expect(steps.every((step) => step.id.startsWith('baroque'))).toBe(true)
    for (const step of played) {
      expect(specOf(step).family, step.id).toBe('prelude')
      expect(step.link?.style, step.id).toBe('baroque')
      expect([ROUTES.exerciseSightreading, ROUTES.freeImprovisation], step.id).toContain(step.link?.route)
    }
  })

  test('judges each way of playing: chords by the chords, a written line note by note, two voices of your own by yourself', () => {
    for (const step of played) {
      const { check, leftHand, mute, route } = step.link!
      const { texture } = specOf(step)
      if (route === ROUTES.freeImprovisation) {
        // Two voices of your own, over the chords alone: every key written out and coloured, ticked by its self-check
        expect([check, mute, !!step.selfCheck, step.goal], step.id).toEqual([undefined, ['comp', 'bass'], true, undefined])
        continue
      }
      if (step.kind === 'listen') expect([check, mute], step.id).toEqual(['melody', ['comp']])
      else if (texture === 'block') expect([check, leftHand], step.id).toEqual(['chords', step.kind === 'hands' ? 'chord' : 'beats'])
      else expect([check, leftHand], step.id).toEqual(['both', 'bass'])
      if (step.kind !== 'listen') expect(mute).toEqual(['comp', 'bass', 'melody'])
    }
  })

  test('grows week by week: block chords before figurations, a part before the whole, major before minor', () => {
    const first = (predicate: (step: LessonStep) => boolean) => steps.findIndex((step) => !!step.link?.exercise && predicate(step))
    expect(first((step) => specOf(step).texture === 'block')).toBeLessThan(first((step) => specOf(step).texture !== 'block'))
    expect(first((step) => specOf(step).texture === 'broken')).toBeLessThan(first((step) => step.kind === 'hands' && specOf(step).texture === 'bach'))
    expect(first((step) => step.kind === 'hands' && specOf(step).texture === 'bach')).toBeLessThan(first((step) => specOf(step).texture === 'neighbour'))
    expect(first((step) => specOf(step).mode === 'major')).toBeLessThan(first((step) => specOf(step).mode === 'minor'))
    for (const section of ['opener', 'march', 'cadence', 'ending'] as const) {
      expect(first((step) => specOf(step).section === section), section).toBeLessThan(first((step) => specOf(step).section === 'prelude'))
    }
    // Part B: a ii-V-I before the march, one key before the journey round them all; Part C: two voices after the
    // figurations, the 3rd and 6th before passing notes, passing notes before four notes to a chord
    const onKey = (path: string) => first((step) => specOf(step).section === 'toKey' && specOf(step).path === path)
    expect(first((step) => specOf(step).section === 'prelude')).toBeLessThan(onKey('cadence'))
    expect(onKey('cadence')).toBeLessThan(onKey('march'))
    expect(onKey('march')).toBeLessThan(first((step) => specOf(step).section === 'route'))
    const voices = (texture: string) => first((step) => specOf(step).texture === texture)
    expect(first((step) => specOf(step).section === 'route')).toBeLessThan(voices('swap'))
    expect(voices('swap')).toBeLessThan(voices('passing'))
    expect(voices('passing')).toBeLessThan(voices('four'))
    // Each section is played in block chords before it is played in a figuration
    for (const section of ['opener', 'march', 'cadence', 'ending', 'prelude', 'toKey', 'falling', 'rising', 'route'] as const) {
      const block = first((step) => step.kind === 'hands' && [section, 'close'].includes(specOf(step).section) && specOf(step).texture === 'block')
      expect(block, section).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('Unit 11: Bach\'s own pieces', () => {
  const unit = PROGRAM.find((item) => item.id === 'baroque')!
  const songs = unit.weekList.flatMap((week) => week.steps).filter((item) => item.kind === 'song')
  const bach = lessonSongs.playlists.find((list) => list.name === 'Bach pieces')!.charts
  const parts = bachParts.playlists[0].charts

  test('every song step is a real piece by its exact title, in the Baroque band', () => {
    expect(songs.length).toBeGreaterThanOrEqual(10)
    for (const item of songs) {
      expect(item.link?.song, item.id).toMatch(/BWV/)
      // A whole piece is a song of the catalogue; a part is an exercise
      const part = /\(bars /.test(item.link!.song!)
      expect((part ? parts : bach).some((chart) => chart.title === item.link!.song), item.link!.song).toBe(true)
      expect(item.link?.route).toBe(part ? ROUTES.exerciseSightreading : ROUTES.leadSheetSightreading)
      expect(item.link?.style).toBe('baroque')
    }
  })

  test('the Prelude in C major is learnt in parts before the whole', () => {
    const at = (title: string) => songs.findIndex((item) => item.link?.song === title)
    const parts = ['(bars 1–4)', '(bars 5–19)', '(bars 20–35)'].map((bars) => at(`Prelude in C major, BWV 846 ${bars}`))
    expect(parts.every((index, i) => index >= 0 && (i === 0 || index > parts[i - 1]))).toBe(true)
    expect(at('Prelude in C major, BWV 846')).toBeGreaterThan(parts[2])
  })

  test('the pieces are whole, their chords readable, their bars full', () => {
    const lengths = Object.fromEntries(bach.map((chart) => [chart.title, chart.bars.length]))
    expect(lengths).toMatchObject({ 'Prelude in C major, BWV 846': 35, 'Prelude in C minor, BWV 999': 43, 'Minuet in G, BWV Anh. 114': 32, 'Little Prelude in C major, BWV 939': 16 })
    expect(parts.map((chart) => chart.title)).toEqual(['Prelude in C major, BWV 846 (bars 1–4)', 'Prelude in C major, BWV 846 (bars 5–19)',
      'Prelude in C major, BWV 846 (bars 20–35)', 'Prelude in C minor, BWV 999 (bars 1–16)', 'Minuet in G, BWV Anh. 114 (bars 1–16)'])
    for (const chart of [...bach, ...parts]) {
      for (const bar of chart.bars) for (const chord of bar.chords) expect(parseChord(chord.symbol!), `${chart.title} ${chord.symbol}`).toBeTruthy()
      const barBeats = chart.time[0] * 4 / chart.time[1]
      const filled = new Map<number, number>()
      for (const note of chart.melody!.notes) filled.set(note.bar, (filled.get(note.bar) ?? 0) + note.beats)
      for (const [bar, beats] of filled) expect(beats, `${chart.title} bar ${bar + 1}`).toBeLessThanOrEqual(barBeats + 1e-6)
    }
  })
})

describe('ear steps', () => {
  test('every Name the progression step opens a level of the screen, the one its words describe', () => {
    const naming = ALL_STEPS.filter((step) => step.link?.route === ROUTES.nameProgression)
    expect(naming.length).toBeGreaterThan(20)
    for (const step of naming) expect(LEVELS.map((level) => level.id), step.id).toContain(step.link!.level)
    expect(readLessonLink('?level=1.2&from=lessons')?.level).toBe('1.2')
  })
})
