// The music theory shown on a lesson step's page (LessonStepPage.tsx), before what to do: short
// cards on the scale, chord, progression, pattern or style the step practises, each with a picture
// (a staff written in ABC notation, or a progression's chords with their Roman numerals) and the
// book it comes from. A step gets the cards whose `match` fits its title, text, kind or link, at
// most MAX_CARDS, the most specific first: progressions and substitutions, scales, the song's
// left-hand pattern, chords and voicings, styles. Cards marked `tip` are advice on how to work
// rather than theory: the page lists them under what to do (tipsFor). Texts and pictures are
// written in C (or C minor); the page shows both in the key chosen, the step's key first: the
// notes and chords of a text written in braces ("on {C}, it is {C D E♭}") are moved there
// (theoryMusic.ts keyText), the rest is left as it is.

import type { SubstitutionId } from '../music/substitutions'
import { chordLabel, parseChord, transposeChord } from '../music/chords'
import { placeOf, type LessonStep } from './program'
import { ROUTES } from '../router'
import { FRAMES, type Frame, type FrameBars } from './introEndings'
import { patternAbc } from './songExcerpt'
import { readSpec, type ExerciseSpec } from '../exercises/builder/exerciseBuilder'
import { chordName, PATHS, sectionChords, TARGETS, type Mode, type Path, type Section, type Target, type Texture } from '../exercises/builder/baroque'

/** A progression drawn as chord boxes, each with its Roman numeral under it. */
export interface ProgressionPicture { chords: string[]; numerals: string[] }

export interface TheoryCard {
  id: string
  title: string
  text: string[] // paragraphs, written in C: notes and chords in braces follow the key chosen
  abc?: string // a staff (ABC notation, one tune), drawn by abcjs
  progression?: ProgressionPicture
  source?: string // the book or page it comes from
  tip?: boolean // advice on how to work, listed under what to do rather than in the theory
  match: (step: LessonStep) => boolean
}

export const MAX_CARDS = 3

/** Whether a step's title has one of some words (case ignored). */
const titled = (...words: string[]) => (step: LessonStep) => words.some((word) => step.title.toLowerCase().includes(word.toLowerCase()))
/** Whether a step's band plays a substitution. */
const playsSub = (id: SubstitutionId) => (step: LessonStep) => !!step.link?.subs?.includes(id)
/** Whether a step's title or text has one of some words (case ignored). */
const mentions = (...words: string[]) => (step: LessonStep) =>
  words.some((word) => `${step.title} ${step.what.join(' ')}`.toLowerCase().includes(word.toLowerCase()))

/**
 * The card of a song's left-hand pattern (data/left_hand_patterns.json), on the steps that play it:
 * the song at stage 3 and the step that listens to it. Its picture is the pattern itself, over
 * `chords` (one a bar), with the count under each note.
 */
function pattern(id: string, title: string, text: string, chords: string[]): TheoryCard {
  return {
    id: `pattern-${id}`, title: `The left hand: ${title.charAt(0).toLowerCase()}${title.slice(1)}`, text: [text], abc: patternAbc(id, chords), source: SISKIND,
    match: (step) => step.link?.pattern === id && (step.kind === 'song' || step.kind === 'listen'),
  }
}

/** Bars written in a song's key ("Eb C7"), written in C instead (the pictures are drawn from C). */
function barsInC(bars: string[], key: number): string[] {
  return bars.map((bar) => bar.split(/\s+/).map((text) => {
    const chord = parseChord(text)
    return chord ? chordLabel(transposeChord(chord, -key), true) : text
  }).join(' '))
}

/**
 * The two cards of a song's intro and ending (introEndings.ts): the bars with their Roman
 * numerals, how to build them, and an example written out, on the step that frames the song.
 */
function frameCards(id: string, frame: Frame): TheoryCard[] {
  /** One card: the intro or the ending. */
  const card = (part: 'intro' | 'ending', bars: FrameBars): TheoryCard => ({
    id: `${part}-${id}`, title: part === 'intro' ? `The intro, ${bars.bars.length} bars` : `The ending, ${bars.bars.length} bars`,
    text: [bars.example.text], // the step's own text already says how to build it
    progression: { chords: barsInC(bars.bars, frame.key), numerals: bars.numerals }, abc: bars.example.abc, source: LEVINE,
    match: (step) => step.link?.frame === id,
  })
  return [card('intro', frame.intro), card('ending', frame.ending)]
}

/** A staff of one line in C, quarter notes, with a chord symbol over it. */
const staff = (body: string, length = '1/4') => `X:1\nL:${length}\nK:C\n${body}`

const LEVINE = 'Mark Levine, The Jazz Piano Book (1989)'
const LEVINE_THEORY = 'Mark Levine, The Jazz Theory Book (1995)'
const OMT = 'Open Music Theory (viva.pressbooks.pub/openmusictheory)'
const SISKIND = 'Jeremy Siskind, Jazz Piano Fundamentals and Playing Solo Jazz Piano'
const AEBERSOLD = 'Jamey Aebersold, How to Play Jazz and Improvise (Volume 1)'

// ---------- Baroque preludes (Unit 11) ----------

const MORTENSEN = "John Mortensen, The Pianist's Guide to Historic Improvisation (2020), ch. 2"
const GROSS = 'Austin Gross, The Improvisation of Figuration Preludes (Journal of Music Theory Pedagogy 27, 2013)'
const CAMUS = 'Kellian Camus, Improvise ton premier prélude, comme Bach'

/** The prelude exercise a step plays (exerciseBuilder.ts, family prelude), if any. */
function preludeOf(step: LessonStep): ExerciseSpec | null {
  const spec = step.link?.exercise ? readSpec(step.link.exercise) : null
  return spec?.family === 'prelude' ? spec : null
}

/** Whether a step plays a prelude exercise of one of some sections, in a mode. */
const playsSection = (mode: Mode, ...sections: Section[]) => (step: LessonStep) => {
  const spec = preludeOf(step)
  return !!spec && spec.mode === mode && sections.includes(spec.section)
}

/**
 * A card of a prelude section in each mode (written in C major or C minor, moved to the step's key
 * by the page), its chords in boxes with their Roman numerals when they are given. The section
 * itself, on a staff, is the picture of what to do (stepPictures.ts).
 */
function sectionCards(id: string, title: string, text: Record<Mode, string[]>, sections: Section[], numerals: Record<Mode, string[]> | null, source: string): TheoryCard[] {
  return (['major', 'minor'] as const).map((mode) => ({
    id: `baroque-${id}-${mode}`, title: mode === 'major' ? title : `${title}, in minor`, text: text[mode],
    source, match: playsSection(mode, ...sections),
    ...(numerals ? { progression: { chords: sectionChords(sections[0], mode).map(chordName), numerals: numerals[mode] } } : {}),
  }))
}

/** The card of a figuration, on the steps that play it (the figuration, on a staff, is the picture of what to do). */
function textureCard(texture: Texture, title: string, text: string[], source: string): TheoryCard {
  return { id: `texture-${texture}`, title, text, source, match: (step: LessonStep) => preludeOf(step)?.texture === texture }
}

const MODES_BOTH = ['major', 'minor'] as const
const CALLAHAN = 'Michael Callahan, Improvising Motives (Integral 24, 2010), after Wiedeburg'
const GJERDINGEN = 'Robert Gjerdingen, Music in the Galant Style (2007)'

/**
 * The card of a path to a neighbouring key (toKey), one for each mode, key and path: the journey
 * in block chords (written from C major or C minor), and how the path is made.
 */
function pathCards(): TheoryCard[] {
  const words: Record<Path, string> = {
    cadence: 'The quick way is the new key\'s own ii-V-I, played after the opener: its V7 brings the new key\'s own note, and its I arrives. Then the opener again, in the new key.',
    march: 'The scenic way is the march: from the tonic the chords fall in fifths, but from the first step they are the chords of the new key, and the march stops at its V7. Camus\'s rule: think from the key you are going to, and bring in its new note as soon as you can. Some paths are three chords long, others go round the whole circle.',
  }
  return MODES_BOTH.flatMap((mode) => (Object.keys(TARGETS) as Target[]).flatMap((target) => (Object.keys(PATHS) as Path[]).map((path): TheoryCard => ({
    id: `path-${mode}-${target}-${path}`, title: `To a neighbouring key, ${PATHS[path]}`, source: CAMUS,
    text: [mode === 'major'
      ? 'The neighbouring keys of a key are the five whose scales differ from it by one note at most: its dominant and subdominant keys, its relative, and their relatives. From {C} major: {G} major, {F} major, {A} minor, {E} minor and {D} minor.'
      : 'The neighbouring keys of a key are the five whose scales differ from it by one note at most: its dominant and subdominant keys, its relative, and their relatives. From {C} minor: {G} minor, {F} minor, {E♭} major, {B♭} major and {A♭} major.', words[path]],
    match: (step) => { const spec = preludeOf(step); return !!spec && spec.section === 'toKey' && spec.mode === mode && spec.target === target && spec.path === path },
  }))))
}

const BAROQUE: TheoryCard[] = [
  {
    id: 'own-figuration', title: 'Making up a figuration', source: MORTENSEN,
    match: (step) => step.kind !== 'listen' && !!preludeOf(step) && step.link?.leftHand === 'beats',
    text: ['A figuration is a way of breaking a chord: the notes of the chord one after another, in an order and a rhythm. Choose an order for your right hand\'s three notes (low, middle, top; top, middle, low; low, top, middle...) and a rhythm (eighth notes, sixteenths, triplets), and keep them for a whole section: Bach\'s figuration preludes keep one pattern from the first bar of a section to its last.',
      'Three rules keep it in style: the bass is always your lowest note, and you strike it when the chord changes; each chord gets all its notes; and from one chord to the next the right hand keeps its shape, each finger moving to the nearest note.'],
  },
  textureCard('broken', 'The figuration: broken chords, up and back',
    ['The simplest figuration: the three voices of the right hand low, middle, top, middle, in even eighth notes, twice in a bar, over the bass held by the left hand. Pianists call the left-hand version of this shape an Alberti bass; here the right hand plays it, above the bass.'], GROSS),
  textureCard('bach', "The figuration: Bach's figure",
    ['The figuration of the Prelude in C major of the Well-Tempered Clavier, Book I: in each half bar the bass on the beat, a short wait, then the three upper voices up twice in sixteenth notes. Bach writes the bass twice in each bar, on beats 1 and 3, and the same pattern in all 35 bars of the prelude.',
      'His notebook for his son Wilhelm Friedemann (1720) has a simpler first version of the same prelude: pupils learnt the pattern from it before they made up their own.'], GROSS),
  textureCard('neighbour', 'The figuration: a neighbour note',
    ['Up and back, with one note added: after the top voice, the note a step above it, then the top voice again. That note is not in the chord: it decorates the top voice and comes back to it at once, a neighbour note. It is the first step from broken chords towards melody, and Gross gives it as the next figuration after plain arpeggios.',
      'Keep it light and keep it a step: the note above is taken from the key\'s scale, or from the chord when the chord brings a note of its own ({B♭} over {C7}).'], GROSS),
  ...sectionCards('opener', "Bach's opener: a ii-V-I over the tonic", {
    major: ['The four chords that open the Prelude in C major of the Well-Tempered Clavier: I, ii7 over the tonic in the bass, V7 with its 3rd in the bass, I. The ii-V-I is in it, laid out so that the bass hardly moves ({C, C, B, C}) and the top voice goes a step up and back ({E, F, F, E}).',
      'Mortensen calls it the "Page One" opener and starts his students with it: in block chords first, then in all twenty-four keys, then with figurations.'],
    minor: ['The opener in a minor key: i, iiø7 over the tonic, V7 with its 3rd (the raised leading note) in the bass, i. It is the minor ii-V-i laid out like the major opener, the top voice a step up and back.',
      'Camus starts his course with it in A minor (A−, Bø7/A, E7/G♯, A−): the {G♯} in the bass, a half step below the tonic, pulls up to it.'],
  }, ['opener'], { major: ['I', 'ii7', 'V7', 'I'], minor: ['i', 'iiø7', 'V7', 'i'] }, MORTENSEN),
  ...sectionCards('pedal', 'The opener over a pedal', {
    major: ['A pedal is a bass note held while the chords change over it (an organist holds it with a foot). Over a tonic pedal the ii7 and the V7 rub against the bass, and the rub makes the return of the tonic sound like coming home. Over the V7 the right hand takes its 3rd, since the bass no longer plays it.',
      'Gross gives this opener with a rising top voice as the second of Bach\'s two ways to begin a prelude over the tonic.'],
    minor: ['The minor opener over a tonic pedal: i, iiø7, V7 and i, all over the tonic in the bass. The V7 rubs against the held tonic before the tonic chord comes back.'],
  }, ['pedal'], { major: ['I', 'ii7', 'V7', 'I'], minor: ['i', 'iiø7', 'V7', 'i'] }, GROSS),
  ...sectionCards('march', 'The march round the circle of fifths', {
    major: ['A march (a sequence) repeats one move, a step lower each time. Here every chord of the key falls a fifth to the next: Imaj7, IVmaj7, viiø7, iii7, vi7, ii7, V7, I, the jazz diatonic cycle. The bass falls a fifth and climbs a fourth in turn; in the right hand the 7th of each chord falls a step to the 3rd of the next, and the other voices stay or move a step.',
      'Mortensen notes that a circle progression on its own already makes a good figuration prelude; Camus uses it to travel from one key to another.'],
    minor: ['The march in a minor key: i7, iv7, ♭VII7, ♭IIImaj7, ♭VImaj7, iiø7, V7, i. Its last three chords are the minor ii-V-i, and the raised leading note comes only with the V7.'],
  }, ['march'], { major: ['Imaj7', 'IVmaj7', 'viiø7', 'iii7', 'vi7', 'ii7', 'V7', 'I'], minor: ['i7', 'iv7', '♭VII7', '♭IIImaj7', '♭VImaj7', 'iiø7', 'V7', 'i'] }, MORTENSEN),
  ...sectionCards('cadence', 'The stretched cadence', {
    major: ['A ii-V-I made longer, so that the arrival is felt: ii7, then the tonic chord over the 5th in the bass (it sounds here like the dominant held back), V7sus4 with the tonic held over, V7 as that note falls a step, and I. A note held over and falling a step is a suspension; this one is the 4-3 of the harmony books.',
      'Camus calls it "making the cadence last"; Gross describes the same moment of Bach\'s preludes, over a dominant pedal, with its 4-3 suspension.'],
    minor: ['The stretched cadence in minor: iiø7, the tonic chord over its 5th, V7sus4, V7, i. The suspension falls onto the raised leading note.'],
  }, ['cadence', 'close'], { major: ['ii7', 'I/5', 'V7sus4', 'V7', 'I'], minor: ['iiø7', 'i/5', 'V7sus4', 'V7', 'i'] }, CAMUS),
  ...sectionCards('ending', 'The ending over a tonic pedal', {
    major: ['A prelude ends over a held tonic, as it began: I, I7, IV over the tonic, V7 over the tonic, I. An inner voice walks ♭7, 6, 7, 8 ({B♭, A, B, C} in {C}): it leans down to the IV, then climbs back to the tonic. Bach ends his preludes in C major and C minor this way.'],
    minor: ['The ending of a minor prelude over a held tonic: i, I7, iv over the tonic, V7 over the tonic, and a major I to finish. A minor piece ending on a major chord has a Picardy third: Bach ends nearly every minor prelude with one.'],
  }, ['ending', 'close'], { major: ['I', 'I7', 'IV', 'V7', 'I'], minor: ['i', 'I7', 'iv', 'V7', 'I'] }, GROSS),
  {
    id: 'own-voices', title: 'Improvising two voices', source: CAMUS,
    match: (step) => step.kind !== 'listen' && !!preludeOf(step) && step.link?.route === ROUTES.freeImprovisation,
    text: ['Begin with the skeleton: on each chord a 3rd of two of its notes on beat 1, the same notes as a 6th on beat 3. When that flows, fill the gaps with passing notes, and end each chord with a note a step from the next chord\'s first note, so that every line leads somewhere.',
      'On the beats, keep to 3rds and 6ths between the voices: they are the sweetest intervals. Avoid two voices moving in octaves or fifths together, which makes them sound like one; Camus stops himself when he slips into an octave. The colours of Free Improvisation show the chord\'s notes: let the beats land on them.'],
  },
  textureCard('swap', 'Two voices: a 3rd turned into a 6th',
    ['On each chord, two of its notes a 3rd apart, then the same two notes as a 6th: the upper note moved below the lower one. A 3rd turned upside down is a 6th; the two voices exchange their notes, and the upper one already moves like a melody.',
      'Camus starts his two-voice improvisations this way, over the minor ii-V-i in D minor, before he adds any other note.'], CAMUS),
  textureCard('passing', 'Two voices: passing notes',
    ['Between the two notes of the upper voice, a 3rd apart, the note of the scale in between: a passing note. It is not in the chord; it passes, on a weak beat, from one chord note to the next, while the lower voice holds.'], CAMUS),
  textureCard('four', 'Two voices: four notes, aiming at the next chord',
    ['Four notes to each chord: the 3rd\'s upper note, the passing note, the lower note, and a note a step from the next chord\'s first note. Wiedeburg, a teacher of Bach\'s time, taught diminution by the note aimed at: the question is never "which note now?" but "which note do I go to?"; a figure is defined by where it ends.'], CALLAHAN),
  ...pathCards(),
  ...MODES_BOTH.map((mode): TheoryCard => ({
    id: `route-${mode}`, title: 'A journey round the neighbouring keys', source: CAMUS, match: playsSection(mode, 'route'),
    text: ['The plan of a longer prelude: the opener at home, then for each neighbouring key a path to it (a ii-V-I, or the march) and its opener, and at last the stretched cadence and the ending at home. The journey here visits four keys, in the order Camus plays them, and comes home from the last one, whose chord leads to the home key\'s ii.',
      'Each box below is one stop of the journey: its key and its place in the home key.'],
    progression: mode === 'major'
      ? { chords: ['C', 'G', 'A−', 'F', 'D−', 'C'], numerals: ['I', 'V', 'vi', 'IV', 'ii', 'I'] }
      : { chords: ['C−', 'E♭', 'G−', 'F−', 'A♭', 'C−'], numerals: ['i', 'III', 'v', 'iv', 'VI', 'i'] },
  })),
  ...sectionCards('falling', 'The falling bass', {
    major: ['The bass walks down the scale, I to ii, the chords alternating root position and the 3rd in the bass: I, V6, vi, iii6, IV, I6, then ii7 V7 I. Pachelbel built his Canon on it; Gjerdingen calls its opening the Romanesca, one of the most common ways to begin in the 18th century.'],
    minor: ['The falling bass in minor: i, V6 (the raised leading note in the bass), VI, III6, iv, i6, iiø7, V7, i. A bass falling step by step in minor is the sound of the Baroque lament.'],
  }, ['falling'], { major: ['I', 'V6', 'vi', 'iii6', 'IV', 'I6', 'ii7', 'V7', 'I'], minor: ['i', 'V6', 'VI', 'III6', 'iv', 'i6', 'iiø7', 'V7', 'i'] }, GJERDINGEN),
  ...sectionCards('rising', 'The rising sequence (the Monte)', {
    major: ['Each chord is preceded by its own dominant 7th, with its 3rd in the bass, so the bass climbs by half steps: I, V7 of IV, IV, V7 of V, V, V7, I. Riepel (1755) named it the Monte, the mountain; Gjerdingen counts it among the schemata of the galant style. These are the secondary dominants of Unit 2.'],
    minor: ['The rising sequence in minor: i, V7 of iv, iv, V7 of V, V, V7, i.'],
  }, ['rising'], { major: ['I', 'V7/IV', 'IV', 'V7/V', 'V', 'V7', 'I'], minor: ['i', 'V7/iv', 'iv', 'V7/V', 'V', 'V7', 'i'] }, GJERDINGEN),
  ...MODES_BOTH.map((mode): TheoryCard => ({
    id: `pivot-${mode}`, title: 'A chord shared by two keys', source: CAMUS, match: playsSection(mode, 'pivot'),
    text: [mode === 'major'
      ? 'To go to the dominant key, hear the tonic chord as the IV of the new key: in {C}, the {C} chord is also the IV of {G}, so {A−7 D7 G}, the ii-V-I of {G}, follows it naturally. A chord that belongs to both keys is a pivot. The way home is the march, starting from that same {C}.'
      : 'To go to the minor dominant key, hear the tonic chord as the iv of the new key: in {C} minor, the {C−} chord is also the iv of {G} minor, so {Aø7 D7 G−}, the minor ii-V-i of {G} minor, follows it naturally. A chord that belongs to both keys is a pivot. The way home is the march, from {C−7} round the circle to {G7} and {C−}: the plan of Camus\'s second video, which he plays in D minor.'],
    progression: mode === 'major'
      ? { chords: ['C D−7 G7', 'C', 'A−7 D7 G', 'Cmaj7 Fmaj7 Bø7 E−7', 'A−7 D−7 G7 C'], numerals: ['I ii V', 'I = IV of V', 'ii V I of V', 'the march', 'home'] }
      : { chords: ['C− Dø7 G7', 'C−', 'Aø7 D7 G−', 'C−7 F−7 B♭7 E♭maj7', 'A♭maj7 Dø7 G7 C−'], numerals: ['i ii V', 'i = iv of v', 'ii V i of v', 'the march', 'home'] },
  })),
  ...(['major', 'minor'] as const).map((mode): TheoryCard => {
    const chords = sectionChords('prelude', mode).map(chordName)
    return {
      id: `prelude-plan-${mode}`, title: 'The plan of a prelude', source: GROSS, match: playsSection(mode, 'prelude'),
      text: ['{C}@ P@ {E}@ Bach, after his father\'s teaching, gives a plan in four parts for improvising a prelude: begin over the tonic, travel, hold the dominant, end over the tonic. This prelude follows it in 17 bars: the opener (4 bars, over the tonic), the march (4 bars, travelling round the circle of fifths), the stretched cadence (4 bars, holding the dominant) and the ending (5 bars, over the tonic).',
        'Mortensen builds his first preludes from the same parts: an opener, a sequence, a cadence and an ending, each in a figuration of its own.'],
      progression: { chords: [[0, 4], [4, 8], [8, 12], [12, 17]].map(([from, to]) => chords.slice(from, to).join(' ')), numerals: ['opener', 'march', 'cadence', 'ending'] },
    }
  }),
]

export const THEORY: TheoryCard[] = [
  ...BAROQUE,
  // ---------- Progressions ----------
  {
    id: 'cadences', title: 'Home and away: I, IV and V', match: (step) => mentions('I-IV-V', 'IV-V-I')(step) || (step.kind === 'ear' && mentions('cadence')(step)),
    text: ['The three main chords of a key are built on its 1st, 4th and 5th notes: I, the tonic, is home; V, the dominant, pulls most strongly back home; IV, the subdominant, moves away from home more gently. In {C} they are {C, F} and {G}. Folk songs, the blues and rock are built on these three chords alone.',
      'A cadence is the way a phrase ends. Ending on I (V-I, or IV-V-I) sounds finished, like a full stop; ending on V (I-IV-V) sounds open, like a question. Listening for where a progression ends, at home or away, is the first skill of naming progressions by ear.'],
    progression: { chords: ['C', 'F', 'G7', 'C'], numerals: ['I', 'IV', 'V7', 'I'] }, source: OMT,
  },
  {
    id: 'iiVI', title: 'The ii-V-I', match: (step) => /ii-V-I in all keys|ii-V-I shells/.test(step.title),
    text: ['The ii-V-I is the most common progression in jazz: the minor 7th chord on the 2nd degree of the key, the dominant 7th on the 5th degree, then the tonic. Each root falls a 5th to the next ({D, G, C} in the key of {C}).',
      'Its guide tones move by a half step or stay where they are: the 7th of {D−7} ({C}) falls to the 3rd of {G7} ({B}), and the 7th of {G7} ({F}) falls to the 3rd of {Cmaj7} ({E}). This smooth movement is what makes the progression sound so natural.'],
    progression: { chords: ['D−7', 'G7', 'Cmaj7'], numerals: ['ii', 'V7', 'I'] },
    abc: staff('"D-7"F4 | "G7"F4 | "Cmaj7"E4 |]\nw: 3rd 7th 3rd', '1/4'), source: LEVINE_THEORY,
  },
  {
    id: 'minorIIVI', title: 'The minor ii-V-i', match: titled('Minor ii-V'),
    text: ['In a minor key, the ii chord is half-diminished and the V chord takes the ♭9 (and often the ♭13) from the minor key: in {C} minor, {Dø7 G7♭9 C−6}.',
      'A good line aims for the ♭9 of the V ({A♭} over {G7♭9}) and lets it fall a half step onto the 5th of the i ({G}).'],
    progression: { chords: ['Dø7', 'G7♭9', 'C−6'], numerals: ['iiø7', 'V7♭9', 'i'] }, source: LEVINE_THEORY,
  },
  {
    id: 'blues12', title: 'The 12-bar jazz blues', match: titled('Jazz blues'),
    text: ['The 12-bar blues has three lines of four bars. The first line stays on the I7 (with the IV7 in bar 2), the second goes to the IV7 for two bars and back to the I7, and the third is a ii-V-I followed by a turnaround.',
      'Every chord of a blues is a dominant 7th chord, even the I: the blues lives between major and minor.',
      'The blues came from African-American folk music around 1900, and jazz musicians have played it ever since: its form is so well known that musicians who have never met can play a blues together at a jam session without a sheet. The jazz blues keeps the old three-chord plan and adds the ii-V and the turnaround, which Unit 3 explains.'],
    progression: { chords: ['F7', 'B♭7', 'F7', 'F7', 'B♭7', 'B♭7', 'F7', 'D7', 'G−7', 'C7', 'F7 D7', 'G−7 C7'],
      numerals: ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'VI7', 'ii', 'V7', 'I VI', 'ii V'] }, source: AEBERSOLD,
  },
  {
    id: 'minorBlues', title: 'The minor blues', match: (step) => step.title.startsWith('Minor blues') || step.title.includes('minor blues'),
    text: ['{A} minor blues has twelve bars in a minor key: the i−7 for four bars, the iv−7 for two, the i−7 for two, then the ♭VI7 and the V7, back to the i, and a minor ii-V to turn around.',
      'The minor pentatonic and blues scale of the key fit every chord. To follow the chords more closely, play Dorian over the minor chords and the ♭9 over the V7.'],
    progression: { chords: ['C−7', 'F−7', 'C−7', 'C−7', 'F−7', 'F−7', 'C−7', 'C−7', 'A♭7', 'G7♭9♭13', 'C−7', 'Dø7 G7'],
      numerals: ['i', 'iv', 'i', 'i', 'iv', 'iv', 'i', 'i', '♭VI7', 'V7', 'i', 'iiø V'] }, source: 'Kerry Politzer, Beginning Jazz Piano',
  },
  {
    id: 'turnaround', title: 'The turnaround', match: (step) => /I-vi-ii-V|I-VI7-ii-V|iii-VI-ii-V/.test(step.title) || (!step.link?.frame && mentions('turnaround')(step)),
    text: ['A song usually ends its chorus on the tonic, but in jazz the music goes round again for the next chorus. A turnaround fills the last two bars, where the tonic would just sit, with chords that "turn around" to the top of the song: I vi ii V ({Cmaj7 A−7 D−7 G7} in {C}), or iii VI ii V. The word also names the same chords wherever they come, as the end of the blues and the A section of Rhythm Changes.',
      'Each chord\'s root falls a 5th to the next one, the strongest move in harmony, and the last two chords are a ii-V, the most common move in jazz (you met it as the ii added before a long V7; Unit 3 is all about it). The vi and the iii can be turned into dominant chords (VI7, III7) to pull harder towards the next chord: these are secondary dominants.'],
    progression: { chords: ['Cmaj7', 'A−7', 'D−7', 'G7'], numerals: ['I', 'vi', 'ii', 'V7'] }, source: LEVINE_THEORY,
  },
  {
    id: 'rhythmChanges', title: 'Rhythm Changes', match: titled('Rhythm changes'),
    text: ['Rhythm Changes are the chords of George Gershwin\'s I Got Rhythm, the most played form in jazz after the blues. Its A section is a string of turnarounds: I vi ii V, iii VI ii V, then I I7 IV ♯iv° and a last turnaround.',
      'Bebop musicians of the 1940s wrote dozens of new melodies over these chords (Anthropology, Oleo, Moose the Mooche), so learning them once opens a whole repertoire. The B section, the bridge, is a chain of dominant 7ths a 4th apart (in {B♭}: {D7 G7 C7 F7}), each a secondary dominant of the next.'],
    progression: { chords: ['B♭ G−7', 'C−7 F7', 'D−7 G7', 'C−7 F7', 'B♭ B♭7', 'E♭ E°7', 'D−7 G7', 'C−7 F7'],
      numerals: ['I vi', 'ii V', 'iii VI', 'ii V', 'I I7', 'IV ♯iv°', 'iii VI', 'ii V'] }, source: LEVINE_THEORY,
  },
  // ---------- Substitutions ----------
  {
    id: 'addII', title: 'Adding the ii before a long V7', match: (step) => playsSub('addII')(step) || step.title.startsWith('V7 with its ii added'),
    text: ['A V7 chord that lasts two bars or more can share its time with its own ii chord, the minor 7th chord built a 5th above its root. Two bars of {G7} become a bar of {D−7} and a bar of {G7}; four bars of {G7} become two of each. The song gains a ii-V without losing its sound, because the ii simply prepares the V.',
      'Each box below is one bar: first the chords as written, then the same two bars with the ii added. Listen to both and hear how the ii makes the V sound like an arrival.',
      'The ii-V is the most common move in jazz: almost every standard is a chain of them. Unit 3 is devoted to it; here, just hear how the minor chord prepares the dominant.'],
    progression: { chords: ['G7', 'G7', '→', 'D−7', 'G7'], numerals: ['V7', 'V7', '', 'ii', 'V7'] }, source: LEVINE_THEORY,
  },
  {
    id: 'secondary', title: 'Secondary dominants', match: (step) => playsSub('secondary')(step) || step.title.includes('secondary dominants'),
    text: ['A dominant 7th chord pulls strongly towards the chord a 5th below it: {G7} towards {C}. Any chord of a key can be given that pull: put its own dominant 7th before it, the chord built on the note a 5th above it. {A7} leads to {D−7}, {D7} to {G7}. These borrowed dominants are called secondary dominants: written VI7 ("the V7 of ii") or II7 ("the V7 of V").',
      'Each brings a note from outside the key ({C♯} in {A7}, {F♯} in {D7}) that sits a half step below the root of the next chord and leads to it. In a turnaround, I vi ii V becomes I VI7 II7 V7: a chain of dominants, each one resolving to the next. Songs of the 1920s and 30s, such as Sweet Georgia Brown, are full of such chains.',
      'In the ii-V-I that Unit 3 studies, the same idea turns the ii into a dominant: {D−7 G7 C} becomes {D7 G7 C}, II7 V7 I.'],
    progression: { chords: ['C', 'A7', 'D7', 'G7'], numerals: ['I', 'VI7 (V7/ii)', 'II7 (V7/V)', 'V7'] }, source: `${OMT}, applied chords`,
  },
  {
    id: 'tritone', title: 'The tritone substitution', match: (step) => playsSub('tritone')(step) || step.title.includes('tritone substitution'),
    text: ['A dominant 7th chord can be replaced by the dominant 7th a tritone away: {G7} by {D♭7}. The two chords share their 3rd and 7th ({B} and {F}; {D♭7} spells them {C♭} and {F}), so the guide tones resolve in the same way, while the bass now slides down by half steps ({D, D♭, C}).',
      'Why use it: the bass line moves by half steps instead of jumps, and the new chord brings a surprising colour that still leads home. It is everywhere in bebop and later jazz; Dizzy Gillespie and Thelonious Monk used it constantly.'],
    progression: { chords: ['D−7', 'D♭7', 'Cmaj7'], numerals: ['ii', '♭II7', 'I'] },
    abc: staff('"G7"[FB]2 "Db7"[F_c]2 | "Cmaj7"[EB]4 |]'), source: `${LEVINE}, ch. 6`,
  },
  {
    id: 'passingDim', title: 'The passing diminished chord', match: (step) => playsSub('passingDim')(step) || step.title.includes('passing diminished'),
    text: ['A diminished 7th chord a half step below a minor chord leads up into it: {C C♯°7 D−7}. {C♯°7} is in fact {A7♭9} without its root, a dominant of {D−7} in disguise.',
      'It can also replace the vi of I vi ii V ({C C♯°7 D−7 G7}), as in many versions of Rhythm Changes.'],
    progression: { chords: ['C', 'C♯°7', 'D−7', 'G7'], numerals: ['I', '♯I°7', 'ii', 'V7'] }, source: `${OMT}, embellishing diminished chords`,
  },
  {
    id: 'alteredDominant', title: 'Altered dominants', match: (step) => playsSub('altered')(step) || /V7♭9/.test(step.title) || step.title.includes('with alterations'),
    text: ['A dominant chord going to its I can take a ♭9, and also a ♭13 when it goes to a minor chord: {G7♭9} to {C, G7♭9♭13} to {C} minor. These notes sit a half step away from notes of the next chord and resolve onto them, which adds tension and release.',
      'In rootless voicings, the ♭9 takes the place of the 9th and the ♭13 the place of the 13th.'],
    progression: { chords: ['D−7', 'G7♭9', 'Cmaj7'], numerals: ['ii', 'V7♭9', 'I'] }, source: `${LEVINE}, ch. 8`,
  },
  // ---------- Scales ----------
  {
    id: 'major', title: 'The major scale (Ionian)', match: titled('Ionian'),
    text: ['The major scale has seven notes, separated by the steps whole, whole, half, whole, whole, whole, half. In C it uses only the white keys. Its 1st, 3rd, 5th and 7th notes form the major 7th chord ({C E G B}, a chord you will build in the coming weeks), which is why the scale fits that chord.',
      'Listen to the 4th ({F} over {Cmaj7}): it rubs against the 3rd of the chord. Compare holding it with letting it move on to {E} or {G}: held, the tension asks for a resolution; moving, it passes unnoticed. Both are choices; hear which one you want.',
      'Why learn it first: every other scale of this course is described by how it differs from it (Dorian lowers its 3rd and its 7th, Mixolydian only its 7th), and the melodies of most standards are built on it. In jazz it is the scale of the I chord, the tonic, where a phrase comes to rest.'],
    abc: staff('"Cmaj7"C D E F | G A B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'aeolian', title: 'Aeolian and Dorian: one note apart', match: titled('Aeolian'),
    text: ['Aeolian is the natural minor scale: on {C, C D E♭ F G A♭ B♭}, the notes of {E♭} major started from its 6th note. Dorian is the same scale with a natural 6th: {C D E♭ F G A B♭}. Every other note is shared.',
      'That 6th is the characteristic note: over a long minor chord it alone decides whether the music sounds dark ({A♭}, Aeolian) or bright and modern ({A}, Dorian). Modal jazz such as So What is Dorian, so a modal solo keeps returning to the natural 6th.'],
    abc: staff('"C-7"C D _E F | G _A _B c | "C-7"C D _E F | G =A _B c |]\nw: * * * * * ♭6 * * * * * * * ♮6'), source: LEVINE_THEORY,
  },
  {
    id: 'dorian', title: 'Dorian: the scale of the minor 7th chord', match: mentions('Dorian'),
    text: ['Dorian is a minor scale with a natural 6th: on {C}, it is {C D E♭ F G A B♭}. It has exactly the notes of the {B♭} major scale, started from its 2nd note. This is why it fits the ii chord of a key so well: over {D−7} in the key of {C}, Dorian uses only the notes of {C} major.',
      'Its 6th (A over {C−7}) is the note that gives the minor 7th chord its jazz colour. Dorian is the scale of the ii in a ii-V-I, and of the long minor chords in modal tunes such as So What.',
      'Compared with the major scale, Dorian lowers two notes, the 3rd and the 7th ({E♭} and {B♭} on {C}); compared with the natural minor scale, it raises one, the 6th. It is the first minor sound of the course because it is the one jazz uses most: you will hear it over every ii chord of Unit 3.'],
    abc: staff('"C-7"C D _E F | G A _B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'mixolydian', title: 'Mixolydian: the scale of the dominant 7th chord', match: mentions('Mixolydian'),
    text: ['Mixolydian is the major scale with a flat 7th: on {C}, it is {C D E F G A B♭}. It has the notes of the {F} major scale started from its 5th note, and it contains the whole dominant 7th chord ({C E G B♭}).',
      'Over a V7 chord that goes to a major chord, Mixolydian is the simplest choice. As in the major scale, the 4th ({F} over {C7}) is best used as a passing note rather than held.',
      'It is one note away from the major scale, the 7th, lowered. Blues and early jazz live on it: in a blues every chord is a dominant 7th, so each chord takes its own Mixolydian, and the line changes a note or two as the chord changes ({B♭} over {C7}, {E♭} over {F7}).'],
    abc: staff('"C7"C D E F | G A _B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'blues', title: 'The blues scale', match: mentions('Blues scale', 'Blues licks'),
    text: ['The blues scale has six notes: the minor pentatonic with one extra note, the flat 5th, called the "blue note". On {C}, it is {C E♭ F G♭ G B♭}.',
      'Over a whole blues, the scale of the key works on every chord. Its minor 3rd ({E♭}) against the major 3rd of the chords ({E}) is the very sound of the blues. Slide from {E♭} to {E} as singers bend their notes, and use {G♭} as a passing note between {F} and {G}.',
      'It is the minor pentatonic with one more note, so everything you played last week still works. The minor 3rd over a major chord is a clash on paper but the most expressive sound of the style: Charlie Parker\'s blues heads, such as Now\'s the Time, are full of it.'],
    abc: staff('"C7"C _E F _G | =G _B c2 |]'), source: AEBERSOLD,
  },
  {
    id: 'minorPentatonic', title: 'The minor pentatonic scale', match: mentions('pentatonic'),
    text: ['The minor pentatonic scale has five notes and no half steps between them: on {C}, it is {C E♭ F G B♭} (the 1st, ♭3rd, 4th, 5th and ♭7th degrees). Because there are no half steps, none of its notes clash with each other.',
      'Over a minor 7th chord every note of the scale fits. Over a blues, it is the blues scale without its blue note. The major pentatonic ({C D E G A}) has the same shape started from the 6th note of the major scale.',
      'Why it comes before the other scales of the blues: five notes are easy to remember and to move to any key, and they are the vocabulary of blues singers and guitarists, from B. B. King to rock. Jazz pianists such as McCoy Tyner later used pentatonics over modern chords for their open, ringing sound.'],
    abc: staff('"C-7"C _E F G | _B c2 z |]'), source: AEBERSOLD,
  },
  {
    id: 'melodicMinor', title: 'The melodic minor scale', match: mentions('melodic minor'),
    text: ['Jazz musicians mean by melodic minor the major scale with a minor 3rd: on {C}, it is {C D E♭ F G A B}. It is a minor scale with a natural 6th and a natural 7th, smoother than the harmonic minor (no step and a half) and brighter than Dorian (its 7th is raised).',
      'Over a minor tonic chord ({C−6} or {C−maj7}) it is the usual choice. Its modes give the course two other scales: started on its 6th note it is Locrian ♮2, and started on its 7th it is the altered scale.'],
    abc: staff('"C-6"C D _E F | G A B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'harmonicMinor', title: 'The harmonic minor scale', match: titled('Harmonic minor'),
    text: ['The harmonic minor scale is the natural minor scale with its 7th degree raised by a half step: on {C}, it is {C D E♭ F G A♭ B}. The raised 7th ({B}) is the leading tone, a half step below the tonic, and it gives the V chord of a minor key its major 3rd ({G B D F}).',
      'The chords of the minor ii-V-i come from this scale: Locrian ♮2 is used over the half-diminished ii, and the scale\'s fifth mode, Phrygian dominant, over the V7.',
      'Its name comes from harmony: the raised 7th exists to give the V chord its leading tone. Between its 6th and 7th ({A♭} and {B}) lies a step and a half, the augmented 2nd, which gives the scale its "exotic" colour; melodies often avoid that gap, and jazz players prefer the melodic minor for lines over the tonic.'],
    abc: staff('"C-maj7"C D _E F | G _A =B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'phrygianDominant', title: 'Phrygian dominant: the V7 of a minor key', match: titled('Phrygian dominant'),
    text: ['Phrygian dominant is the fifth mode of the harmonic minor scale. Over {C7♭9} it is {C D♭ E F G A♭ B♭}: Mixolydian with a flat 9th and a flat 13th.',
      'The ♭9 ({D♭}) and the ♭13 ({A♭}) are notes of the minor key the V7 goes to ({F} minor). That is why they sound so natural before the i chord: the ♭9 falls a half step onto the 5th of the i.',
      'You may know its sound from flamenco and from Jewish klezmer music, where it is the main scale. In jazz it lives only on the V of a minor key, for a beat or two, before the line falls into the minor tonic.'],
    abc: staff('"C7b9"C _D E F | G _A _B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'locrian2', title: 'Locrian ♮2: the scale of the half-diminished chord', match: titled('Locrian'),
    text: ['Over {Cø7} ({C E♭ G♭ B♭}), the scale is {C D E♭ F G♭ A♭ B♭}: the Locrian mode with a natural 9th instead of a flat one. It is the sixth mode of the melodic minor scale (here {E♭} melodic minor).',
      'It is the scale of the ii chord in a minor ii-V-i. Its natural 9th ({D}) is the colour note that makes it sound less dark than plain Locrian.'],
    abc: staff('"Cm7b5"C D _E F | _G _A _B c |]'), source: LEVINE_THEORY,
  },
  {
    id: 'halfWhole', title: 'The half-whole diminished scale', match: titled('Half-whole'),
    text: ['The half-whole diminished scale has eight notes, alternating a half step and a whole step: on {C}, it is {C D♭ E♭ E F♯ G A B♭}. It contains the ♭9, the ♯9, the ♯11 and the natural 13th of a dominant chord.',
      'Use it over a 7♭9 chord that goes to a major chord, or over a dominant chord with a 13th written in the chart.',
      'It is symmetrical: its pattern repeats every minor 3rd, so {C, E♭, F♯} and {A} have the same scale, and there are only three different ones in all. Bebop players and Herbie Hancock use it for its bright tension over a dominant.'],
    abc: staff('"C7b9"C _D _E =E | ^F G A _B | c4 |]'), source: LEVINE_THEORY,
  },
  {
    id: 'altered', title: 'The altered scale', match: titled('Altered scale'),
    text: ['The altered scale contains every alteration of a dominant chord. Over {C7alt} it is {C D♭ D♯ E F♯ G♯ B♭}: the ♭9, the ♯9, the 3rd, the ♯11, the ♭13 and the ♭7. It has the same notes as the melodic minor scale a half step above the root ({D♭} melodic minor).',
      'It is the most tension a V7 can hold before it resolves. Aim each altered note at a note of the next chord a half step away, so that the tension is released.'],
    abc: staff('"C7alt"C _D ^D E | ^F ^G _B c |]'), source: LEVINE_THEORY,
  },
  // ---------- Left-hand patterns of the songs ----------
  // Each picture is the pattern as the band's piano plays it (songExcerpt.ts patternAbc), with the
  // count under each note; the words say the same thing
  pattern('open_fifths', 'The open 5th', 'The root with the 5th above it, both together, struck on beat 1 and on beat 3 and held for two beats each. Without the 3rd, the chord is neither major nor minor; the melody completes it.',
    ['C7', 'F7', 'C7']),
  pattern('charleston', 'The Charleston rhythm', 'The whole chord, its four notes close together (root, 3rd, 5th and 7th), struck on beat 1 and held to the middle of beat 2, then struck again, short, on the "and" of beat 2. Beats 3 and 4 are silent. Count "1, 2 and, 3, 4" out loud and play on "1" and on "and".',
    ['C7', 'F7', 'C7']),
  pattern('walking_bass', 'The walking bass', 'One note on every beat, like a bass player. Each bar starts on the root of its chord and walks up or down, mostly step by step through the chord\'s scale; the last note of the bar leads into the next root from a step or a half step away, sometimes with two eighth notes on beat 4.',
    ['D-7', 'G7', 'Cmaj7']),
  pattern('type_a_shells', 'Type A shells', 'Three notes: the root at the bottom, then the 3rd with the 7th above it (the 3rd under the 7th is what "Type A" means). The shell is struck on beat 1 and held to the middle of beat 2, then struck again on beat 3 for one beat.',
    ['D-7', 'G7', 'Cmaj7']),
  pattern('type_a_charleston', 'Type A shells in the Charleston rhythm', 'The whole shell (root, 3rd and 7th) struck on beat 1 and held to the middle of beat 2, then only its 3rd and 7th, short, on the "and" of beat 2. Beats 3 and 4 are silent.',
    ['D-7', 'G7', 'Cmaj7']),
  pattern('ragtime_bass', 'The ragtime (stride) bass', 'Four strikes a bar: a low root on beat 1, the whole chord in the middle of the keyboard on beat 2, the low 5th on beat 3, the chord again on beat 4. The hand jumps down and up on every beat: practise the jumps slowly, looking at the keys.',
    ['D-7', 'G7', 'Cmaj7']),
  pattern('rootless_charleston', 'Rootless voicings in the Charleston rhythm', 'Four notes without the root (the bass player plays it), with the 3rd or the 7th at the bottom, whichever moves least from the chord before: struck on beat 1 and held to the middle of beat 2, then again, short, on the "and" of beat 2.',
    ['D-7', 'G7', 'Cmaj7']),
  pattern('rootless_held', 'Held rootless voicings', 'Four notes without the root, struck on beat 1 and on beat 3 and held for two beats each, while the bass plays the roots. In a ballad let each one ring until the next.',
    ['D-7', 'G7', 'Cmaj7']),
  pattern('bossa_bass', 'The bossa nova left hand', 'Five strikes a bar, bass and chords taking turns: the root alone on beat 1, the chord on the "and" of 2, the 5th alone on beat 3, the root on beat 4, the chord on the "and" of 4. The eighth notes are straight, not swung: the "and" falls exactly halfway through the beat.',
    ['Cmaj7', 'D-7', 'G7']),
  pattern('fourths_from_ninth', 'Fourth chords from the 9th', 'Three notes a 4th apart, starting on the 9th of the chord, struck on beat 1 and held for the whole bar: {E A D} over {D−7, F B♭ E♭} over {E♭−7}.',
    ['D-7', 'Eb-7']),
  // ---------- Chords and voicings ----------
  {
    id: 'diatonic', title: 'The chords of the major scale', match: titled('Diatonic seventh chords'),
    text: ['Build a 7th chord on each note of the major scale, using only the notes of the scale, and you get seven chords: in {C, Cmaj7, D−7, E−7, Fmaj7, G7, A−7} and {Bø7}. They are numbered with Roman numerals by the note they start on: I, ii, iii, IV, V, vi and viiø (lower case for the minor chords).',
      'Every major key has the same seven qualities in the same order: major 7th on I and IV, minor 7th on ii, iii and vi, the one dominant 7th on V, half-diminished on vii. A progression named in numerals, such as ii-V-I, is therefore the same in every key: {D−7 G7 Cmaj7} in {C, G−7 C7 Fmaj7} in {F}.'],
    progression: { chords: ['Cmaj7', 'D−7', 'E−7', 'Fmaj7', 'G7', 'A−7', 'Bø7'], numerals: ['I', 'ii', 'iii', 'IV', 'V7', 'vi', 'viiø'] }, source: LEVINE_THEORY,
  },
  {
    id: 'triads', title: 'Triads', match: mentions('triads', 'root, the 3rd and the 5th'),
    text: ['A triad is three notes stacked in 3rds. A major triad has a major 3rd at the bottom and a minor 3rd on top ({C E G}); a minor triad has a minor 3rd at the bottom and a major 3rd on top ({C E♭ G}). Only the middle note, the 3rd, is different.',
      'Moving a triad by half steps or by 4ths through all twelve keys trains your hands to find every chord without having to think about it.',
      'Why they come first: the chords of the first units are triads with a 7th added, and the three notes of a triad (root, 3rd, 5th) are a simple, reliable choice over the chord they belong to. Notes are only one part of a phrase, though: how long they last, how high or low, where they fall in the bar and the silence around them matter as much.'],
    abc: staff('"C"[CEG] "Db"[_DF_A] "D"[D^FA] "Eb"[_EG_B] | "C-"[C_EG] "C#-"[^CE^G] "D-"[DFA] "Eb-"[_E_G_B] |]'), source: OMT,
  },
  {
    id: 'seventh', title: 'Seventh chords around the circle of 4ths', match: titled('7th chords in fourths', 'Dominant 7th chords'),
    text: ['A seventh chord adds another 3rd on top of a triad. {C7}, the dominant 7th chord, is a major triad with a minor 7th: {C E G B♭}. {Cmaj7} has a major 7th ({B}), and {C−7} is a minor triad with a minor 7th ({C E♭ G B♭}).',
      'Moving up by 4ths ({C7, F7, B♭7} and so on) follows the most common root movement in jazz: each chord acts as the V7 of the next one, like a chain of resolutions.'],
    abc: staff('"C7"[CEG_B] "F7"[FAc_e] "Bb7"[_B,DF_A] "Eb7"[_EG_B_d] |]'), source: LEVINE_THEORY,
  },
  {
    id: 'halfDiminished', title: 'The half-diminished chord', match: titled('Half-diminished'),
    text: ['A half-diminished chord is a minor 7th chord with a flat 5th: {Cø7} is {C E♭ G♭ B♭} (it is also written Cm7♭5). It is called half-diminished because only its triad is diminished; a fully diminished 7th chord would also lower the 7th.',
      'It is the ii chord of a minor key: in {C} minor, the minor ii-V-i is {Dø7 G7 C−}.'],
    abc: staff('"Cm7b5"[C_E_G_B] "Fm7b5"[F_A_c_e] "Bbm7b5"[_B,_D_F_A] |]'), source: LEVINE_THEORY,
  },
  {
    id: 'shells', title: 'Shell voicings', match: mentions('Shells', 'shells'),
    text: ['A shell voicing is three notes: the root at the bottom, with the 3rd and the 7th above it, the notes that say what kind of chord it is (the 5th is left out). It has two shapes: the 3rd under the 7th (Type A: {D F C} for {D−7}) or the 7th under the 3rd (Type B: {G F B} for {G7}).',
      'Through a ii-V-I the shapes alternate so that the hand hardly moves: {D F C, G F B, C E B}. The {F} of {D−7} stays as the 7th of {G7}, and the 7th of {G7} falls a half step to the 3rd of {C}. With the chord reduced to its essentials, the right hand is free for the melody or for a solo.'],
    abc: 'X:1\nL:1/2\nK:C clef=bass\n"D-7"[D,F,C]2 | "G7"[G,,F,B,]2 | "Cmaj7"[C,E,B,]2 |]\nw: A B A', source: SISKIND,
  },
  {
    id: 'rootless', title: 'Rootless voicings', match: titled('Rootless'),
    text: ['A rootless voicing has four notes and leaves out the root, which the bass player plays. It keeps the 3rd and the 7th and adds colour notes: the 9th and the 5th or the 13th. In position A the 3rd is at the bottom; in position B the 7th is at the bottom.',
      'Through a ii-V-I the positions alternate A, B, A, and each note moves by a step at most: {D−7} is {F A C E, G7} is {F A B E, Cmaj7} is {E G B D}. On an altered dominant, the ♭9 and the ♭13 replace the 9th and the 13th ({G7♭9♭13} is {F A♭ B E♭}).',
      'Bill Evans and Wynton Kelly made this the sound of jazz piano in the late 1950s. Why leave the root out: the bass player already plays it, and without it the left hand has room for the colour notes, the 9th and the 13th, in the middle of the keyboard, where they sound clear.'],
    abc: staff('"D-7"[FAce] "G7"[FABe] "Cmaj7"[EGBd] "G7b9b13"[F_AB_e] |]', '1/2'), source: `${LEVINE}, ch. 7 and 8`,
  },
  {
    id: 'twoHands', title: 'Two-hand voicings', match: titled('Two-hand voicings', 'Bossa comping'),
    text: ['Five notes over two hands: the left hand plays the root and the 7th, the right hand the 3rd, the 5th and the 9th above them. Over {D−7}: {D} and {C}, then {F, A} and {E}. The root stays at the bottom, and the 9th adds the colour of a band\'s pianist to the plain 7th chord.',
      'From chord to chord the right hand moves very little ({F A E}, then {B D A}, then {E G D}), so practise the left-hand jumps and let the right hand follow the nearest notes.'],
    abc: 'X:1\nL:1/2\n%%staves {RH LH}\nV:RH clef=treble\nV:LH clef=bass\n[V:RH]"D-7"[FAe]2 | "G7"[Bda]2 | "Cmaj7"[EGd]2 |]\n[V:LH][D,C]2 | [G,,F,]2 | [C,B,]2 |]',
    source: LEVINE,
  },
  {
    id: 'quartal', title: 'Quartal voicings', match: titled('Quartal'),
    text: ['Quartal voicings are chords built from 4ths instead of 3rds: over {D−7}, for example, {D G C} or {E A D}. They sound open and modern, and they are the sound of McCoy Tyner and of Bill Evans on So What.',
      'Moving the same shape up and down the Dorian scale colours a long minor chord without changing its harmony.'],
    abc: staff('"D-7"[DGc] [EAd] [FBe] [Gcf] |]', '1/2'), source: `${LEVINE}, the fourth chords`,
  },
  {
    id: 'arpeggios', title: 'Arpeggios: a chord one note at a time', match: titled('Arpeggios', 'chord tones in eighth notes', '1-3-5-7 up', '1-3-5-8 up'),
    text: ['An arpeggio plays the notes of a chord one after another, going up or down. Played through a progression, arpeggios put a chord tone on every beat, so the line spells out the changes.',
      'At the top of an arpeggio, turn round on the nearest note of the next chord rather than going back to its root: the line then flows from chord to chord.'],
    abc: staff('"D-7"D F A c "G7"B G F D | "Cmaj7"E G B d c4 |]', '1/8'), source: `${LEVINE_THEORY}; PianoFitness (github.com/PianoFitness/app)`,
  },
  // ---------- Styles ----------
  {
    id: 'bossa', title: 'The bossa nova rhythm', match: (step) => step.link?.style === 'bossa-nova',
    text: ['Bossa nova came from Brazil in the late 1950s (João Gilberto, Antônio Carlos Jobim). Unlike swing, its eighth notes are straight: two even halves of the beat. The piano and the guitar repeat a two-bar rhythm that falls partly on the beat and partly between the beats, while the bass rocks gently between the root and the 5th.',
      'The staff shows the two-bar rhythm of bossa comping. Bar 1: beat 1, the "and" of 2, beat 4. Bar 2: the "and" of 1, beat 3, the "and" of 4. Count the eighth notes "1 and 2 and 3 and 4 and" and clap only the written notes before you play them. Keep the chords short and soft: the bossa should whisper.'],
    abc: 'X:1\nL:1/8\nK:C\n"Cmaj7"[EGB]3 [EGB]3 [EGB]2 | z [EGB]3 [EGB]3 [EGB] | "D-7"[FAc]3 [FAc]3 [FAc]2 | z [FAc]3 [FAc]3 [FAc] |]\nw: 1 2& 4 1& 3 4& 1 2& 4 1& 3 4&', source: 'The band\'s Bossa Nova style; Mark Levine, The Jazz Piano Book, the bossa nova',
  },
  {
    id: 'ballad', title: 'Playing a ballad', match: (step) => step.link?.style === 'ballad',
    text: ['A ballad is a slow song, often a love song. With so few notes in each bar, every note is heard: play the melody as a singer would, connecting the notes and shaping each phrase so that it rises and falls.',
      'Let the left hand hold each voicing for its full length and use the sustain pedal lightly, lifting it at each new chord so the harmonies do not blur. In the long notes of the melody, count the beats inside you rather than rushing on to the next phrase.'],
    abc: staff('"Cmaj7"E4- | E2 D2 | "D-7"C4- | C2 "G7"B,2 |]'), source: SISKIND,
  },
  // ---------- Ways of working ----------
  {
    id: 'guideTones', title: 'Guide tones', match: mentions('guide tone'),
    text: ['The guide tones are the 3rd and the 7th of each chord: the notes that say whether a chord is major or minor, dominant or not. Played one per chord, they make a smooth line in which each note moves by a half step or stays where it is.',
      'A solo built on guide tones sounds the changes clearly even with very few notes, and it is the backbone you can decorate with other notes later.',
      'Jazz musicians learn them early because both hands use them: a pianist\'s left hand plays them as shell voicings (Unit 3), and an improviser who lands on them on the beat makes the chords heard even when the band stops.'],
    abc: staff('"D-7"F2 "G7"F2 | "Cmaj7"E4 | "D-7"c2 "G7"B2 | "Cmaj7"B4 |]'), source: 'Bert Ligon, Connecting Chords with Linear Harmony',
  },
  {
    id: 'eighths', title: 'Chord scales in eighth notes', match: titled('chord scales in eighth notes', 'Scale lines'),
    text: ['Play a line of eighth notes through the scale of each chord, starting each chord on one of its chord tones, on the beat. Swing the eighths as the band does: usually long-short, the second note of each pair a little late and a little lighter.',
      'Why: bebop lines, from Charlie Parker on, are mostly eighth notes. Playing the scale of each chord with a chord tone on each beat is how a line starts to follow the chords instead of one scale for everything.'],
    abc: staff('"D-7"D E F G A B c d | "G7"B A G F E D C B, |]', '1/8'), source: AEBERSOLD,
  },
  {
    id: 'backbeat', title: 'Swing: the weight on 2 and 4', match: titled('quarter notes on 2 and 4'),
    text: ['Listen for the drummer\'s hi-hat: in swing it closes on beats 2 and 4, and listeners snap their fingers there. Count all four beats while you tap only on 2 and 4, and keep the silent beats 1 and 3 just as steady. Can you still feel the pulse when nobody plays on a beat?',
      'Then listen again to how the players place and release their notes around those beats. Swing is more than an accent: it comes from how the beat is divided, how notes are attacked and let go, the tempo, and the way the players listen to one another. You will meet these one at a time; the backbeat is the first.',
      'Practise it away from the piano too: put on a swing record, snap on 2 and 4, and count 1 and 3 silently. When the snaps fall with the hi-hat without effort, the feel is there.'],
    abc: staff('"C7"z c z c | z c z c |]\nw: 2 4 2 4'), source: AEBERSOLD,
  },
  {
    id: 'offbeat', title: 'Swing and the off-beat', match: titled('every off-beat', 'groups of'),
    text: ['Jazz eighth notes swing: usually long-short, the note on the "and" of the beat, the off-beat, a little late and often accented. How late is not fixed: close to a triplet at a medium tempo, nearly even at a fast one, and every player has their own. Copy the band\'s feel rather than a formula.',
      'The off-beat is where jazz pushes forward: a note placed there, calmly, makes the line move.'],
    abc: staff('"C7"z c z c z c z c |]', '1/8'), source: AEBERSOLD,
  },
  {
    id: 'vocabulary', title: 'The words of jazz', match: (step) => step.id === 'w1-avalon1',
    text: ['A lead sheet is the melody on a staff with the chord symbols above it: the left hand is never written, you make it from the symbols. The changes are the chords of a song, and its form is how its bars are grouped: 12 bars for a blues, 32 bars in four phrases of 8 (AABA or ABAC) for most songs.',
      'One time through the form is a chorus. A common plan for a performance is the head (the melody) once, then choruses of improvisation over the same changes, then the head again; listen for the many exceptions on records (an intro, trading fours, a vamp at the end). Comping is accompanying, with chords in a rhythm; swing is the long-short feel of the eighth notes and the weight on 2 and 4.'],
    source: SISKIND,
  },
  {
    id: 'approach', title: 'Approach notes', match: mentions('half step below', 'approach note'),
    text: ['An approach note is a note just before a chord tone, a half step below it (or a step above it), played off the beat so that the chord tone lands on the beat. The approach note need not belong to the chord or to the key: it resolves at once, so the ear hears it as leading somewhere.',
      'Bebop players of the 1940s built their lines this way, and it is what makes a line sound like jazz rather than like a scale. Compare the passing note of the blues scale: a passing note goes between two notes; an approach note aims at one.'],
    abc: staff('"C"z ^D E2 | z ^F G2 | z B c2 |]\nw: * appr. E * appr. G * appr. C'), source: LEVINE_THEORY,
  },
  {
    id: 'motif', title: 'Motifs: one idea, developed', match: (step) => !step.link?.frame && mentions('motif', 'call and response', 'riff', 'same rhythm', 'one rhythm')(step),
    text: ['A motif is a short idea, a few notes or just a rhythm, that a solo repeats and changes: the same rhythm with new notes, the same notes a step higher, the idea answered by another. A listener remembers a solo built this way; a stream of new notes is forgotten at once.',
      'Call and response, one phrase answering another, comes from African-American work songs and church singing, and runs through the blues: a riff, a short phrase repeated while the chords change, is a motif in its simplest form (listen to Count Basie\'s band). Sonny Rollins is famous for building whole solos from one motif.'],
    source: 'Hal Crook, How to Improvise',
  },
  {
    id: 'embellish', title: 'Embellishing the melody', match: mentions('embellish', 'anticipation', 'quote'),
    text: ['Before jazz players invent new lines, they make the melody their own. Billie Holiday and Lester Young changed a tune just enough: a note placed early (anticipation) or late (delay), an approach note before it, a long note cut short. The tune stays recognisable, but it now swings and speaks in your voice.',
      'This is the bridge between playing a melody and improvising: the melody keeps you in the right place in the form, and the listener hears both the song and you. Quoting it in a solo, a few of its notes followed by your own, keeps that thread.'],
    source: 'Kelly and Rasmussen, A Guide to Exploring Jazz Improvisation, Module 4',
  },
  {
    id: 'modal', title: 'Modal jazz', match: (step) => step.link?.song === 'Modal Study' && (step.kind === 'improvise' || step.link?.leftHand === 'bass'),
    text: ['In 1959 Miles Davis recorded Kind of Blue, whose So What stays on one chord for 16 bars. In modal jazz a chord lasts so long that it stops leading anywhere: the scale, or mode, becomes the material, and the soloist shapes the music with rhythm, space and the characteristic note of the mode rather than by following changes.',
      'It is the opposite of the songs before it, where a chord lasts a bar or two and a line has to aim at the next one. Here the risk is sameness: motifs, phrases with rests between them, and a change of colour at the bridge keep the music moving.'],
    source: LEVINE,
  },
  {
    id: 'licks', title: 'Learning licks', match: (step) => /\blicks?\b/i.test(step.title) || step.link?.route === '/sightreading/licks',
    text: ['A lick is a short phrase of the jazz language. Learn it slowly, then in other keys, then over other chords. Use it in a solo, and then change it a little: that is how a borrowed phrase becomes your own.',
      'Approach notes (a half step below or above a chord tone) and enclosures (the note above, the note below, then the target) are what make lines sound like jazz.'],
    abc: staff('"Cmaj7"^D E z2 | F ^D E z |]\nw: approach * enclosure', '1/4'), source: AEBERSOLD,
  },
  {
    id: 'improvise', title: 'Improvising over a song', match: (step) => step.kind === 'improvise' && step.link?.route === ROUTES.freeImprovisation, tip: true,
    text: ['Start from the melody and from the tool of the week. Play little and leave space: one idea placed well is worth more than many notes.',
      'On the sheet, chord tones are in the ink colour, colour tones in green, approach tones in blue and outside notes in red.'],
    source: 'Hal Crook, How to Improvise',
  },
  {
    id: 'ear', title: 'Training the ear', match: (step) => step.kind === 'ear', tip: true,
    text: ['For a progression, listen to the bass first, and to the last chord: does the music end at home, on the tonic, or away from it? Sing the tonic before you answer.',
      'For a melody, find the tonic first, then hear each note as a degree of the key (1, 3, 5 and so on). Singing a melody back before you write it is the surest way to remember it.'],
    source: OMT,
  },
  {
    id: 'listen', title: 'Listening first', match: (step) => step.kind === 'listen', tip: true,
    text: ['Hear what you are going to play before you play it: the rhythm of the left hand and the places where the chords change. Sing or hum along with the bass line.'],
    source: SISKIND,
  },
  ...Object.entries(FRAMES).flatMap(([id, frame]) => frameCards(id, frame)),
  {
    id: 'introEnding', title: 'Intros and endings', match: (step) => !!step.link?.frame,
    text: ['An intro sets the key, the tempo and the feel, and leads into the first bar of the song; an ending tells everyone that the song is over. Most of them are a few bars of chords taken from the song itself, and four kinds cover most of what you will hear on records:',
      'The last bars of the song, played before the head (the easiest intro). A turnaround (I vi ii V), played once or twice. A vamp: one ii-V, usually the song\'s first, repeated until everyone is ready. A tag: the last ii-V of the song repeated two or three times before the final chord, often through iii VI ii V.',
      'Whatever the kind, keep the time steady, play little, and make the last bar of an intro lead clearly into the first note of the melody. On the final chord of an ending, add a colour note (the 6th or the 9th) and let it ring.'],
    source: LEVINE,
  },
  {
    id: 'record', title: 'Recording yourself', match: titled('Record'), tip: true,
    text: ['Listen to your recording the next day, with fresh ears. Check that the form and the time held, and note one idea you liked and one thing to work on. Recording yourself is the quickest teacher there is.'],
  },
]

/** The theory cards of a step, the most specific first (at most MAX_CARDS; none when it has no theory). */
export function theoryFor(step: LessonStep): TheoryCard[] {
  return THEORY.filter((card) => !card.tip && card.match(step)).slice(0, MAX_CARDS)
}

/** The advice on how to work that fits a step (listed under what to do). */
export function tipsFor(step: LessonStep): TheoryCard[] {
  return THEORY.filter((card) => card.tip && card.match(step))
}

/** A step's one-sentence summary: the first sentence of what it asks. */
export function summaryOf(step: LessonStep): string {
  const first = step.what[0] ?? ''
  return (first.match(/^.*?[.!?](\s|$)/)?.[0] ?? first).trim()
}

/** The books and pages a step comes from: its unit's source, then its theory cards' and tips' (each once). */
export function referencesOf(step: LessonStep): string[] {
  const unit = placeOf(step)?.unit
  return [...new Set([unit?.source, ...theoryFor(step).map((card) => card.source), ...tipsFor(step).map((card) => card.source)]
    .filter((source): source is string => !!source))]
}
