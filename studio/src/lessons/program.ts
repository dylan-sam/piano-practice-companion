// The Lessons tab's program: 61 weeks of 20 to 30 minutes a day for a pianist new to jazz, in nine
// jazz units, a review (Unit 10) and Baroque improvisation (Unit 11: figuration preludes on the
// ii-V-I); docs/LESSONS.md explains how it was built and where each idea comes from. Drills end with
// where they are used in the week's song, earlier songs come back as reviews, and recordings kept
// on some steps are compared on later ones.
// Units 1 to 3 and 5 end with a substitution week: one chord substitution, practised in an
// exercise, then heard, played and improvised over in the unit's song, once the song is learnt.
// The minor ii-V-i, the altered dominants and the minor blues have units of their own; intros and
// endings come back on several songs, and each unit's improvising brings one tool to build a solo.
// Each week has the four parts of a session: hands together, the song, improvising and ear
// training. Every step says what to do (a short list of actions: the explanations are in its
// theory, theory.ts), why, how long and when it is done, and opens the screen that practises it
// (lessonLink.ts). Nothing is locked.

import { ROUTES } from '../router'
import type { LessonLink } from './lessonLink'
import { SUBSTITUTIONS, type SubstitutionId } from '../music/substitutions'
import { FRAMES, frameText } from './introEndings'
import { prettyChordText } from '../music/chordText'
import { exerciseTitle, readSpec, specText } from '../exercises/builder/exerciseBuilder'
import type { Part } from '../engine/arrange'

/** The part of a session a step belongs to. */
export type StepKind = 'hands' | 'listen' | 'song' | 'improvise' | 'ear' | 'check'

export interface LessonStep {
  id: string // unique and stable: progress is kept by it
  kind: StepKind
  title: string
  what: string[] // what to do, one action a line, in order (the page numbers them)
  about?: string[] // the song's story and form, and a recording to hear, the first time a song comes
  why: string // what it trains
  minutes: [number, number]
  done: string // when it is done: a target, never "mastered"
  link?: LessonLink // the screen that practises it
  goal?: Goal // a target the screen can check: the step is ticked when it is reached
  selfCheck?: string[] // what to tick for what the app cannot score
  stuck?: [problem: string, remedy: string][] // what to try when a common difficulty comes up
  record?: boolean // the step asks for a recording: its page keeps the take chosen as the step's own
  compare?: string[] // the steps whose kept recordings its page sets beside this one, to compare
}

/**
 * A target a screen can check: this percent right, at this tempo or faster (0: any), through the
 * whole piece, and on time within `timingMs` on average when given.
 */
export interface Goal { percent: number; bpm: number; timingMs?: number }

export interface LessonWeek { week: number; steps: LessonStep[] } // week: its number in the program, counted from 1

// What a step's id starts with: its week as first written (w5-...), so the progress kept by id
// stays when weeks are added; the weeks added later have their own (sub1-..., minor1-..., alt1-...,
// mblues1-...)
type WeekId = number | `${'sub' | 'minor' | 'alt' | 'mblues' | 'baroque' | 'review'}${number}`

export interface LessonUnit {
  id: string // stable (the screen remembers the open units by it)
  number: number // its place in the program, counted from 1
  title: string
  weeks: string // e.g. "Weeks 1 to 4"
  goal: string
  introduction: string // what this unit builds on and what changes
  recap: string // the ideas to carry into the next unit
  source: string // where the unit's order and exercises come from
  weekList: LessonWeek[]
}

// How long each part of a session lasts, in minutes
const MINUTES: Record<StepKind, [number, number]> = {
  hands: [6, 8], listen: [2, 3], song: [10, 12], improvise: [4, 6], ear: [2, 4], check: [2, 5],
}

/** A song of the course, with the left-hand pattern learnt with it. */
interface CourseSong {
  title: string // as in the app's lead sheets
  style?: string // the band style the lessons play it in (else the song's own)
  pattern: string // piano pattern id (data/left_hand_patterns.json)
  patternTip?: string // what to mind when this song plays the pattern (the pattern itself is explained in theory.ts)
  about?: string // the song and its form, told the first time the song comes in the program (in its key)
  listen?: string // a classic recording to hear it in, told with `about`
}

const SONGS = {
  avalon: { title: 'Avalon', pattern: 'open_fifths',
    about: 'Avalon (Vincent Rose and Al Jolson, 1920) is a 32-bar song in F made of four phrases of 8 bars. The first two phrases wait on C7 for several bars and then land on F. The third phrase moves to D7 and then to G minor, and the last phrase comes home to F through C7. Count the phrases as you play. Knowing where each one starts is how you keep your place in a song.', listen: 'the Benny Goodman Quartet (1937), with Teddy Wilson at the piano. Hear how lightly the swing eighths are played.' },
  studyBlues: { title: 'Study Blues', pattern: 'charleston',
    about: 'Study Blues is a 12-bar jazz blues in F written for this course. A blues has three lines of four bars. The oldest blues uses only three chords, the I7, the IV7 and the V7 (in F: F7, B♭7 and C7); the jazz blues keeps that plan and adds a ii-V and a turnaround. The first line stays on F7, with a B♭7 in bar 2. The second line goes to B♭7 for two bars and comes back to F7. The third line is a ii-V (G−7 C7) that leads back to F, followed by a short turnaround that takes you back to the top. One time through the 12 bars is called a chorus.', listen: 'Charlie Parker, Now\'s the Time (1945), a blues in F: count the 12 bars of each chorus while you listen.' },
  tinRoof: { title: 'Tin Roof Blues', pattern: 'walking_bass',
    about: 'Tin Roof Blues (the New Orleans Rhythm Kings, 1923) is a 12-bar blues in E♭. The lead sheet writes it out three times, so you read 36 bars, but every chorus follows the same plan as Study Blues: E♭ in the first line, A♭ at the start of the second line, and B♭7 leading back to E♭ in the third line.' },
  ladyBeGood: { title: 'Oh Lady Be Good', pattern: 'type_a_shells',
    about: 'Oh, Lady Be Good! (George and Ira Gershwin, 1924) is a 32-bar song in G in AABA form. An 8-bar phrase (A), the same phrase again, a contrasting 8-bar phrase called the bridge (B), and the first phrase one last time. The A phrase stays close to G, with a C7 and a passing G♯°. The bridge starts on C and travels through E minor and A7 before D7 brings it back to G.', listen: 'Count Basie\'s small group with Lester Young (1936), and Ella Fitzgerald\'s scat version (1947).' },
  honeysuckle: { title: 'Honeysuckle Rose', pattern: 'ragtime_bass',
    about: 'Honeysuckle Rose (Fats Waller, 1929) is a 32-bar AABA song in F. Its A section is built almost entirely on the ii-V G−7 C7, repeated several times, before it finally lands on F. The bridge climbs through a chain of dominants: F7 to B♭, then G7 to C7, which leads back to the last A.', listen: 'Fats Waller\'s own recordings. His left hand is the stride bass you will learn here.' },
  justYou: { title: 'Just You, Just Me', pattern: 'type_a_charleston',
    about: 'Just You, Just Me (Jesse Greer, 1929) is a 32-bar song in C in AABA form, written in cut time (two beats in a bar). Its A sections are full of turnarounds and secondary dominants: A7 leads to D minor, and D7 G7 lead back to C. The bridge passes through F and F minor before more dominants bring it home.', listen: 'Thelonious Monk\'s Evidence, a new melody he wrote over these chords. Jazz musicians often do this.' },
  gotRhythm: { title: 'I Got Rhythm', pattern: 'walking_bass',
    patternTip: 'Start your walking bass with roots and 5ths, one note per beat; add passing notes when that is comfortable.',
    about: 'I Got Rhythm (George and Ira Gershwin, 1930) opens on this lead sheet with its verse, in G minor. Then comes the chorus in B♭, the part jazz musicians play: 32 bars in AABA form. Its chords are so common that they have their own name, Rhythm Changes. The A sections are quick turnarounds (I vi ii V) and the bridge is a chain of dominant chords that leads back to B♭.', listen: 'Sonny Rollins, Oleo (1954), and Charlie Parker, Anthropology. Two tunes written over Rhythm Changes.' },
  thisThing: { title: 'What Is This Thing Called Love', pattern: 'rootless_charleston',
    about: 'What Is This Thing Called Love? (Cole Porter, 1929) is a 32-bar AABA song. Each A section is made of two minor ii-V\'s: Gø7 C7♭9 going to F minor, then Dø7 G7 going to C major. The bridge is a major ii-V to B♭ (C−7 F7 B♭maj7), followed by A♭7 and Dø7 G7, which lead back to the last A.', listen: 'the Bill Evans Trio, Portrait in Jazz (1959): the sound of rootless voicings.' },
  embraceable: { title: 'Embraceable You', style: 'ballad', pattern: 'rootless_held',
    patternTip: 'Let each voicing ring until the next one.',
    about: 'Embraceable You (George and Ira Gershwin, 1928) is a 32-bar ballad in G in ABAC form. Four phrases of 8 bars, the third like the first. A ballad is slow, so every note is exposed. Play evenly, and let the chords ring.', listen: 'Charlie Parker (1947), who plays the melody only in his first notes and then improvises a new one over the chords.' },
  wonderful: { title: "'S Wonderful", style: 'bossa-nova', pattern: 'bossa_bass',
    about: "'S Wonderful (George and Ira Gershwin, 1927) is a 32-bar AABA song in E♭, played here as a bossa nova, the Brazilian style of the late 1950s. The A sections sit on E♭ with a passing E°; the bridge moves to G and comes back through F9 and B♭13.", listen: 'João Gilberto, Amoroso (1977): the same Gershwin song as a bossa nova, sung softly over the guitar.' },
  teaForTwo: { title: 'Tea for two', style: 'bossa-nova', pattern: 'bossa_bass',
    about: 'Tea for Two (Vincent Youmans, 1925) is a 32-bar song in F in ABAC form. Its first phrase is a ii-V (G−7 C7) going to F; the second phrase takes the same idea up to the key of A.', listen: 'Art Tatum\'s solo piano recordings, for what a pianist alone can do with a song.' },
  modalStudy: { title: 'Modal Study', pattern: 'fourths_from_ninth',
    patternTip: 'Over D−7 the fourth chord is E, A and D; over E♭−7, F, B♭ and E♭.',
    about: 'Modal Study, written for this course, is a 32-bar AABA tune built like Miles Davis\'s So What: 16 bars of D−7, 8 bars of E♭−7 for the bridge (a half step higher), then 8 more bars of D−7. With so few chords, the shape of the music is up to you.', listen: 'Miles Davis, So What, on Kind of Blue (1959), with Bill Evans playing fourth chords.' },
  loveMe: { title: 'Love Me Or Leave Me', pattern: 'type_a_shells',
    patternTip: 'Over a half-diminished chord, play the same shell as over a minor 7th (over Bø7: B, D and A), and listen for its ♭5 (F) in the melody.',
    about: 'Love Me or Leave Me (Walter Donaldson, 1928) is a 32-bar AABA song in A minor. Its A sections are minor ii-V-i\'s (Bø7 E7 A−7) that turn towards C major; the bridge goes from A7 to D minor, then from G7 to C.', listen: 'Nina Simone, Little Girl Blue (1958): she sings it and plays a piano solo in the style of Bach.' },
  loveMeAltered: { title: 'Love Me Or Leave Me', pattern: 'rootless_charleston',
    patternTip: 'Over the dominant chords, include the ♭9 and the ♭13 written in their chord symbols.' },
  minorBlues: { title: 'Minor Study Blues', pattern: 'rootless_charleston',
    patternTip: 'Over G7♭9♭13, include its ♭9 (A♭) and its ♭13 (E♭), as its chord symbol says.',
    about: 'Minor Study Blues, written for this course, is a 12-bar minor blues in C minor. The first line stays on C−7 (with F−7 in bar 2), the second line goes to F−7 for two bars and back to C−7, and the third line plays A♭7 and G7♭9♭13 before landing on C−7, with a minor ii-V (Dø7 G7) to turn around.', listen: 'John Coltrane, Mr. P.C., on Giant Steps (1960), a minor blues in C minor like this one.' },
  blackTan: { title: 'Black And Tan Fantasy', pattern: 'walking_bass',
    about: 'Black and Tan Fantasy (Duke Ellington and Bubber Miley, 1927) begins with a 12-bar minor blues in B♭ minor. A second strain follows in B♭ major, with faster-moving chords. It is one of the first famous jazz pieces in a minor key.', listen: 'Duke Ellington\'s own recording (1927), with Bubber Miley\'s growling trumpet.' },
} satisfies Record<string, CourseSong>
type SongId = keyof typeof SONGS

// What each stage of the song routine asks of the left hand, a line for each action; the
// picture under the list (songExcerpt.ts) shows the first bars played that way
const STAGES = {
  1: { name: 'stage 1, bass', leftHand: 'bass',
    why: 'The bass marks each change of harmony. Playing it under the melody gives both hands a clear role before you add full chords.',
    what: ['Read the melody with your right hand.',
      'On each chord change, play the bass note with your left hand. The root (F for F7), or the note after the slash (E for C7/E).',
      'Hold it until the next chord.',
      'Go slowly. Read the melody alone first, then add the bass, counting the beats out loud.'],
    stuck: [
      ['I lose the pulse.', 'Play the bass alone with the band, counting out loud, then add the melody again.'],
      ['I cannot find the next bass note in time.', 'Turn on Wait in Practice. The band waits for you. Turn it off again to practise the timing.'],
      ['My right hand stops at a chord change.', 'Loop the two bars around the change (Practice > Loop), each hand alone, then together.'],
      ['The melody disappears under the bass.', 'Play the bass more softly, and record two takes to compare.'],
    ] },
  2: { name: 'stage 2, chords', leftHand: 'beats',
    why: 'Repeating the chord on each beat builds steady time. Moving its notes only as far as needed prepares your hand for the song\'s accompaniment pattern.',
    what: ['Keep the melody in your right hand.',
      'With your left hand, strike the chord on every beat. For a 7th chord, its root, 3rd and 7th.',
      'At each change, keep the notes the two chords share and move the others to the nearest keys.',
      'Play the left hand alone through the first bars, counting out loud; then add the melody.'],
    stuck: [
      ['The chords come late.', 'Lower the tempo by 10 BPM, or play the left hand alone through the passage.'],
      ['My hand jumps from chord to chord.', 'Look at the picture. Keep the shared notes and move the others to the nearest keys.'],
      ['The melody stops when the chord changes.', 'Loop the two bars around the change (Practice > Loop) and play the new chord a beat early in your head.'],
    ] },
  3: { name: 'stage 3, pattern', leftHand: 'pattern',
    why: 'The pattern turns chord knowledge into accompaniment. Keep its pulse while your right hand follows the melody.',
    what: ['Play the melody with your right hand and the song\'s pattern with your left.',
      'The band\'s piano is muted. The accompaniment is yours.',
      'Learn it hands apart. The left hand alone until it runs by itself, then the melody over it.',
      'Start slowly enough to keep the pattern\'s pulse and rests steady.'],
    stuck: [
      ['The pattern falls apart when the melody comes in.', 'Play the left hand alone until it runs by itself, then add the melody one phrase at a time.'],
      ['I play in the rests.', 'Count out loud, saying "and" between the beats. The rests are part of the pattern.'],
      ['It is too fast.', 'Lower the tempo by 10 BPM and raise it again once a chorus goes without a stop.'],
    ] },
} as const

// The feel of a song the lessons play in a style of its own, recalled on each of its steps
const STYLE_WORDS: Record<string, string> = {
  'bossa-nova': 'Keep the bossa light. Even eighth notes, not swung.',
  ballad: 'At this slow tempo, leave space, let the chords ring and do not rush the long notes.',
}

/** The line recalling a style's feel, to add to a step's list (none for the usual swing). */
const styleWords = (style: string | undefined): string[] => (style && STYLE_WORDS[style] ? [STYLE_WORDS[style]] : [])

const WHY = {
  hands: 'Read the figure while both hands move together; accuracy at a slow tempo makes the shape easier to recall in a song.',
  rhythm: 'A steady pulse lets a simple phrase swing. Listen to the band and place the figure against its beat.',
  guide: 'The 3rd and 7th reveal how one chord leads to the next. Hear the small steps between them while your other hand supplies the harmony.',
  voicing: 'Read a chord symbol and find its notes without a long pause. Nearby shapes help the harmony flow.',
  listen: 'Hear the pattern before copying it. Its accents and rests are as important as its notes.',
  song: 'The song brings melody, harmony and time together; each left-hand stage gives you one more layer to manage.',
  improvise: 'Choose a small musical idea, hear it against the chords and develop it rather than filling every beat.',
  ear: 'Sing or identify what you hear before naming notes. This links the sound of a phrase to the keyboard.',
  check: 'Listen back and judge what the app cannot score, especially time, form and the shape of a phrase.',
}

/** Options of a step: its key (pitch class), tempo, target (with a timing in ms), substitutions, and more of its link. */
interface StepOptions { key?: number; bpm?: number; done?: string; timing?: number; link?: Partial<LessonLink>; title?: string; what?: string[]
  subs?: SubstitutionId[] }

/** A step's link carrying its goal, so the screen can tick it. */
function goalLink(link: LessonLink, step: string, goal: Goal): LessonLink {
  return { ...link, step, goal: goal.percent, ...(goal.bpm ? { bpm: goal.bpm } : {}), ...(goal.timingMs ? { timing: goal.timingMs } : {}) }
}

/**
 * A step with its id made from the week and a short name. Its link carries the id, so the
 * screen's back button returns to the step's explanation page; a step with a goal sends the goal
 * too, so the screen can tick the step when it is reached. Chord symbols in its words are written
 * for reading (Cmaj7, not C^7: music/chordText.ts); its link keeps the names the screens look for.
 */
function step(week: WeekId, name: string, kind: StepKind, title: string, what: string[], done: string,
  link?: LessonLink, extra: StepExtra = {}): LessonStep {
  const id = `${typeof week === 'number' ? `w${week}` : week}-${name}`
  const { goal, selfCheck, about, stuck, record, compare } = extra
  // A drill ends with the place in the week's song where it is used
  const inSong = IN_THE_SONG[id]
  return {
    id, kind, title: prettyChordText(title), what: [...what, ...(inSong ? [`In the song: ${inSong}`] : [])].map(prettyChordText),
    why: extra.why ?? WHY[kind], minutes: MINUTES[kind], done: prettyChordText(done),
    ...(about?.length ? { about } : {}),
    ...(link ? { link: goal ? goalLink(link, id, goal) : { ...link, step: id } } : {}),
    ...(goal ? { goal } : {}), ...(selfCheck ? { selfCheck } : {}), ...(stuck ? { stuck } : {}),
    ...(record ? { record } : {}), ...(compare?.length ? { compare } : {}),
  }
}

/** What a step has besides its words: its target, self-check, story, remedies and recordings. */
interface StepExtra {
  selfCheck?: string[]; goal?: Goal; why?: string; about?: string[]; stuck?: LessonStep['stuck']; record?: boolean; compare?: string[]
}

/** How a short exercise is repeated: this many times through, the key moving by `keyStep` semitones each time. */
interface Repeat { times?: number; keyStep?: number }

/** The line saying how an exercise is repeated ("Play it 4 times in a row, a fourth higher each time: C, F, B♭ and E♭. ..."), none for once. */
function repeatText({ times = 1, keyStep = 0 }: Repeat): string[] {
  if (times <= 1) return []
  if (!keyStep) return [`Play it ${times} times in a row without stopping, each time a little better than the last.`]
  const names = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
  const keys = Array.from({ length: times }, (_, i) => names[(i * keyStep) % 12])
  const step = keyStep === 5 ? 'a fourth higher' : keyStep === 7 ? 'a fifth higher' : keyStep === 1 ? 'a half step higher' : `${keyStep} half steps higher`
  return [`Play it ${times} times in a row, ${step} each time: ${keys.slice(0, -1).join(', ')} and ${keys.at(-1)}. Read each new key from the staff rather than working it out in your head.`]
}

/** Hands together on an exercise built from its settings (exerciseBuilder.ts spec text, locked on the step), both hands judged, repeated as asked. */
function hands(week: WeekId, n: number, spec: string, what: string[],
  options: StepOptions & Repeat & { check?: LessonLink['check'] } = {}): LessonStep {
  const { bpm = 70, times = 1, keyStep, check = 'together' } = options
  const settings = readSpec(spec)
  if (!settings) throw new Error(`Lesson ${week} hands${n}: the exercise "${spec}" cannot be read`)
  const exercise = exerciseTitle(settings)
  const done = options.done ?? (times > 1 ? `90% of the notes right over the ${times} times through, at ${bpm} BPM` : `90% of the notes right at ${bpm} BPM`)
  // The left hand of a guide-tone line, as the app checks it: with the right hand, the whole chord
  const leftHand = check !== 'both' ? [] : spec.includes('line=guide2')
    ? ['With your left hand, play the root of each chord when it starts (a shell, root, 3rd and 7th, is fine too).']
    : ['With your left hand, play the root and the guide tone your right hand is not playing. The 7th under the 3rd, the 3rd under the 7th. The app checks that your two hands make the whole chord, root, 3rd and 7th.']
  const why = spec.startsWith('rhythm') ? WHY.rhythm : check === 'both' ? WHY.guide : WHY.hands
  return step(week, `hands${n}`, 'hands', exercise, [...what, ...leftHand, ...repeatText(options)], done,
    { route: ROUTES.exerciseSightreading, exercise: specText(settings), song: exercise, bpm, check, ...(check === 'both' ? { leftHand: 'chord' as const } : {}),
      ...(times > 1 ? { choruses: times } : {}), ...(keyStep ? { keyStep } : {}), ...options.link },
    { goal: { percent: 90, bpm }, why })
}

/** A voicing drill of Chord Sightreading over an endless line of progressions (in a style other than swing if asked). */
function voicings(week: WeekId, n: number, voicing: NonNullable<LessonLink['voicing']>, title: string, what: string[], bpm = 60, style?: string): LessonStep {
  return step(week, `hands${n}`, 'hands', title,
    [...what, ...styleWords(style), 'Play each chord as the line reaches it: a correct voicing turns green.'],
    `every chord green for one whole line at ${bpm} BPM`,
    { route: ROUTES.chordSightreading, voicing, bpm, infinite: true, ...(style ? { style } : {}) }, { goal: { percent: 100, bpm }, why: WHY.voicing })
}

/**
 * How a prelude step of Unit 11 is played: block chords (any voicing, the bass lowest), a written
 * figuration or upper voice read (the right hand note by note, the left hand's bass), a
 * figuration of your own (every chord complete, the bass lowest, a key on every beat), two voices
 * of your own over the chords in Free Improvisation (every key written out and coloured, checked
 * by yourself), or heard from the band. The band's piano and bass are muted when you play (you
 * play both), and so is its melody, the line written on the staff.
 */
type PreludeWay = 'block' | 'read' | 'free' | 'voices' | 'hear'
const PRELUDE_WAYS: Record<PreludeWay, { route: string; check?: LessonLink['check']; leftHand?: LessonLink['leftHand']; mute: Part[] }> = {
  block: { route: ROUTES.exerciseSightreading, check: 'chords', leftHand: 'chord', mute: ['comp', 'bass', 'melody'] },
  read: { route: ROUTES.exerciseSightreading, check: 'both', leftHand: 'bass', mute: ['comp', 'bass', 'melody'] },
  free: { route: ROUTES.exerciseSightreading, check: 'chords', leftHand: 'beats', mute: ['comp', 'bass', 'melody'] },
  voices: { route: ROUTES.freeImprovisation, mute: ['comp', 'bass'] },
  hear: { route: ROUTES.exerciseSightreading, check: 'melody', mute: ['comp'] },
}

// What each way of playing a prelude trains
const PRELUDE_WHY: Record<PreludeWay, string> = {
  block: 'Block chords expose how each note moves to the next harmony. The same chords become the material for a broken-note figuration.',
  read: 'A written model gives your hands a steady pattern while you listen ahead to the next chord.',
  free: 'Keep one broken-note pattern through the changing chords. Its consistency makes the harmonic journey audible.',
  voices: 'In two-voice counterpoint, each line should make sense on its own. Lead both lines toward notes of the next chord.',
  hear: 'Listen for the bass, the upper line and the cadence before you play the model yourself.',
}

// The left hand of every prelude step
const PRELUDE_BASS = 'With your left hand, play the bass. The root of each chord, or the note after the slash (B in G7/B), struck on beat 1 and held for the bar.'

/**
 * A step of Unit 11 on a Baroque prelude exercise (exerciseBuilder.ts, family prelude: a section,
 * its mode and texture, in one key or several), played as `way` says, by the Baroque band. A step
 * played the same several times in a row says so (`times`); a recording (`record`) has no target
 * for the screen, only its self-check.
 */
function prelude(week: WeekId, name: string, kind: StepKind, spec: string, what: string[],
  options: { way: PreludeWay; bpm?: number; times?: number; done?: string; title?: string; selfCheck?: string[]; record?: boolean; compare?: string[] }): LessonStep {
  const { way, bpm = 60, times = 1 } = options
  const settings = readSpec(spec)
  if (!settings || settings.family !== 'prelude') throw new Error(`Lesson ${week} ${name}: the prelude "${spec}" cannot be read`)
  const title = options.title ?? exerciseTitle(settings)
  const { check, leftHand, mute } = PRELUDE_WAYS[way]
  // A recording, and two voices of your own, are ticked by their self-check, not by the screen
  const judged = way === 'hear' || way === 'voices' || options.record ? undefined : { percent: 90, bpm }
  const done = options.done ?? (way === 'hear' ? 'you have heard it twice through'
    : `90% of the ${way === 'read' ? 'notes' : 'chords'} right${times > 1 ? `, ${times} times through,` : ''} at ${bpm} BPM`)
  // Bach's figure strikes the bass twice a bar, as the step's own words say
  const bass = way === 'hear' || (way === 'read' && settings.texture === 'bach') ? [] : [PRELUDE_BASS]
  return step(week, name, kind, title, [...what, ...bass, ...repeatText({ times }), ...(options.record ? RECORD_STEPS : [])], done,
    { route: PRELUDE_WAYS[way].route, exercise: specText(settings), song: exerciseTitle(settings), bpm, style: 'baroque', check, leftHand, mute,
      // In one key, the key it is in: the step's page draws its pictures there
      ...(settings.move === 'none' && settings.key ? { key: settings.key } : {}),
      ...(times > 1 ? { choruses: times } : {}) },
    { ...(judged ? { goal: judged } : {}), ...(options.selfCheck ? { selfCheck: options.selfCheck } : {}), why: PRELUDE_WHY[way],
      record: options.record, compare: options.compare })
}

// Why Unit 11 plays Bach's own pieces
const BACH_WHY = 'Bach\'s pieces let you hear the figurations and cadences in context before making your own. Read the right-hand line above the chord symbols.'

// The left hand of a Bach piece's lead sheet
const BACH_BASS = 'With your left hand, play the bass. The root of each chord, or the note after the slash (B in G7/B), struck on beat 1 and held for the bar. The app checks the right hand\'s notes and the bass.'

/**
 * A step of Unit 11 on one of Bach's pieces (scripts/bach-pieces.mjs), read with the Baroque band:
 * a whole piece in Lead Sheet Sightreading (a song of the catalogue), the bars a step learns in
 * Exercises Sightreading (the parts are exercises only). The right hand reads the staff, the left
 * plays the bass; the band's piano, bass and melody are muted (you play them).
 */
function bach(week: WeekId, name: string, piece: string, what: string[], options: { bpm: number; times?: number; title?: string }): LessonStep {
  const { bpm, times = 1 } = options
  return step(week, name, 'song', options.title ?? piece, [...what, BACH_BASS, ...repeatText({ times })],
    `90% of the notes right${times > 1 ? `, ${times} times through,` : ''} at ${bpm} BPM`,
    { route: /\(bars /.test(piece) ? ROUTES.exerciseSightreading : ROUTES.leadSheetSightreading, song: piece, bpm, style: 'baroque', check: 'both', leftHand: 'bass', mute: ['comp', 'bass', 'melody'],
      ...(times > 1 ? { choruses: times } : {}) },
    { goal: { percent: 90, bpm }, why: BACH_WHY })
}

// The songs already introduced: the first step of a song tells what the song is and its form
const introduced = new Set<string>()
// The songs whose pattern (stage 3) has been learnt, in the order of the program: until then an
// improvising step keeps the left hand on the roots
const patternLearnt = new Set<SongId>()

/** The song's story and form, and a recording to hear, the first time it comes in the program (none after that). */
function aboutOnce(id: SongId): string[] {
  const item: CourseSong = SONGS[id]
  if (introduced.has(item.title) || !item.about) return []
  introduced.add(item.title)
  return [item.about, ...(item.listen ? [`Listen to ${item.listen}`] : [])]
}

/** The song at one stage of the routine (stage 3 starts with hearing the pattern); `what` adds to its text. */
function song(week: WeekId, id: SongId, stage: 1 | 2 | 3, options: StepOptions = {}): LessonStep[] {
  const item: CourseSong = SONGS[id]
  const { key, bpm = 80, done = `90% of the notes right at ${bpm} BPM`, subs } = options
  const band = { key, style: item.style, pattern: stage === 3 ? item.pattern : undefined, subs }
  const listen = stage === 3 ? step(week, `${id}-listen`, 'listen', `Hear the pattern: ${item.title}`,
    ['Listen to one chorus without playing.', 'Follow the band\'s piano. It plays the song\'s left-hand pattern, explained in the theory above and shown below.',
      'Then tap the rhythm, or join softly with your left hand. The notes can come later.', ...styleWords(item.style)],
    'you can tap or hum the rhythm of the pattern', { route: ROUTES.leadSheetSightreading, song: item.title, bpm, check: 'melody', ...band, pattern: item.pattern },
    { about: aboutOnce(id) }) : null
  const play = step(week, `${id}${stage}`, 'song', options.title ?? `${item.title}, ${STAGES[stage].name}`,
    [...STAGES[stage].what, ...(stage === 3 && item.patternTip ? [item.patternTip] : []), ...(options.what ?? []), ...styleWords(item.style)], done,
    { route: ROUTES.leadSheetSightreading, song: item.title, bpm, check: 'both', leftHand: STAGES[stage].leftHand, mute: ['comp'], ...band },
    { goal: { percent: 90, bpm, ...(options.timing ? { timingMs: options.timing } : {}) }, why: STAGES[stage].why, about: listen ? [] : aboutOnce(id),
      stuck: STAGES[stage].stuck.map(([problem, remedy]) => [problem, remedy]) })
  if (stage === 3) patternLearnt.add(id)
  return listen ? [listen, play] : [play]
}

// The left hand while improvising: the song's pattern once it is learnt, the roots before
const IMPROVISE_WITH_PATTERN = 'Keep the pattern in your left hand; go back to roots or simple chords if it takes your mind off the phrase.'
const IMPROVISE_WITH_ROOTS = 'Play the roots with your left hand; add fuller chords only when the phrase stays clear.'

/** Improvising over a song in Free Improvisation, the left hand keeping its pattern (or a simpler stage). */
function improvise(week: WeekId, id: SongId, what: string[], options: StepOptions = {}): LessonStep {
  const item: CourseSong = SONGS[id]
  const { key, bpm = 80, done = 'one chorus without stopping' } = options
  return step(week, `improvise-${id}`, 'improvise', options.title ?? `Improvise over ${item.title}`,
    [...what, patternLearnt.has(id) ? IMPROVISE_WITH_PATTERN : IMPROVISE_WITH_ROOTS, ...styleWords(item.style),
      'After each chorus, look at the colours of your notes on the sheet. They show how each one sat on its chord.'], done,
    { route: ROUTES.freeImprovisation, song: item.title, bpm, key, style: item.style, pattern: item.pattern, mute: ['comp'], subs: options.subs },
    { selfCheck: ['I kept my place in the form', 'I played some notes on purpose, not only scale runs', 'I came back to the melody at the end'] })
}

// How every lick step goes on, once the lick itself is described
const LICK_ROUTINE = ['Play it slowly with the band, then without looking at the staff.', 'Sing it, then play it again. That ties the phrase to your ear.']

/**
 * A lick of Lick Sightreading (one chord), over an endless line: the screen opens on `lick` (the
 * start of a title in the lick playlist) and moves it to fit each new chord; the other licks of
 * the list are in its Licks menu for later.
 */
function licks(week: WeekId, playlist: string, lick: string, what: string[], bpm = 80): LessonStep {
  return step(week, 'licks', 'improvise', `${playlist.replace(/^Licks: /, '')} licks: ${lick}`,
    [...what, 'Play it over the endless line. The line moves the lick to fit each chord.', ...LICK_ROUTINE,
      'Then choose another lick from the same list (Licks menu) to use in the song.'],
    `90% of the notes right at ${bpm} BPM`,
    { route: ROUTES.lickSightreading, playlist, song: lick, bpm, infinite: true }, { goal: { percent: 90, bpm } })
}

/**
 * A lick over a whole progression (a ii-V-I from a standard), in Exercises Sightreading: played
 * `times` times through, a fourth higher each time.
 */
function phrase(week: WeekId, lick: string, what: string[], options: { bpm?: number; times?: number } = {}): LessonStep {
  const { bpm = 80, times = 4 } = options
  return step(week, 'licks', 'improvise', `A lick from a standard: ${lick.replace(/^Standards: /, '')}`,
    [...what, ...LICK_ROUTINE, ...repeatText({ times, keyStep: FOURTH })],
    `90% of the notes right over the ${times} times through, at ${bpm} BPM`,
    { route: ROUTES.exerciseSightreading, song: lick, bpm, check: 'melody', choruses: times, keyStep: FOURTH }, { goal: { percent: 90, bpm } })
}

/** How a dictation step sets Melodic Dictation: the notes to write in each melody, and whether notes outside the key may come. */
interface Dictation { guesses: number; alterations?: 'none' | 'with' | 'any' }
/** Name the progression: the level its questions come from (exercises/nameProgression.ts LEVELS). */
interface Naming { level: string }

/** A few minutes of ear training, ticked at 80% right (a round of 10 questions, or 20 notes written). */
function ear(week: WeekId, kind: 'progression' | 'dictation', what: string[], settings: Dictation | Naming = { guesses: 4 }): LessonStep {
  const goal = { goal: { percent: 80, bpm: 0 } }
  const dictation = 'guesses' in settings ? settings : { guesses: 4 }
  return kind === 'progression'
    ? step(week, 'ear', 'ear', 'Name the progression',
      [...what, 'Replay a progression as often as you need. The round has 10 questions.'],
      '8 right answers in a round of 10 questions', { route: ROUTES.nameProgression, level: 'level' in settings ? settings.level : undefined }, goal)
    : step(week, 'ear', 'ear', 'Melodic dictation',
      [...what, `Sing the melody back, then write or play its ${dictation.guesses} hidden notes, judging each from the tonic.`],
      '80% of the notes right, over 20 notes or more',
      { route: ROUTES.melodicDictation, guesses: dictation.guesses, alterations: dictation.alterations ?? 'none' }, goal)
}

/** A step to tick by yourself (recording, playing for someone...). */
// Why a song comes back weeks later, and why a performance is recorded
const REVIEW_WHY = 'Playing a song again weeks later, without warming up on it, shows what has stayed. What needs the sheet, or slows you down, is what to practise next.'
const RECORD_WHY = 'A recording lets you hear your playing as a listener does, and comparing it with an earlier one shows what has improved.'

/**
 * A song of an earlier week played again (from memory, in a new key, or from another part of its
 * form), at stage 3 with its pattern, the band's piano muted.
 */
function review(week: WeekId, id: SongId, title: string, what: string[], options: StepOptions & { selfCheck: string[] }): LessonStep {
  const item: CourseSong = SONGS[id]
  const { key, bpm = 90, subs } = options
  return step(week, `review-${id}`, 'song', title, what, options.done ?? `the whole song with the band, 90% of the notes right at ${bpm} BPM`,
    { route: ROUTES.leadSheetSightreading, song: item.title, bpm, key, style: item.style, pattern: item.pattern, check: 'both', leftHand: 'pattern', mute: ['comp'], subs },
    { goal: { percent: 90, bpm }, selfCheck: options.selfCheck, why: REVIEW_WHY })
}

// How every recording step ends
const RECORD_STEPS = ['Press Rec in the screen\'s bar, then Start recording. The band starts from the beginning.',
  'Come back to this page and choose the take to keep as this step\'s recording.']

/**
 * A performance to record on a screen (`link`), ticked by its self-check: its page keeps the take
 * chosen, and sets beside it the recordings kept on the earlier steps of `compare`.
 */
function recording(week: WeekId, name: string, title: string, what: string[], link: LessonLink, items: string[], compare: string[] = []): LessonStep {
  return step(week, name, 'check', title, [...what, ...RECORD_STEPS], 'every box ticked', link,
    { selfCheck: items, record: true, compare, why: RECORD_WHY })
}

/**
 * Intros and endings on a song (introEndings.ts): the sheet opens with bars added before and after
 * the head, their chords written and no melody, and the step says how to build the intro and the
 * ending in them. The band's bass and drums play with you (its piano is muted: the chords are your left hand's).
 */
function introEnding(week: WeekId, id: keyof typeof FRAMES, options: StepOptions = {}): LessonStep {
  const item: CourseSong = SONGS[id]
  const { key, bpm = 80 } = options
  return step(week, `intro-${id}`, 'check', `Intro and ending: ${item.title}`, frameText(FRAMES[id]),
    'the intro, the head and the ending with the band, twice in a row without stopping',
    { route: ROUTES.leadSheetSightreading, song: item.title, bpm, key, style: item.style, check: 'melody', mute: ['comp'], frame: id },
    { selfCheck: ['My intro led into the first bar of the head, on time', 'I played the ending to its last bar', 'I made a second intro of my own in the same bars'] })
}

/** What a substitution week teaches: its exercise, its song, and the words for each step. */
interface SubstitutionPlan {
  sub: SubstitutionId
  exercise: string // the settings of the exercise over the new chords (exerciseBuilder.ts specText)
  practise: string[] // what the exercise plays, chord by chord
  song: SongId
  bpm: number
  hear: string[] // what to listen for
  play: string[] // what changes for the left hand
  improvise: string[] // what to try over the new chord
  ear: [kind: 'progression' | 'dictation', what: string[], settings?: Dictation | Naming]
}

// A substitution as the step titles name it ("Hear the ...", "Avalon with the ..."), where its menu name is not a noun
const SUB_NOUNS: Partial<Record<SubstitutionId, string>> = { addII: 'ii added before a long V7' }

/** A name with its first letter in lower case (the rest kept: V7 stays V7). */
const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)

/**
 * A substitution week, after the unit's song is learnt: the new chords in an exercise (guide tones,
 * both hands), then the song with the band playing the substitution (shown in a colour on the
 * sheet), played with the song's pattern on the new chords, and improvised over.
 */
function substitutionWeek(week: WeekId, plan: SubstitutionPlan): LessonStep[] {
  const name = SUB_NOUNS[plan.sub] ?? lowerFirst(SUBSTITUTIONS.find((s) => s.id === plan.sub)!.name)
  const item: CourseSong = SONGS[plan.song]
  const subs = [plan.sub]
  return [
    hands(week, 1, plan.exercise, [...plan.practise, 'Play the guide tones with your right hand, one note per chord, and hear how the new chord leads on to the next one.'],
      { check: 'both', bpm: Math.min(plan.bpm, 80) }),
    step(week, `${plan.song}-hear`, 'listen', `Hear the ${name}: ${item.title}`,
      ['Listen to two choruses without playing.', ...plan.hear, 'The new chords are written in blue on the sheet. Raise a hand, or say "now", each time one comes.'],
      'you can tell when the new chord comes without looking', { route: ROUTES.leadSheetSightreading, song: item.title, bpm: plan.bpm, check: 'melody',
        style: item.style, pattern: item.pattern, subs }),
    ...song(week, plan.song, 3, { bpm: plan.bpm, subs, title: `${item.title} with the ${name}`, what: plan.play,
      done: `90% of the notes right at ${plan.bpm} BPM, the new chords included` }).slice(1),
    improvise(week, plan.song, plan.improvise, { bpm: plan.bpm, subs, title: `Improvise over ${item.title} with the ${name}`,
      done: 'one chorus in which the new chord can be heard in your line' }),
    ear(week, ...plan.ear),
  ]
}

const C = 0, F = 5, Bb = 10, G = 7, Eb = 3
const FOURTH = 5 // semitones: a scale or chord exercise repeated a fourth higher each time

/** A unit as written: its weeks by their ids (WeekId), numbered by `numberWeeks`. */
type WrittenUnit = Omit<LessonUnit, 'number' | 'weeks' | 'weekList'> & { weekList: { week: WeekId; steps: LessonStep[] }[] }

// Where each drill is used in the song of its week (by step id): the drill's last line
const IN_THE_SONG: Record<string, string> = {
  'w1-hands1': 'Avalon is in F: play the F major scale once with the band before the song step. Its melody is made of these notes.',
  'w1-hands3': 'In the song step, keep counting and feel 2 and 4 under the long notes of the melody.',
  'w2-hands1': 'Avalon\'s first phrase sits on two chords, C7 and F: find their triads (C E G, F A C) and play them with the band.',
  'w2-hands2': 'Avalon\'s third phrase turns to G minor. Find the G minor triad (G B♭ D) there.',
  'w3-hands1': 'Over the G− bars of Avalon\'s third phrase, play G Dorian (G A B♭ C D E F) once through instead of the melody.',
  'w3-hands2': 'Arpeggiate C7 over the long C7 bars at the start of Avalon, and D7 over the D7 bars of its third phrase.',
  'w1-hands2': 'In this week\'s improvising over Avalon, start some of your phrases on an "and".',
  'w4-hands2': 'Use a group of three eighth notes as a motif in this week\'s improvising, and let it move across the bar line.',
  'sub1-hands1': 'In this week\'s Avalon, the long C7 at the start of the first two phrases is where the band now plays G−7 first. Play these guide tones there.',
  'w5-hands2': 'In Study Blues, play F Mixolydian over F7 (bars 1, 3, 4 and 7) and B♭ Mixolydian over B♭7 (bars 2, 5 and 6).',
  'w6-hands1': 'Study Blues has these very chords. Loop bars 9 to 12 (Practice > Loop) and play the guide tones over the band.',
  'w7-hands2': 'In Study Blues in B♭ (this week\'s song step), play the B♭ minor pentatonic over the first line, bars 1 to 4, and hear its D♭ rub against B♭7.',
  'w7-hands1': 'Use the B♭ blues scale in this week\'s improvising over Study Blues, the blue note on the way from E♭ to F.',
  'w8-hands1': 'Tin Roof Blues moves from E♭ to A♭ at the start of its second line. Arpeggiate those two triads over the band.',
  'w9-hands1': 'In Tin Roof Blues, play the chord tones in eighth notes over the last line of a chorus: B♭7, then E♭ A♭7, then E♭ B♭7.',
  'w10-hands1': 'Then improvise one chorus of Tin Roof Blues in eighth notes, starting each chord on a chord tone.',
  'sub2-hands1': 'In this week\'s Study Blues, loop bars 11 and 12 and land on F♯, B and E, the 3rds of D7, G7 and C7.',
  'w11-hands2': 'Oh Lady Be Good is in G: find its ii-V, A−7 D7 (bars 23 and 32), in the family of G.',
  'w11-hands1': 'In Oh Lady Be Good, play the guide tones of A−7 D7 to G (bars 32 and 33) over the band.',
  'w12-hands1': 'Play the guide tones of the last bars of Oh Lady Be Good (31 to 34) over the band, starting from the 7th of A−7.',
  'w12-hands2': 'Play shells through the first 8 bars of Oh Lady Be Good with the band before the song step.',
  'w13-hands1': 'Voice A−7 D7 G (bars 32 and 33 of Oh Lady Be Good) with two hands, and play them with the band.',
  'w14-hands1': 'There is no minor ii-V in this week\'s song. You will meet one in every A section of Love Me Or Leave Me (Bø7 E7 A−7), in the next unit.',
  'w15-hands1': 'Honeysuckle Rose opens with G−7 C7 four times. Play the chord scales over bars 1 to 4 with the band.',
  'w16-hands1': 'Play shells through the A section of Honeysuckle Rose (bars 1 to 8) with the band.',
  'sub3-hands1': 'In this week\'s Honeysuckle Rose, the band plays G♭7 instead of C7 before F: play these guide tones there.',
  'minor1-hands1': 'Love Me Or Leave Me has Bø7 in bar 2: find B D F A there.',
  'minor2-hands1': 'Over the E7 of bar 2 of Love Me Or Leave Me, the G♯ of A harmonic minor is the chord\'s 3rd: play the scale there.',
  'minor2-hands2': 'Play the guide tones of bars 1 to 3 of Love Me Or Leave Me (A−7, Bø7 E7, A−7) over the band.',
  'minor3-hands1': 'Play them over bars 9 to 11 of Love Me Or Leave Me, starting from the 7th.',
  'minor4-hands1': 'Over the E7 of Love Me Or Leave Me (bars 2, 8 and 10), play E Phrygian dominant: E F G♯ A B C D.',
  'minor5-hands1': 'Over the Bø7 of Love Me Or Leave Me, play B Locrian ♮2: B C♯ D E F G A.',
  'minor5-hands2': 'Play the three scales over bars 1 to 3 of Love Me Or Leave Me (A−7, Bø7 E7, A−7).',
  'minor6-hands1': 'In G, this week\'s key, Love Me Or Leave Me starts E−7, F♯ø7 B7, E−7: play the guide tones there first.',
  'w17-hands1': 'Just You, Just Me opens with it: C, A7, D−, G in bars 1 to 4 (with A7 in place of A−7). Play the guide tones over the band.',
  'w18-hands1': 'The chorus of I Got Rhythm starts at bar 29 on its lead sheet. Loop bars 29 to 36 and play the guide tones there.',
  'w19-hands1': 'Play the same two voices over bars 29 to 36 of I Got Rhythm.',
  'w20-hands1': 'Use it as a turnaround into the head. Play it in the last two bars of your improvised chorus of I Got Rhythm.',
  'w21-hands1': 'What Is This Thing Called Love? opens with Gø7, C7♭9, F−6: play the chord tones over its first three chords.',
  'w22-hands1': 'These are the voicings of this week\'s song. Play them over the first 8 bars of What Is This Thing Called Love? with the band.',
  'sub4-hands1': 'In this week\'s I Got Rhythm, the band plays B°7 between B♭ and C−7 in the A sections. Play these guide tones there.',
  'alt1-hands1': 'Hear the same ♭9 in What Is This Thing Called Love?: its second chord is C7♭9.',
  'alt1-hands2': 'Over the G7 at the end of each A section of What Is This Thing Called Love?, which goes to Cmaj7, play the G half-whole scale.',
  'alt1-hands3': 'Play them over the first 8 bars of What Is This Thing Called Love? before this week\'s song step.',
  'alt2-hands1': 'What Is This Thing Called Love? opens with this very move, Gø7 C7♭9 F−6: play the two guide tones there.',
  'alt2-hands2': 'Try C altered over the C7♭9 of What Is This Thing Called Love? (its second chord), and resolve it into F−6.',
  'alt3-hands1': 'Over the E7 of Love Me Or Leave Me, let the ♭9 (F) fall to E as A−7 arrives.',
  'alt4-hands1': 'Play the three scales over the first three chords of What Is This Thing Called Love?',
  'mblues1-hands1': 'Minor Study Blues has these chords. Loop bars 9 to 12 and play the guide tones over the band.',
  'mblues2-hands1': 'Play the line over a whole chorus of Minor Study Blues with the band.',
  'mblues3-hands1': 'Play the scales over a chorus of Minor Study Blues with the band.',
  'mblues4-hands1': 'Black and Tan Fantasy opens with a minor blues in B♭ minor. Loop its first 12 bars and play the guide tones there.',
  'w23-hands1': 'These are the voicings of Embraceable You. Play them over its first 8 bars with the band.',
  'w24-hands1': 'Play them through the whole of Embraceable You, letting each voicing ring.',
  'w25-hands1': '\'S Wonderful opens with two bars of E♭ and two of E°: comp them in the bossa rhythm.',
  'w26-hands1': 'Tea for Two opens with G−7 C7 twice, then F: play the chord scales there.',
  'w27-hands1': 'Modal Study stays on D−7 for 16 bars. Move one quartal shape up and down D Dorian over them.',
  'w27-hands2': 'Play D Dorian in thirds over the D−7 bars of Modal Study, and E♭ Dorian over its bridge (bars 17 to 24).',
  'w28-hands2': 'Modal Study is Dorian. Over its D−7, play B, the 6th, and hear its bright colour.',
  'w29-hands1': 'Play quartal voicings over the bridge of Modal Study, on E♭−7.',
}

const UNITS: WrittenUnit[] = [
  {
    id: 'u1', title: 'Time, chords and the first song',
    goal: 'Play a song with both hands in time and improvise a little over it, in F, then C.',
    introduction: 'Start with a steady pulse, the sound of three basic chords, and one complete song. Learn its bass before filling in its chords and accompaniment rhythm.',
    recap: 'Feel beats 2 and 4 while the left hand supports the melody. Hear when I, IV and V move away from or return to the tonic; use a few chord tones to make a phrase.',
    source: 'Kelly, Rasmussen and Roberts, A Guide to Exploring Jazz Improvisation, Book 1, Module 1',
    weekList: [
      { week: 1, steps: [
        hands(1, 1, 'scale;scale=Ionian (major)', ['Play the major scale up and down, each hand alone first, then both hands together, an octave apart.',
          'C: right hand 1 2 3, thumb under, 1 2 3 4 5; left hand 5 4 3 2 1, finger 3 over, 3 2 1.',
          'F: right hand 1 2 3 4 (4 on B♭), thumb under, 1 2 3 4; left hand 5 4 3 2 1, 3 2 1, as in C.',
          'B♭: right hand 4 on B♭, then 1 2 3, 1 2 3 4; left hand 3 2 1, 4 3 2 1, 3.',
          'E♭: right hand 3 on E♭, then 1 2 3 4, 1 2 3; left hand 3 2 1, 4 3 2 1, 3.',
          'The fingerings are going up; the same fingers come back down. Keep the two hands exactly together.'], { bpm: 60, times: 4, keyStep: FOURTH }),
        hands(1, 3, 'rhythm;figure=backbeat', ['Count "1 2 3 4" out loud.', 'Play only on 2 and 4, with the hi-hat.', 'Keep feeling the silent beats 1 and 3, and carry this backbeat into the song.'], { check: 'melody', times: 4 }),
        ...song(1, 'avalon', 1, { bpm: 70, done: 'the melody 90% right at 70 BPM, with the roots',
          what: ['Learn the first phrase, the first 8 bars, before the whole song. Loop it (Practice > Loop > Choose bars), then go on.'] }),
        improvise(1, 'avalon', ['Use one note per chord. Its root (C over C7, F over F).', 'Change only the rhythm. Long notes, short notes, notes on the beat and between the beats.', 'Leave rests. A rhythm needs silence around it to be heard.'], { bpm: 70 }),
        ear(1, 'progression', ['Two progressions today, both of I, IV and V: I-IV-V and IV-V-I.', 'Follow the bass.', 'Listen to the ending. Away from home on the V (I-IV-V), or at home on the tonic (IV-V-I)?'], { level: '1.2' }),
      ] },
      { week: 2, steps: [
        hands(2, 1, 'arpeggio;move=halfUp', ['Play each major triad as an arpeggio, root, 3rd, 5th and octave, both hands together.', 'Move up a half step to the next triad, through all the keys.']),
        hands(2, 2, 'arpeggio;move=halfUp;chord=minor', ['Play the same exercise with minor triads.', 'Listen to the darker sound. Only the middle note, the 3rd, has changed.']),
        ...song(2, 'avalon', 2, { bpm: 70 }),
        improvise(2, 'avalon', ['Now use three notes, the triad of the chord playing. Its root, 3rd and 5th (C, E and G over C7; F, A and C over F).', 'Choose one rhythm two bars long and keep repeating it, changing only the notes.', 'Hear how a repeated rhythm turns these notes into a melody.'], { bpm: 70 }),
        ear(2, 'dictation', ['Write 4 notes. Today\'s melodies stay in the key, with no sharps or flats added.', 'Start with the first note. Is it the tonic, the 3rd or the 5th of the key?', 'Then find the others from it.'], { guesses: 4 }),
      ] },
      { week: 3, steps: [
        hands(3, 1, 'scale;scale=Dorian', ['Play the Dorian scale up and down, both hands together.', 'Listen for its 6th (A in C Dorian), the note that makes this minor scale bright.'], { times: 4, keyStep: FOURTH }),
        hands(3, 2, 'arpeggio;chord=dom7;notes=1-3-5-7', ['Play each dominant 7th chord as an arpeggio, root, 3rd, 5th and 7th, both hands together.', 'Move round the circle of fourths: C7, F7, B♭7 and so on.']),
        ...song(3, 'avalon', 3, { bpm: 70, done: 'one chorus with the band without stopping, at 70 BPM' }),
        improvise(3, 'avalon', ['Play two bars of the melody, then improvise two bars of your own.', 'Keep alternating all the way through the song.', 'Let your own bars borrow the melody\'s rhythm or its notes.'], { bpm: 70 }),
        ear(3, 'progression', ['The same two progressions, I-IV-V and IV-V-I, from other songs and in other keys.', 'Sing the tonic before you answer.', 'Is the last chord on it (IV-V-I), or a 5th above it (I-IV-V)?'], { level: '1.2' }),
      ] },
      { week: 4, steps: [
        hands(1, 2, 'rhythm', ['Count "1 and 2 and 3 and 4 and" out loud.', 'Play only on the "and"s, the off-beats, while you still feel 2 and 4.', 'Swing them as the band does. Each "and" comes a little late, how late depends on the tempo.'], { check: 'melody', times: 4 }),
        hands(4, 2, 'rhythm;figure=groups3', ['Play groups of three eighth notes, each followed by an eighth rest.', 'Notice that each group starts on a different part of the beat.', 'When it is easy, try groups of 4, then of 5 eighth notes.'], { check: 'melody', times: 4 }),
        ...song(4, 'avalon', 2, { key: C, bpm: 70, done: 'in C at 70 BPM',
          what: ['Only the key is new. The tempo is the one you know. Find the new bass notes before you start (G for G7, C for C).'] }),
        ...song(4, 'avalon', 3, { key: C, bpm: 80, done: 'in C at 80 BPM' }),
        improvise(4, 'avalon', ['Improvise one chorus over the open 5ths.', 'Play for two bars, then rest for two bars.', 'Make each phrase answer the one before it, as in a conversation (call and response).'], { key: C, bpm: 80 }),
        introEnding(4, 'avalon', { key: C, bpm: 80 }),
        ear(4, 'dictation', ['Write 4 notes; change to 6 in the screen\'s menu when 4 feel easy.', 'Before writing anything, listen to the contour. Up, down, or turning around?', 'Draw its shape in the air with your hand.'], { guesses: 4 }),
      ] },
      { week: 'sub1', steps: substitutionWeek('sub1', {
        practise: ['The exercise starts in F: a bar of Fmaj7, a bar shared by G−7 and C7 (the ii and the V, two beats each), then two bars of Fmaj7.', 'Then the same in C.'],
        sub: 'addII', exercise: 'line;progression=add ii;key=5;move=fifthUp;keys=2;line=guide3', song: 'avalon', bpm: 90,
        hear: ['Where C7 lasts four bars, the band now plays G−7 for the first two, then C7.'],
        play: ['Where the sheet shows G−7 (in blue), play G and D (the open 5th of G) with your left hand, instead of C and G.'],
        improvise: ['Over G−7, aim for its own notes: G, B♭, D and F.', 'When C7 arrives, move to E and B♭, its 3rd and 7th.', 'Listen to how the ii leads into the V.'],
        ear: ['progression', ['This week\'s new chord, the ii, against the IV you know. Is it ii-V-I or IV-V-I?', 'The ii-V-I is the most common progression in jazz; Unit 3 is all about it. For now, just hear it.', 'Listen to the first chord. The ii is minor and softer, the IV major and brighter.'], { level: '1.3' }],
      }).concat(recording('sub1', 'record', 'Record Avalon', ['Record Avalon in F, from the intro to the ending. The melody with your right hand, the open 5ths with your left.',
        'Listen back the next day, then tick the boxes below. Later units come back to this take to compare.'],
      { route: ROUTES.leadSheetSightreading, song: 'Avalon', bpm: 80, frame: 'avalon', check: 'melody', mute: ['comp'], pattern: 'open_fifths' },
      ['I recorded the intro, the head and the ending without stopping', 'The pulse stayed steady through the chord changes', 'I listened back and noted one thing to work on'])) },
    ],
  },
  {
    id: 'u2', title: 'The 12-bar blues',
    goal: 'Play a blues head with a left-hand comp or a walking bass, then improvise 2 choruses, in F and Bb.',
    introduction: 'Keep the pulse and chord changes from Unit 1. The blues gives them a repeating 12-bar form; its dominant chords and blue notes add a new sound.',
    recap: 'Hear the three four-bar lines, especially the move to IV and the return through V. Keep the form while comping or walking, and shape a solo across two choruses.',
    source: 'Kelly and Rasmussen, Book 1, Module 2 (the blues steps, in order)',
    weekList: [
      { week: 5, steps: [
        hands(5, 2, 'scale;scale=Mixolydian', ['Play the Mixolydian scale up and down, both hands together.', 'Find the dominant 7th arpeggio of week 3 inside it (C E G B♭ in C).'], { times: 4, keyStep: FOURTH }),
        ...song(5, 'studyBlues', 1, { bpm: 80 }),
        ...song(5, 'studyBlues', 2, { bpm: 80, done: '2 choruses at 80 BPM' }),
        improvise(5, 'studyBlues', ['Use only the triad of each chord. The root, the 3rd and the 5th of F7, then of B♭7, and so on.', 'Change notes exactly when the chord changes.', 'Listen to the form of the blues go by.']),
        ear(5, 'progression', ['The four basic progressions together: I-IV-V, IV-V-I, ii-V-I and II-V-I (the ii-V-I is the heart of Unit 3).', 'Listen to the chord before the V: in II-V-I it is a dominant 7th (D7 in C), brighter than the minor ii (D−7).'], { level: '2' }),
      ] },
      { week: 6, steps: [
        hands(6, 1, 'line;progression=jazz blues;line=guide3', ['Play the guide-tone line with your right hand. One note per chord, the 3rd or the 7th.', 'Move each note as little as possible to the next chord.'], { check: 'both', bpm: 80 }),
        ...song(6, 'studyBlues', 3, { bpm: 90 }),
        improvise(6, 'studyBlues', ['Use the chord triads again, but reach each note from a half step below: E before F, G♯ before A, and so on.', 'Land on the chord note on the beat; the approach note comes just before it.'], { bpm: 90 }),
        ear(6, 'dictation', ['Write 6 notes.', 'Most notes move by step. Listen for the one leap and ask how far it goes.'], { guesses: 6 }),
      ] },
      { week: 7, steps: [
        hands(7, 2, 'scale;scale=Minor pentatonic', ['Play the minor pentatonic up and down, both hands together.', 'Over a blues, hear its ♭3 rub against the chord\'s major 3rd.'], { times: 4, keyStep: FOURTH }),
        hands(7, 1, 'scale;scale=Blues', ['Add the blue note to the pentatonic. The flat 5th (G♭ in C).', 'Play the six-note blues scale up and down, both hands together.', 'Treat the blue note as a passing note. Play it on the way from F to G or back, do not hold it.'], { times: 4, keyStep: FOURTH }),
        ...song(7, 'studyBlues', 2, { key: Bb, bpm: 90, done: 'in B♭ at 90 BPM' }),
        improvise(7, 'studyBlues', ['Use the blues scale of the key.', 'Slide from the minor 3rd to the major 3rd (in B♭, D♭ to D), as singers bend a note.', 'On the piano, play the two notes quickly one after the other, or both together.'], { key: Bb, done: '2 choruses improvised' }),
        licks(7, 'Licks: Blues', 'Blue third', ['Read the lick. It starts on the minor 3rd (E♭ over C7), slides up to the major 3rd (E), climbs to the 7th (B♭) and comes back down to the root.', 'Play the first two notes quickly, like a guitarist bending one note.']),
        ear(7, 'progression', ['Two progressions that reach the V from a major chord: II-V-I (D7 G7 C in C) and IV-V-I (F G C).', 'Listen to the first chord\'s bass. A step above the tonic for II, a 4th above for IV.', 'The II7 also has a note outside the key (F♯ in C), leaning towards the V.'], { level: '1.4' }),
      ] },
      { week: 8, steps: [
        hands(8, 1, 'arpeggio', ['Play major triad arpeggios round the circle of fourths, both hands together.', 'Notice that the blues moves the same way, F7 to B♭7.']),
        ...song(8, 'tinRoof', 1, { bpm: 80 }),
        ...song(8, 'tinRoof', 2, { bpm: 80, done: 'the head at 80 BPM' }),
        improvise(8, 'tinRoof', ['Use the blues scale, and put rhythm first.', 'Choose just two notes and change only their rhythm.', 'Then make up a short riff and repeat it as the chords change under it.']),
        review(8, 'avalon', 'Review: Avalon from memory', ['Before you open the sheet, play the first phrase of Avalon from memory. The melody and the open 5ths.', 'Then play the whole song once with the band, without stopping.', 'Note the bars where you needed the sheet, and play them again.'],
          { bpm: 80, selfCheck: ['I played the first phrase from memory', 'I played the whole song without stopping', 'I know which bars to practise again'] }),
        ear(8, 'dictation', ['Write 6 notes.', 'As you write each note, sing it on its number in the scale (1, 2, 3...).'], { guesses: 6 }),
      ] },
      { week: 9, steps: [
        hands(9, 1, 'line;progression=jazz blues;line=chordTones', ['Play the notes of each chord, root, 3rd, 5th and 7th, in eighth notes through the blues, both hands together.', 'Change to the next chord\'s notes exactly when it comes.'], { bpm: 80 }),
        ...song(9, 'tinRoof', 3, { bpm: 90, done: 'the head with a walking bass at 90 BPM' }),
        improvise(9, 'tinRoof', ['Use the notes of each chord, and fill the space between them with notes of the scale.', 'Land on a chord tone at the start of each bar.'], { bpm: 90 }),
        ear(9, 'progression', ['The four basic progressions and the turnaround vi-ii-V-I, the chords that bring a chorus back to its first bar.', 'Listen for the bass falling by 5ths three times: A D G C in C.'], { level: '3' }),
      ] },
      { week: 10, steps: [
        hands(10, 1, 'line;progression=jazz blues;line=chordScales', ['Play eighth notes through the scale of each chord of the blues, both hands together.', 'Start each chord on one of its chord tones.'], { bpm: 90, times: 3, keyStep: FOURTH }),
        improvise(10, 'tinRoof', ['Play the head.', 'Improvise two choruses over the walking bass (or over the roots if it is still hard).', 'Play the head again, as in a real performance.'], { bpm: 90, done: 'the head, 2 choruses, the head' }),
        recording(10, 'record', 'Record a blues', ['Record Tin Roof Blues. The head, two improvised choruses, the head again.',
          'Listen back the next day and compare it with your Avalon from Unit 1: is the pulse steadier? Do your phrases leave more space?'],
        { route: ROUTES.leadSheetSightreading, song: 'Tin Roof Blues', bpm: 90, check: 'melody', mute: ['comp'], pattern: 'walking_bass' },
        ['I recorded the head, two choruses and the head', 'The time was steady', 'I knew where I was in the 12 bars', 'I listened back and compared it with my Avalon'], ['sub1-record']),
        introEnding(10, 'tinRoof', { bpm: 90 }),
        ear(10, 'dictation', ['Write 8 notes.', 'Split the melody in two halves of 4 notes, and write one half at a time.'], { guesses: 8 }),
      ] },
      { week: 'sub2', steps: substitutionWeek('sub2', {
        practise: ['In C, the turnaround C A−7 D−7 G7 becomes C A7 D7 G7: each chord is a dominant 7th leading to the next.', 'Listen to the C♯ of A7 and the F♯ of D7, notes new to the key.'],
        sub: 'secondary', exercise: 'line;progression=secondary;line=guide3', song: 'studyBlues', bpm: 90,
        hear: ['Listen to the last bar. The band plays G7 instead of G−7, with B natural instead of B♭.', 'Hear the turnaround F7 D7 G7 C7 as a chain of dominants.'],
        play: ['In the last bar, play G7 (with B natural) where the chart says G−7.'],
        improvise: ['In the turnaround, land on the 3rd of each dominant: F♯ over D7, B over G7, E over C7.', 'Let each one lead up a half step to the next root.'],
        ear: ['progression', ['ii-V-I or II-V-I: is the chord before the V minor (ii), or a dominant 7th (II7)?'], { level: '1.1' }],
      }) },
    ],
  },
  {
    id: 'u3', title: 'The ii-V-I',
    goal: 'Play ii-V-I with shells in 6 keys, and two ii-V songs with both hands.',
    introduction: 'You have already heard ii-V in the blues. Now follow its 3rds and 7ths into I, then put those small movements into shell voicings and songs.',
    recap: 'Recognize ii-V-I by its bass and the guide tones that stay or move by a step. Choose nearby shell shapes so the left hand follows the harmony without jumping.',
    source: 'Kelly and Rasmussen, Book 1, Module 3; Open Music Theory, ii-V-I',
    weekList: [
      { week: 11, steps: [
        hands(11, 2, 'arpeggio;move=diatonic;chord=maj7;notes=1-3-5-7', ['Build a 7th chord on each note of C major, using only notes of the scale.', 'Play the arpeggios with both hands, naming their degrees: Imaj7, ii−7, iii−7, IVmaj7, V7, vi−7, viiø7.', 'Hear D−7 G7 Cmaj7 as the ii-V-I.']),
        hands(11, 1, 'line;move=fourthUp;keys=12;line=guide3', ['Play the guide tones with your right hand, one note per chord, starting from the 3rd of the ii.', 'The exercise goes round all twelve keys; the first time, stop after C, F and B♭.', 'Notice that each guide tone either stays or moves down a half step.'], { check: 'both', bpm: 70 }),
        ...song(11, 'ladyBeGood', 1, { bpm: 80 }),
        ...song(11, 'ladyBeGood', 2, { bpm: 80 }),
        improvise(11, 'ladyBeGood', ['Improvise freely, but land on a guide tone (the 3rd or the 7th) on beat 1 of every bar.']),
        ear(11, 'progression', ['The four basic progressions again.', 'Listen for the ii-V-I\'s bass. It falls a 5th from ii to V, and again from V to I (D G C in C).'], { level: '2' }),
      ] },
      { week: 12, steps: [
        hands(12, 1, 'line;move=fourthUp;keys=12;line=guide7', ['Play the same guide-tone exercise, starting from the 7th of the ii this time.', 'Go round the twelve keys; the first time, stop after six.'], { check: 'both', bpm: 80 }),
        voicings(12, 2, 'shell', 'Shells through endless progressions', ['Play the root, 3rd and 7th of each chord with your left hand.', 'Over D−7 G7 Cmaj7, play D F C, then G F B, then C E B.', 'Keep those small movements as the line changes key.']),
        ...song(12, 'ladyBeGood', 3, { bpm: 90, done: 'the head at 90 BPM with shells' }),
        improvise(12, 'ladyBeGood', ['Use the guide tones, and fill the space between them with notes of the scale.', 'Then try a motif. A two-bar idea played once, repeated, then moved to fit the next ii-V-I.'], { bpm: 90 }),
        ear(12, 'dictation', ['Write 6 notes.', 'Many are notes of the chord playing under them. Listen with the chord in mind.'], { guesses: 6 }),
      ] },
      { week: 13, steps: [
        voicings(13, 1, 'twoHand', 'Two-hand voicings', ['Spread each chord over both hands, five notes.', 'Left hand. The root and the 7th (D and C for D−7).', 'Right hand. The 3rd, the 5th and the 9th above them (F, A and E).', 'Over G7: G and F, then B, D and A. Over Cmaj7: C and B, then E, G and D.', 'The app accepts exactly these five notes, the root at the bottom.']),
        improvise(13, 'ladyBeGood', ['Over each ii-V-I, play short cells: 1-2-3-5 of each chord (D E F A over D−7), then the chord as an arpeggio, 1-3-5-7.', 'Play one cell per chord, then join two into a longer line.'], { bpm: 90, done: 'one chorus improvised' }),
        phrase(13, 'Standards: ii-V-I major 8', ['Read the phrase, from the melody of a standard, over D−7 G7 C.', 'Find its long notes: F over D−7, B over G7, E over C, the 3rds of the chords.', 'Hear the shorter notes walk from one guide tone to the next.'], { bpm: 80 }),
        review(13, 'studyBlues', 'Review: Study Blues in G', ['Play Study Blues in G, a key you have not played it in, with the Charleston comp.', 'Find its chords before you start. G7, C7, D7, and the ii-V A−7 D7. Only the key is new. Keep the tempo you know.', 'Then start once from bar 9, the last line (Practice > Loop), as if you had lost your place.'],
          { key: G, bpm: 90, selfCheck: ['I found the chords in the new key', 'I played two choruses without stopping', 'I came in at bar 9 and kept going'] }),
        ear(13, 'progression', ['The ii-V-I among the basic progressions, and the turnaround vi-ii-V-I.', 'Count the chords. Three for a ii-V-I, four for the turnaround.'], { level: '3' }),
      ] },
      { week: 14, steps: [
        hands(14, 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=guide2', ['Play two guide tones per chord with your right hand, the 3rd and the 7th, through minor ii-V-i\'s.', 'Listen to the half-diminished ii and the V7♭9: the next unit is about them.'], { check: 'both', bpm: 80 }),
        ...song(14, 'honeysuckle', 1, { bpm: 90 }),
        ...song(14, 'honeysuckle', 2, { bpm: 90 }),
        licks(14, 'Licks: Arpeggios', 'Arpeggio 5-7-1-3, scale down to the root', ['Read the lick. From the 5th of the chord it climbs through the 7th, the root and the 3rd (G B♭ C E♭ over C−7), then steps back down to the root.', 'Hear its shape. Up by leaps, down by steps.'], 90),
        ear(14, 'dictation', ['Write 6 notes.', 'Listen to the last note first. Melodies often end on the tonic or the 3rd.'], { guesses: 6 }),
      ] },
      { week: 15, steps: [
        hands(15, 1, 'line;move=fourthUp;keys=12;line=chordScales', ['Play eighth notes through the scale of each chord, both hands together.', 'Start each chord on one of its chord tones.'], { bpm: 80 }),
        ...song(15, 'honeysuckle', 3, { bpm: 100, done: 'the head at 100 BPM' }),
        licks(15, 'Licks: Approach notes', 'Approach into the 5: b5-5-6-7', ['Read the lick. It starts a half step below the 5th (G♭ before G over C−7), lands on the 5th, and climbs the scale to the 7th.', 'Accent the 5th a little, so the ear hears where the line was going.'], 90),
        ear(15, 'progression', ['A minor progression joins the major ones, iv-V-i (F−, G7, C− in C minor).', 'Listen to the last chord. A minor tonic sounds darker.'], { level: '5' }),
      ] },
      { week: 16, steps: [
        voicings(16, 1, 'shell', 'Shells, faster', ['Play shell voicings again, root, 3rd and 7th, in the shape nearest the chord before, now at 70 BPM.', 'Read each chord as it comes, rather than playing from memory.'], 70),
        improvise(16, 'honeysuckle', ['Play the head.', 'Improvise one chorus over the ragtime bass (or over shells if the jumps are still hard).', 'Play the head again.'], { bpm: 100, done: 'the head, one chorus, the head' }),
        introEnding(16, 'honeysuckle', { bpm: 100 }),
        ear(16, 'dictation', ['Write 8 notes.', 'Before writing, sing the whole melody back once with the screen silent; then write it from memory.'], { guesses: 8 }),
      ] },
      { week: 'sub3', steps: substitutionWeek('sub3', {
        practise: ['In each key, the ii-V-I D−7 G7 C becomes D−7 D♭7 C: the V7 is replaced by the dominant a tritone away.', 'Hear the bass fall by half steps, D, D♭, C, while the guide tones stay the same.', 'The key moves up a fourth after each one.'],
        sub: 'tritone', exercise: 'line;progression=tritone;move=fourthUp;keys=12;line=guide3', song: 'honeysuckle', bpm: 100,
        hear: ['Listen before F: the band plays G♭7 instead of C7, and the bass falls by half steps, G, G♭, F.', 'The song already does this once by itself: A♭−7 D♭7 before G−7.'],
        play: ['Where the sheet shows G♭7 (in blue), your ragtime bass plays G♭ (then D♭), and the chord in the middle keeps B♭ and E (spelt F♭).'],
        improvise: ['Over G♭7, play the guide tones of C7, B♭ and E: the two chords share them.', 'Then try the G♭ major triad, and hear it fall to F.'],
        ear: ['progression', ['ii-♭II7-I, the tritone substitute (D♭7 in C), or ii-♭VII7-I, the "backdoor" dominant (B♭7 in C)?', 'Follow the bass into the last chord. From a half step above, or from a step below.'], { level: '8' }],
      }) },
    ],
  },
  {
    id: 'uMinor', title: 'The minor ii-V-i',
    goal: 'Play the minor ii-V-i with shells and guide tones in all keys, and a song in a minor key with both hands.',
    introduction: 'The major ii-V-I already gives you a bass path and two guide-tone lines. In minor, hear the half-diminished ii and the stronger pull of V into i.',
    recap: 'Name the half-diminished ii, the dominant V and the minor tonic separately. Follow their guide tones and let the altered notes of V resolve into i.',
    source: 'Mark Levine, The Jazz Piano Book (ch. 9, minor scale harmony); Jeremy Siskind, Jazz Piano Fundamentals; Open Music Theory, the minor ii-V-i',
    weekList: [
      { week: 'minor1', steps: [
        hands('minor1', 1, 'arpeggio;chord=half;notes=1-3-5-7', ['Play half-diminished chords as arpeggios, both hands together, round the circle of fourths.']),
        ...song('minor1', 'loveMe', 1, { bpm: 90 }),
        improvise('minor1', 'loveMe', ['Use the A minor pentatonic over the A minor bars, and the C major pentatonic over the C major bars.', 'Leave space. Two bars of music, then two bars of rest.'], { bpm: 90 }),
        ear('minor1', 'progression', ['The minor cadence iv-V-i among the major progressions.', 'The minor tonic at the end is the clue. Darker than a major I.', 'Listen for the ♭9 of the V7 before it (A♭ over G7).'], { level: '5' }),
      ] },
      { week: 'minor2', steps: [
        hands('minor2', 1, 'scale;scale=Harmonic minor', ['Play the harmonic minor scale up and down, both hands together.', 'Listen to its raised 7th (B in C minor), a half step under the tonic.'], { times: 4, keyStep: FOURTH }),
        hands('minor2', 2, 'line;progression=minor ii-V-i;move=fourthUp;keys=6;line=guide3', ['Play the guide tones with your right hand, one note per chord, starting from the 3rd of the ii, through minor ii-V-i\'s in six keys.', 'Hear the 3rd of the ii stay as the 7th of the V7, and the V7\'s 3rd rise a half step to the tonic.'], { check: 'both', bpm: 70 }),
        ...song('minor2', 'loveMe', 2, { bpm: 90 }),
        improvise('minor2', 'loveMe', ['Use the notes of Bø7 (B D F A) and of E7 (E G♯ B D) where those chords come, and the A minor pentatonic elsewhere.', 'Land on G♯ over E7: it leads up a half step to A.'], { bpm: 90 }),
        ear('minor2', 'dictation', ['Write 6 notes.', 'Some notes are now outside the key signature, like the raised 7th of a minor key. Write them as a sharp or a flat of the nearest note.'], { guesses: 6, alterations: 'any' }),
      ] },
      { week: 'minor3', steps: [
        hands('minor3', 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=6;line=guide7', ['Play the guide tones with your right hand, starting from the 7th of the ii, through minor ii-V-i\'s in six keys.', 'Hear the 7th of the ii fall a half step to the 3rd of the V7, and the V7\'s 7th fall to the minor 3rd of the i.'], { check: 'both', bpm: 80 }),
        ...song('minor3', 'loveMe', 3, { bpm: 90, done: 'the head at 90 BPM with shells' }),
        improvise('minor3', 'loveMe', ['Over each E7, play its ♭9 (F) and let it fall a half step to E, the 5th of A−7.'], { bpm: 90 }),
        review('minor3', 'ladyBeGood', 'Review: Oh Lady Be Good in F', ['Play Oh Lady Be Good in F, a key you have not played it in, with Type A shells.', 'Find the shells of F, C7 and B♭7 before you start. Only the key is new.', 'Note the bars where you hesitated and loop them.'],
          { key: F, bpm: 80, selfCheck: ['I found the shells in the new key', 'I played the whole song without stopping', 'I know which bars to practise again'] }),
        ear('minor3', 'progression', ['Two minor progressions that walk down from the tonic. I-♭VII-♭VI-V (A−, G, F, E7 in A minor) and i-♭VII-♭VI-♭VII.', 'Listen to the last chord. The V7 pulls back to the tonic, the ♭VII leaves the line hanging.'], { level: '14' }),
      ] },
      { week: 'minor4', steps: [
        hands('minor4', 1, 'scale;scale=Phrygian dominant', ['Play the Phrygian dominant scale up and down, both hands together.', 'Listen for its ♭9 and ♭13 (D♭ and A♭ in C).'], { times: 4, keyStep: FOURTH }),
        ...song('minor4', 'loveMe', 3, { bpm: 100, done: 'the head at 100 BPM with shells' }).slice(1),
        phrase('minor4', 'Standards: minor ii-V-i 4', ['Read the phrase, from the melody of a standard in a minor key.', 'Watch its last notes: B, the 3rd of G7, falls a half step to B♭, the 7th of C−7.'], { bpm: 90 }),
        improvise('minor4', 'loveMe', ['In each minor ii-V-i, play the phrase of the licks step, moved to the song\'s chords.', 'Then answer it with a phrase of your own.'], { bpm: 100 }),
        ear('minor4', 'dictation', ['Write 6 notes, with or without notes outside the key signature.', 'In a minor key, listen for the raised 7th just below the tonic.'], { guesses: 6, alterations: 'any' }),
      ] },
      { week: 'minor5', steps: [
        hands('minor5', 1, 'scale;scale=Locrian #2', ['Play the Locrian ♮2 scale up and down, both hands together.', 'Listen for its natural 2nd (D in C), the note that sets it apart from plain Locrian.'], { times: 4, keyStep: FOURTH }),
        hands('minor5', 2, 'line;progression=minor ii-V-i;move=fourthUp;keys=6;line=chordScales', ['Play eighth notes through the scales of the minor ii-V-i, both hands together: Locrian ♮2 over the ii, Phrygian dominant over the V, melodic minor over the i.', 'Start each chord on one of its chord tones.'], { bpm: 80 }),
        improvise('minor5', 'loveMe', ['Follow the chords with their scales: Locrian ♮2 over Bø7, Phrygian dominant over E7, melodic minor over A−.', 'Keep one motif through the A section and change only its notes as the chords change.'], { bpm: 100 }),
        ear('minor5', 'progression', ['The minor-key descents again, i-♭VII-♭VI-V and i-♭VII-♭VI-♭VII, from other songs.', 'Sing the tonic first, then listen for the last chord leaning back to it, or not.'], { level: '14' }),
      ] },
      { week: 'minor6', steps: [
        hands('minor6', 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=guide3', ['Review the minor ii-V-i with the guide tones in your right hand, now in all twelve keys.', 'Say the name of each chord before it comes.'], { check: 'both', bpm: 80 }),
        ...song('minor6', 'loveMe', 3, { key: G, bpm: 100, done: 'in G (E minor) at 100 BPM',
          what: ['Only the key is new. The tempo is last week\'s. Find the shells of E−7, F♯ø7 and B7 before you start.'] }).slice(1),
        improvise('minor6', 'loveMe', ['Play the head.', 'Improvise one chorus over the shells.', 'Play the head again.'], { key: G, bpm: 100, done: 'the head, one chorus, the head' }),
        introEnding('minor6', 'loveMe', { bpm: 100 }),
        ear('minor6', 'dictation', ['Write 8 notes, with or without notes outside the key signature.', 'Aim for two hearings at most.'], { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'u4', title: 'Song form and Rhythm Changes',
    goal: 'Keep your place in a 32-bar form while comping and improvising.',
    introduction: 'You can follow individual cadences. Now hear where they sit in an entire tune. Repeated A sections, a contrasting bridge, and the return to the head.',
    recap: 'Track AABA or ABAC in eight-bar phrases. Let repeated material identify the A sections, and use the bridge and turnaround to find your way home.',
    source: 'Kelly and Rasmussen, Book 1, Module 4 (song form, What Is This Thing Called Love?, melodic embellishment); Rhythm Changes added for the course',
    weekList: [
      { week: 17, steps: [
        hands(17, 1, 'line;progression=I-vi-ii-V;line=guide3', ['Play the I-vi-ii-V turnaround with the guide tones in your right hand.', 'Listen for it in this unit\'s songs. It takes them back to their first bar.'], { check: 'both', bpm: 80 }),
        ...song(17, 'justYou', 1, { bpm: 100 }),
        ...song(17, 'justYou', 2, { bpm: 100 }),
        ...song(17, 'justYou', 3, { bpm: 100, done: 'the head at 100 BPM without losing a bar' }),
        improvise(17, 'justYou', ['Play the melody, and embellish it: some notes a little early (anticipation), some a little late (delay).'], { bpm: 100 }),
        ear(17, 'progression', ['The basic progressions with two turnarounds, vi-ii-V-I and IV-V-I-vi.', 'Listen to the last chord. Home (I), or the relative minor (vi, the minor chord whose key shares all the notes of the major key)?'], { level: '4' }),
      ] },
      { week: 18, steps: [
        hands(18, 1, 'line;progression=rhythm changes;line=guide3', ['Play the A section of Rhythm Changes with the guide tones in your right hand.', 'The chords change twice a bar. Plan the smallest move from each chord to the next.'], { check: 'both', bpm: 90 }),
        improvise(18, 'justYou', ['Alternate a phrase of the melody with a phrase of your own, all the way through the song.'], { bpm: 100, done: 'one chorus with the band' }),
        ...song(18, 'gotRhythm', 1, { bpm: 100 }),
        ...song(18, 'gotRhythm', 2, { bpm: 100 }),
        ear(18, 'dictation', ['Write 8 notes.', 'Listen for repeated notes and shapes. A melody often says the same thing twice, a little changed.'], { guesses: 8 }),
      ] },
      { week: 19, steps: [
        hands(19, 1, 'line;progression=rhythm changes;line=guide2', ['Play two guide tones per chord, the 3rd and the 7th, through the A section of Rhythm Changes, both hands together.', 'Follow the top note with your ear. It moves by a half step or stays.'], { bpm: 100 }),
        ...song(19, 'gotRhythm', 3, { bpm: 110, done: 'the A sections at 110 BPM' }),
        licks(19, 'Licks: Neighbours and turns', 'Turn around the 3', ['Read the lick. It circles the 3rd of the chord (E over C), down to the root and back in quick sixteenths, then touches the 5th and returns to the 3rd.', 'Practise the quick notes slowly at first.', 'Listen for the 3rd each time it returns.'], 100),
        review(19, 'justYou', 'Start anywhere: Just You, Just Me', ['In Practice > Loop, choose bars 17 to 32: the bridge and the last A section.', 'Play from the bridge to the end with the band, as if you had come in there.', 'Then choose bars 25 to 32 and start from the last A.', 'Make a mistake on purpose in the bridge and keep going. Catch the next chord, not the missed one.'],
          { bpm: 100, done: 'the bridge and the last A at 100 BPM, 90% of the notes right', selfCheck: ['I started on the bridge and came back into the last A', 'I started on the last A', 'I recovered after a mistake without stopping'] }),
        ear(19, 'progression', ['The turnarounds again. The A section of Rhythm Changes is I-vi-ii-V over and over, named here from its vi, vi-ii-V-I.', 'Count four chords, and follow the bass falling by 5ths.'], { level: '4' }),
      ] },
      { week: 20, steps: [
        hands(20, 1, 'line;progression=iii-VI-ii-V;line=guide3', ['Play the iii-VI-ii-V turnaround with the guide tones in your right hand.'], { check: 'both', bpm: 90 }),
        improvise(20, 'gotRhythm', ['Add approach notes to the melody.', 'Then quote it: start a phrase with the melody\'s first notes, and go on your own way.'], { bpm: 110, done: 'the head, one chorus, the head' }),
        introEnding(20, 'gotRhythm', { bpm: 110 }),
        review(20, 'honeysuckle', 'Review: Honeysuckle Rose in B♭', ['Play Honeysuckle Rose in B♭: its A section is now C−7 F7, the ii-V of B♭. Find it before you start.', 'Play it once through with the ragtime bass, then start once from the bridge, bar 9 (Practice > Loop).'],
          { key: Bb, bpm: 90, selfCheck: ['I found the ii-V in the new key', 'I played the whole song without stopping', 'I came in at the bridge and kept going'] }),
        ear(20, 'dictation', ['Write 8 notes.', 'Listen for leaps of a 4th or a 5th: they often jump between the root and the 5th of the chord.'], { guesses: 8 }),
      ] },
      { week: 21, steps: [
        hands(21, 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=chordTones', ['Play the chord tones of each chord of the minor ii-V-i in eighth notes, through all keys, both hands together.'], { bpm: 90 }),
        ...song(21, 'thisThing', 1, { bpm: 100 }),
        ...song(21, 'thisThing', 2, { bpm: 100, done: '90% of the notes right at 100 BPM' }),
        improvise(21, 'thisThing', ['Embellish the melody. Anticipate and delay some notes, and add approach notes.', 'Then answer each phrase of the melody with one of your own.'], { bpm: 100 }),
        ear(21, 'progression', ['The two minor-key descents again, i-♭VII-♭VI-V and i-♭VII-♭VI-♭VII.', 'Sing the tonic before each question; then listen. Does the last chord lean back to it (V), or not (♭VII)?'], { level: '14' }),
      ] },
      { week: 22, steps: [
        voicings(22, 1, 'rootless', 'Rootless voicings', ['Play rootless voicings with your left hand. The 3rd, the 7th and the 9th (and the 5th or the 13th if you like), no root.'], 60),
        ...song(22, 'thisThing', 3, { bpm: 100 }),
        improvise(22, 'thisThing', ['Play the head.', 'Improvise one chorus over the rootless voicings (or over shells).', 'Play the head again.'], { bpm: 100, done: 'the head, one chorus, the head' }),
        ear(22, 'dictation', ['Write 8 notes, after hearing the melody twice at most.', 'Trust your first impression, then check it by singing.'], { guesses: 8 }),
      ] },
      { week: 'sub4', steps: substitutionWeek('sub4', {
        practise: ['In C, the turnaround C A−7 D−7 G7 becomes C C♯°7 D−7 G7.', 'Hear the bass climb by half steps, C, C♯, D, into the ii.'],
        sub: 'passingDim', exercise: 'line;progression=passing dim;line=guide3', song: 'gotRhythm', bpm: 110,
        hear: ['Listen to the A sections. The band plays B°7 between B♭ and C−7.', 'Hear the bass walk up by half steps: B♭, B, C.'],
        play: ['Walk your bass B♭, B, C there.'],
        improvise: ['Over B°7, play its arpeggio going up (B, D, F, A♭), and let it lead into the root of C−7.'],
        ear: ['progression', ['A review of the progressions so far, the pop progressions included (I-V-vi-IV, vi-IV-I-V, I-vi-IV-V).', 'Name the first chord before anything else. The tonic, IV, ii or vi.'], { level: '7' }],
      }) },
    ],
  },
  {
    id: 'uAltered', title: 'Altered dominants',
    goal: 'Hear and play the b9 and b13 of a dominant chord. In rootless voicings, and in lines that resolve them.',
    introduction: 'You know how a dominant resolves in major and minor. Change one of its colour notes, then listen for the tension to settle into the next chord.',
    recap: 'Hear the flat 9th and flat 13th as tensions with destinations. Put them in a rootless voicing or a short line, then resolve them deliberately.',
    source: 'Mark Levine, The Jazz Piano Book (ch. 8, altering notes in left-hand voicings; ch. 9, melodic minor and diminished scale harmony); Jeremy Siskind, Jazz Piano Fundamentals, Book 1 (units 10 to 12)',
    weekList: [
      { week: 'alt1', steps: [
        hands('alt1', 1, 'line;progression=ii-V7b9-I;move=fourthUp;keys=12;line=guide3', ['Play the guide tones with your right hand through ii-V7♭9-I\'s.', 'Listen for the ♭9 of the V in the band\'s chords, and for its release on the I.'], { check: 'both', bpm: 80 }),
        hands('alt1', 2, 'scale;scale=Half-whole diminished', ['Play the half-whole diminished scale up and down, both hands together.', 'Feel the pattern under your fingers. A half step, a whole step, again and again.'], { times: 4, keyStep: FOURTH }),
        voicings('alt1', 3, 'rootless', 'Rootless voicings with alterations', ['Play rootless voicings with the dominants altered. A 7♭9 chord takes the ♭9 instead of the 9th.', 'A 7♭9♭13 chord also takes the ♭13 instead of the 13th.', 'The endless line brings in some altered chords by itself.'], 70),
        ...song('alt1', 'thisThing', 3, { bpm: 110, subs: ['altered'], title: 'What Is This Thing Called Love? with altered dominants',
          what: ['The dominant chords now have their ♭9 (and their ♭13 before a minor chord), written on the sheet. Play them in your rootless voicings.'], done: 'the head at 110 BPM, the altered dominants included' }),
        ear('alt1', 'progression', ['Everything so far, with two dominants that replace the V: ii-♭II7-I (a half step above the tonic) and ii-♭VII7-I (a step below).', 'Listen to the bass of the chord before the tonic.'], { level: '9' }),
      ] },
      { week: 'alt2', steps: [
        hands('alt2', 1, 'line;progression=minor ii-V7b9b13-i;move=fourthUp;keys=12;line=guide2', ['Play two guide tones per chord with your right hand, the 3rd and the 7th, through minor ii-V7♭9♭13-i\'s.', 'Over the V, listen for the ♭9 and the ♭13 in the band.'], { check: 'both', bpm: 80 }),
        hands('alt2', 2, 'scale;scale=Altered', ['Play the altered scale up and down, both hands together.', 'Find the melodic minor scale in it, starting a half step above the root (D♭ melodic minor for C altered).'], { times: 4, keyStep: FOURTH }),
        improvise('alt2', 'thisThing', ['Over each altered dominant, play its ♭9 or its ♭13.', 'Resolve it down a half step into the next chord.'], { bpm: 110, subs: ['altered'] }),
        ear('alt2', 'dictation', ['Write 8 notes, with notes outside the key signature.', 'Like the ♭9 of an altered dominant, such notes usually sit a half step from a note of the key and move to it.'], { guesses: 8, alterations: 'with' }),
      ] },
      { week: 'alt3', steps: [
        hands('alt3', 1, 'line;progression=ii-V7b9-I;move=fourthUp;keys=12;line=chordScales', ['Play eighth notes through the scale of each chord, both hands together: Dorian over the ii, Phrygian dominant over the V7♭9, the major scale over the I.', 'Start each chord on a chord tone, and let the ♭9 fall a half step into the next chord.'], { bpm: 90 }),
        ...song('alt3', 'loveMeAltered', 3, { bpm: 110, subs: ['altered'], title: 'Love Me Or Leave Me with altered dominants', done: 'the head at 110 BPM with rootless voicings' }),
        improvise('alt3', 'loveMeAltered', ['Over each E7♭9♭13, play F, its ♭9, moving down to E.', 'Then play C, its ♭13, and hold it into A−7, where it becomes the 3rd.'], { bpm: 110, subs: ['altered'] }),
        review('alt3', 'loveMe', 'Review: Love Me Or Leave Me from memory', ['Before you open the sheet, play the first 8 bars from memory. The melody and the shells.', 'Then play the whole song with the band, in rootless voicings if you can, else in shells.'],
          { bpm: 100, selfCheck: ['I played the first 8 bars from memory', 'I played the whole song without stopping', 'I heard the minor ii-V-i at the end of each A section'] }),
        ear('alt3', 'progression', ['The minor-key progressions among everything else. I-♭VII-♭VI-V, i-♭VII-♭VI-♭VII and iv-V-i.', 'Listen for the V7\'s pull to the minor tonic.'], { level: '15' }),
      ] },
      { week: 'alt4', steps: [
        hands('alt4', 1, 'line;progression=minor ii-V7b9b13-i;move=fourthUp;keys=12;line=chordScales', ['Play eighth notes through the scales of the minor ii-V7♭9♭13-i, both hands together: Locrian ♮2 over the ii, Phrygian dominant over the V, melodic minor over the i.'], { bpm: 90 }),
        improvise('alt4', 'loveMeAltered', ['Play the head.', 'Improvise one chorus in which every dominant chord has an altered note in your line, resolved into the next chord.', 'Play the head again.'], { bpm: 120, subs: ['altered'], done: 'the head, one chorus, the head' }),
        introEnding('alt4', 'thisThing', { bpm: 110 }),
        ear('alt4', 'dictation', ['Write 8 notes, with or without notes outside the key signature.', 'Aim for three hearings at most.'], { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'uMinorBlues', title: 'The minor blues',
    goal: 'Play a minor blues with rootless voicings and a walking bass, and improvise over it for several choruses with a shape.',
    introduction: 'The 12-bar form is familiar, and the minor ii-V-i is in your ear. Combine them here, noticing where the minor tonic gives way to other chord colours.',
    recap: 'Keep the 12-bar form through the minor i, iv and dominant turnaround. Use the minor blues scale as a starting sound, and aim for each changing chord when it matters.',
    source: 'Kerry Politzer, Beginning Jazz Piano (the minor blues module); Duke Ellington and Bubber Miley, Black and Tan Fantasy (1927); Mark Levine, The Jazz Piano Book',
    weekList: [
      { week: 'mblues1', steps: [
        hands('mblues1', 1, 'line;progression=minor blues;line=guide3', ['Play the guide-tone line through the minor blues with your right hand, one note per chord.', 'Listen to how dark it sounds. The minor chords\' 3rds are a half step lower than in the major blues.'], { check: 'both', bpm: 80 }),
        ...song('mblues1', 'minorBlues', 1, { bpm: 100 }),
        ...song('mblues1', 'minorBlues', 2, { bpm: 100 }),
        improvise('mblues1', 'minorBlues', ['Use the C minor pentatonic or the blues scale across the whole form.', 'Repeat a short riff, changing it a little each time.', 'On A♭7 and G7, listen for notes that need to move into the next chord.'], { bpm: 100 }),
        ear('mblues1', 'progression', ['Bars 9 and 10 of the minor blues are ♭VI7 and V7 (A♭7 G7 in C minor); the same two chords end i-♭VII-♭VI-V.', 'Listen for the bass falling a half step from ♭VI to V.'], { level: '14' }),
      ] },
      { week: 'mblues2', steps: [
        hands('mblues2', 1, 'line;progression=minor blues;line=guide2', ['Play two guide tones per chord through the minor blues with your right hand, the 3rd and the 7th.', 'Listen to bar 9: G♭ and C over A♭7 move to F and B over G7♭9♭13, then settle on C−7.'], { check: 'both', bpm: 90 }),
        ...song('mblues2', 'minorBlues', 3, { bpm: 110, done: '2 choruses at 110 BPM with rootless voicings' }),
        improvise('mblues2', 'minorBlues', ['Now follow the chords: Dorian over C−7 and F−7, Mixolydian over A♭7, the ♭9 and ♭13 over G7♭9♭13.'], { bpm: 110 }),
        ear('mblues2', 'dictation', ['Write 8 notes, with or without notes outside the key signature.', 'Listen for the blue notes. The ♭3 and the ♭5 of the blues scale.'], { guesses: 8, alterations: 'any' }),
      ] },
      { week: 'mblues3', steps: [
        hands('mblues3', 1, 'line;progression=minor blues;line=chordScales', ['Play eighth notes through the scales of the minor blues, both hands together: Dorian over C−7 and F−7, Mixolydian over A♭7, Phrygian dominant over G7♭9♭13.'], { bpm: 90 }),
        ...song('mblues3', 'blackTan', 1, { bpm: 100 }),
        ...song('mblues3', 'blackTan', 2, { bpm: 100 }),
        improvise('mblues3', 'blackTan', ['In the first 12 bars, a minor blues in B♭ minor, use the B♭ minor pentatonic and blues scale.', 'In the second strain, in B♭ major, change to the major scale.'], { bpm: 100 }),
        review('mblues3', 'tinRoof', 'Review: Tin Roof Blues in F', ['Play Tin Roof Blues in F with your walking bass. The blues of Unit 2 in a new key.', 'Walk the first line before you start: F to B♭ and back. Only the key is new.'],
          { key: F, bpm: 90, selfCheck: ['I walked the bass in the new key', 'I played the whole song without stopping', 'I knew where I was in the 12 bars'] }),
        ear('mblues3', 'progression', ['Every progression of the screen, major and minor.', 'First decide whether the tonic is major or minor, then name the chords.'], { level: '15' }),
      ] },
      { week: 'mblues4', steps: [
        hands('mblues4', 1, 'line;progression=minor blues;line=guide7', ['Play the guide-tone line through the minor blues with your right hand, starting from the 7th this time.'], { check: 'both', bpm: 100 }),
        ...song('mblues4', 'blackTan', 3, { bpm: 110, done: 'the whole tune with a walking bass at 110 BPM' }),
        improvise('mblues4', 'minorBlues', ['Play the head.', 'Improvise three choruses with a shape. The first low and sparse, the second higher and busier, the third the highest and busiest.', 'Play the head again.'], { bpm: 110, done: 'the head, 3 choruses, the head' }),
        introEnding('mblues4', 'minorBlues', { bpm: 100 }),
        recording('mblues4', 'record', 'Record a minor blues', ['Record Minor Study Blues. The intro, the head, three improvised choruses, the head and the ending.',
          'Listen back the next day and compare it with your blues of Unit 2: where is the pulse steadier, does the left hand leave room for the melody, how often did you look at the chart?',
          'Choose one difference to work on, and record a second take if you like.'],
        { route: ROUTES.leadSheetSightreading, song: 'Minor Study Blues', bpm: 100, frame: 'minorBlues', check: 'melody', mute: ['comp'], pattern: 'rootless_charleston' },
        ['I recorded it', 'My solo had a shape. From low and sparse to high and busy', 'I kept the form', 'I compared it with my blues of Unit 2'], ['w10-record']),
        ear('mblues4', 'dictation', ['Write 8 notes, a review.', 'Write each melody after two hearings.'], { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'u5', title: 'Ballad and bossa',
    goal: 'Play slowly and evenly, and feel the bossa.',
    introduction: 'Use the same chord reading in two different feels. A ballad exposes every note; a bossa needs even eighths and a light, repeating bass-and-chord rhythm.',
    recap: 'In a ballad, leave space and let voicings ring. In a bossa, keep straight eighths and the two-bar pulse steady without turning it into swing.',
    source: 'Added for the course; rootless voicings from Mark Levine, The Jazz Piano Book (ch. 7); styles from the band',
    weekList: [
      { week: 23, steps: [
        voicings(23, 1, 'rootless', 'Rootless voicings, faster', ['Play rootless voicings again, a little faster.'], 70),
        ...song(23, 'embraceable', 1, { bpm: 60 }),
        ...song(23, 'embraceable', 2, { bpm: 60, timing: 60, done: 'even notes: 90% right at 60 BPM, each note within 60 ms on average' }),
        improvise(23, 'embraceable', ['Improvise with long notes and space.', 'Let a note ring for a whole bar, and listen to it against the chords.'], { bpm: 60 }),
        ear(23, 'dictation', ['Write 6 notes. Lower the tempo on the screen, as befits a ballad week.', 'Hold each note in your ear and sing it before looking for it on the keyboard.'], { guesses: 6 }),
      ] },
      { week: 24, steps: [
        voicings(24, 1, 'rootless', 'Rootless voicings, faster still', ['Play rootless voicings at 80 BPM.', 'When you miss a chord, do not stop. Find the next one in time, as with a band.'], 80),
        ...song(24, 'embraceable', 3, { bpm: 60, done: 'one whole chorus at 60 BPM' }),
        improvise(24, 'embraceable', ['Improvise for 8 bars, then play the melody.', 'Among the long notes, play one phrase in double time (twice as fast), then come back to long notes.'], { bpm: 60 }),
        introEnding(24, 'embraceable', { bpm: 60 }),
        ear(24, 'progression', ['Two progressions with a minor iv in a major key: V-iv-I and I-III-IV-iv (F− in C).', 'Listen for the one note that changes, the 3rd of the IV falling a half step (A to A♭ in C).'], { level: '12' }),
      ] },
      { week: 25, steps: [
        voicings(25, 1, 'twoHand', 'Bossa comping with two hands', ['Play two-hand voicings in the two-bar bossa rhythm.', 'Bar 1: beat 1, the "and" of 2, beat 4. Bar 2: the "and" of 1, beat 3, the "and" of 4.', 'Count it out loud slowly before playing: "1 (2) and (3) 4, (1) and (2) 3 (4) and".'], 100, 'bossa-nova'),
        ...song(25, 'wonderful', 1, { bpm: 120 }),
        ...song(25, 'wonderful', 2, { bpm: 120 }),
        ...song(25, 'wonderful', 3, { bpm: 120, done: 'the head at 120 BPM' }),
        improvise(25, 'wonderful', ['Improvise with short rhythmic motifs two bars long, repeated and varied.', 'Try starting your motifs on an "and" rather than on the beat.'], { bpm: 120 }),
        ear(25, 'dictation', ['Write 8 notes.', 'Name the first and the last notes before anything else, then fill in the middle.'], { guesses: 8 }),
      ] },
      { week: 26, steps: [
        hands(26, 1, 'line;move=fourthUp;keys=12;line=chordScales', ['Review the ii-V-I chord scales in eighth notes, both hands together, faster than in Unit 3.', 'Keep the eighths swung and light; if you tense up, go back to 80 BPM and climb 5 BPM at a time.'], { bpm: 100 }),
        improvise(26, 'wonderful', ['Play the head.', 'Improvise one chorus over the bossa.', 'Play the head again.'], { bpm: 120, done: 'the head, one chorus, the head' }),
        ...song(26, 'teaForTwo', 2, { bpm: 120, done: 'the head in bossa' }),
        review(26, 'gotRhythm', 'Review: I Got Rhythm from memory', ['Play the chorus of I Got Rhythm (from bar 29) from memory as far as you can, then go on with the sheet.', 'Start once from the bridge, bars 45 to 63 (Practice > Loop), and come back into the last A.'],
          { bpm: 110, selfCheck: ['I played the first A from memory', 'I came in at the bridge and found the last A', 'I played the whole chorus without stopping'] }),
        ear(26, 'progression', ['A review of the progressions so far, the minor iv included.', 'Answer quickly, then play the progression again to check.'], { level: '13' }),
      ] },
    ],
  },
  {
    id: 'u6', title: 'Modal playing',
    goal: 'Improvise in phrases over long chords.',
    introduction: 'Earlier songs moved through many chords. Here a chord lasts for many bars, so the rhythm, shape and characteristic note of a mode carry the phrase.',
    recap: 'Hear the difference between Dorian and natural minor at the 6th. Over a long chord, develop a motif, leave space, and use the bridge to change its colour.',
    source: 'Added for the course; chord scales from Open Music Theory, fourth chords from Mark Levine, The Jazz Piano Book',
    weekList: [
      { week: 27, steps: [
        voicings(27, 1, 'quartal', 'Quartal voicings', ['Play quartal voicings. Notes stacked in 4ths, taken from the chord\'s scale.'], 80),
        hands(27, 2, 'scale;scale=Dorian;pattern=thirds;direction=up', ['Play the Dorian scale in thirds (C E♭, D F, E♭ G and so on), both hands together.'], { bpm: 80, times: 4, keyStep: FOURTH }),
        ...song(27, 'modalStudy', 1, { bpm: 100 }),
        ...song(27, 'modalStudy', 2, { bpm: 100 }),
        improvise(27, 'modalStudy', ['Improvise in phrases of two bars, each followed by two bars of rest.', 'With so few chords, let the phrasing give the music its shape.'], { bpm: 100, done: '2 minutes without stopping at 100 BPM' }),
        ear(27, 'dictation', ['Write 8 notes.', 'Find the tonic first, then hear every note as a step above or below it.'], { guesses: 8 }),
      ] },
      { week: 28, steps: [
        hands(28, 2, 'scale;scale=Aeolian (natural minor)', ['Play the Aeolian scale (the natural minor) up and down, both hands together.', 'Then play Dorian again, and listen to the one note that changes, the 6th (A♭, then A, in C).', 'Modal Study is Dorian. Make its 6th heard.'], { bpm: 100, times: 4, keyStep: FOURTH }),
        ...song(28, 'modalStudy', 3, { bpm: 100, done: 'one whole chorus with the band' }),
        improvise(28, 'modalStudy', ['Use the Dorian scale and the minor pentatonic, and move between them.', 'Let the pentatonic sound open, and add Dorian\'s 6th for colour (B over D−7, C over E♭−7).'], { bpm: 100 }),
        licks(28, 'Licks: Scale lines', 'The Lick', ['Read "The Lick", the most famous phrase in jazz. Up the Dorian scale from the root (C D E♭ F over C−7), back to D, and down through B♭ to the root.', 'Hear how a run, a leap back and a turn onto a strong note make a phrase.'], 100),
        review(28, 'thisThing', 'Review: What Is This Thing Called Love? in F', ['Play What Is This Thing Called Love? in F with rootless voicings. Its A section is now Cø7 F7♭9 B♭−6, Gø7 C7 F.', 'Find the voicings of the first four chords before you start; keep the tempo you know.'],
          { key: F, bpm: 100, selfCheck: ['I found the voicings in the new key', 'I played the whole song without stopping', 'I heard the two minor ii-V\'s of each A section'] }),
        ear(28, 'progression', ['A final review of every progression of the screen, major and minor.'], { level: '15' }),
      ] },
      { week: 29, steps: [
        voicings(29, 1, 'quartal', 'Quartal voicings, review', ['Play quartal voicings through endless progressions, at a faster tempo.'], 100),
        improvise(29, 'modalStudy', ['Improvise two choruses.', 'Take one motif up a half step when the bridge moves to E♭−7, and bring it back down afterwards.'], { bpm: 110, done: 'the head, 2 choruses, the head' }),
        ear(29, 'dictation', ['Write 8 notes, a final review.', 'Try to write the whole melody at the first hearing.'], { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'review', title: 'Review',
    goal: 'A song of every unit in a key not used yet, a little faster; recordings compared with the earlier ones; then a standard you have never played, learnt on your own.',
    introduction: 'Return to a song of each unit in a new key and at a slightly quicker pace. Notice which skills now feel automatic and which need a slower return to their unit. Then learn an unfamiliar standard with no step-by-step help.',
    recap: 'Keep the form and pulse while the key changes. In your recordings, listen for clear chord movement, space between phrases and a convincing return to the head. Unit 11 then leaves jazz for Baroque improvisation, with the same ears.',
    source: "As in Kelly and Rasmussen's module projects",
    weekList: [
      { week: 'review1', steps: [
        ...song('review1', 'avalon', 3, { key: Bb, bpm: 100, done: 'in B♭ at 100 BPM' }).slice(1),
        ...song('review1', 'tinRoof', 3, { key: F, bpm: 100, done: 'in F at 100 BPM' }).slice(1),
        ...song('review1', 'honeysuckle', 3, { key: C, bpm: 110, done: 'in C at 110 BPM' }).slice(1),
        ...song('review1', 'loveMe', 3, { key: F, bpm: 110, done: 'in F (D minor) at 110 BPM' }).slice(1),
        ...song('review1', 'gotRhythm', 3, { key: Eb, bpm: 120, done: 'in E♭ at 120 BPM' }).slice(1),
      ] },
      { week: 'review2', steps: [
        ...song('review2', 'thisThing', 3, { key: Eb, bpm: 110, subs: ['altered'], done: 'in E♭ at 110 BPM, the altered dominants included' }).slice(1),
        ...song('review2', 'minorBlues', 3, { key: G, bpm: 110, done: 'in G minor at 110 BPM' }).slice(1),
        ...song('review2', 'embraceable', 3, { key: F, bpm: 70, done: 'in F at 70 BPM' }).slice(1),
        ...song('review2', 'wonderful', 3, { key: F, bpm: 120, done: 'in F at 120 BPM' }).slice(1),
        ...song('review2', 'modalStudy', 3, { key: G, bpm: 120, done: 'a fourth higher at 120 BPM' }).slice(1),
        recording('review2', 'record', 'Record a blues and a standard', ['Record a blues and a standard of your choice, each with the head, a chorus of comping, a solo and the head again.',
          'Listen back the next day, and compare them with your recordings of Avalon (Unit 1), the blues (Unit 2) and the minor blues. What has changed?'],
        { route: ROUTES.leadSheetSightreading, song: 'Tin Roof Blues', bpm: 110, check: 'melody', mute: ['comp'], pattern: 'walking_bass' },
        ['I recorded a blues', 'I recorded a standard', 'I kept the form', 'I compared them with my earlier recordings'], ['sub1-record', 'w10-record', 'mblues4-record']),
      ] },
      { week: 'review3', steps: [
        step('review3', 'standard1', 'check', 'A standard of your own. Listen and map it', ['In Lead Sheet Sightreading, choose a standard you have never played. A swing or ballad song of 32 bars, from the song list.',
          'Listen to it once with the band, without playing.', 'Name its form (AABA, ABAC...), its key, and the bar where each section starts.',
          'Find the cadences you know, ii-V-I\'s, turnarounds, a minor ii-V, a secondary dominant.'], 'every box ticked',
        { route: ROUTES.leadSheetSightreading, check: 'melody' },
        { selfCheck: ['I chose a song I had never played', 'I can name its form and its key', 'I marked the cadences I recognised'], why: 'Learning a song on your own is the goal of the whole course. The steps of each unit, done this time without the lesson telling you how.' }),
        step('review3', 'standard2', 'song', 'A standard of your own. Learn it', ['Learn the melody, one section at a time (Practice > Loop).',
          'Add the bass (stage 1), then choose a left hand. Shells, rootless voicings or one of the course\'s patterns.',
          'Find the hardest change, and decide how to practise it: hands apart, looped, or slower.', 'Decide where you would start again if you got lost. The start of each section.'], 'every box ticked',
        { route: ROUTES.leadSheetSightreading, check: 'both', leftHand: 'bass' },
        { selfCheck: ['I can play the melody with a bass', 'I chose a left hand and can keep it going', 'I practised the hardest change on its own', 'I can start from any section'], why: REVIEW_WHY }),
        recording('review3', 'record1', 'A standard of your own. Perform it', ['Plan an intro (4 bars), the head, one chorus of improvisation, the head and an ending.', 'Record the whole performance in one take.'],
          { route: ROUTES.leadSheetSightreading, check: 'melody', mute: ['comp'] },
          ['I planned the intro, the solo and the ending', 'I recorded the whole performance without stopping']),
        recording('review3', 'record2', 'A standard of your own. A second take', ['The next day, listen to your first take. Note one convincing moment and one passage to revise.', 'Practise that passage, then record a second take.', 'Compare the two takes below.'],
          { route: ROUTES.leadSheetSightreading, check: 'melody', mute: ['comp'] },
          ['I noted one convincing moment', 'I practised the passage to revise', 'I recorded a second take and compared the two'], ['review3-record1']),
      ] },
    ],
  },
  {
    id: 'baroque', title: 'Baroque Improvisation',
    goal: 'Build a figuration prelude with an opening, harmonic journey and cadence; then lead two voices through the chords.',
    introduction: 'The jazz work taught you to hear a bass, a cadence and smooth-moving voices. Apply those skills to a different style. First a repeated figuration over chords, then key journeys and two independent voices.',
    recap: 'A prelude needs a clear opening, a journey and a cadence. Keep its figuration steady, lead each voice into the next chord, and make the ending sound settled.',
    source: "John Mortensen, The Pianist's Guide to Historic Improvisation (2020), ch. 2, the figuration prelude; Austin Gross, The Improvisation of Figuration Preludes and the Enduring Value of Bach Family Pedagogy (Journal of Music Theory Pedagogy 27, 2013); Kellian Camus, Improvise ton premier prélude, comme Bach; Michael Callahan, Improvising Motives (Integral 24, 2010), after Wiedeburg; Robert Gjerdingen, Music in the Galant Style (2007); ideas only",
    weekList: [
      { week: 'baroque1', steps: [
        prelude('baroque1', 'hands1', 'hands', 'prelude',
          ['Play the four chords of Bach\'s opener, one a bar: C, D−7/C, G7/B, C.', 'Strike each one as a block on beat 1 and hold it for the bar.', 'Right hand, three notes: G C E, then A D F, then G D F, then G C E.', 'Notice how little the hand moves. From chord to chord only one or two fingers change key.', 'The staff of the exercise writes only the top voice; the chord symbols give you the rest.'],
          { way: 'block', times: 4, done: '90% of the chords right, 4 times through, at 60 BPM' }),
        prelude('baroque1', 'hear', 'listen', 'prelude;texture=bach',
          ['Press play and listen to the opener as Bach broke it.', 'The first time, follow the top note: E, F, F, E.', 'The second time, follow the bass: C, C, B, C.'],
          { way: 'hear', title: 'Hear the opener as Bach broke it', done: 'you can sing the top voice, E F F E, while it plays' }),
        prelude('baroque1', 'opener1', 'hands', 'prelude;texture=broken',
          ['Break the chords up and back. Low, middle, top, middle, in even eighth notes, twice in each bar.', 'Read the staff the first time through, then try to look away. The shape is the same in every bar.', 'Keep the eighths straight: Baroque music does not swing.'],
          { way: 'read', bpm: 70 }),
        bach('baroque1', 'bach1', 'Prelude in C major, BWV 846 (bars 1–4)',
          ['Read the first four bars of the Prelude in C major as Bach wrote them. The opener, in his figure.', 'In each half bar, wait an eighth note (the left hand plays there), then go up the three notes twice in sixteenths.', 'Read the first bar, then follow the chord symbols. The hand moves as it did in block chords.', 'When the bass is easy, add the note Bach writes above it, a sixteenth later (C and E, C and D, B and D, C and E).'],
          { bpm: 50, times: 2 }),
        prelude('baroque1', 'improvise', 'improvise', 'prelude',
          ['Keep your right hand on the three notes of each chord and choose an order for them. Top to bottom; low, top, middle; the two lower notes together, then the top one...', 'Keep that one pattern for all four bars.', 'When it is steady, try a second pattern.', 'The app checks that each chord is complete over its bass and that a key is played on every beat; the order is up to you.'],
          { way: 'free', title: 'Your own figuration on the opener', done: 'every chord complete in two patterns of your own, at 60 BPM',
            selfCheck: ['I kept one pattern for all four bars', 'My left hand held the bass under the pattern', 'I played a second pattern of my own'] }),
        ear('baroque1', 'progression', ['Two cadences of Bach\'s preludes, ii-V-I (D−7 G7 C in C) and IV-V-I (F G7 C).', 'Listen to the chord before the V: the ii is minor; the IV is major, brighter and more open.'], { level: '1.3' }),
      ] },
      { week: 'baroque2', steps: [
        prelude('baroque2', 'hands1', 'hands', 'prelude;key=9;mode=minor',
          ['Play the opener in A minor in block chords: A−, Bø7/A, E7/G♯, A−.', 'Right hand: E A C, then F B D, then E B D, then E A C.', 'Listen to the G♯ in the bass pull up to A.'],
          { way: 'block', times: 4, done: '90% of the chords right, 4 times through, at 60 BPM' }),
        prelude('baroque2', 'hands2', 'hands', 'prelude;section=pedal;move=fifthUp;keys=2',
          ['Keep the bass on the tonic under all four chords: C, D−7/C, G7/C, C.', 'Over the G7, play G B F with your right hand. The bass no longer plays the B.', 'Listen to the G7 rub against the held C, and to the release when C comes back.', 'Play it in C, then a fifth higher, in G.'],
          { way: 'block' }),
        prelude('baroque2', 'hands3', 'hands', 'prelude;move=fifthUp;keys=4',
          ['Play the opener in block chords in C, G, D and A, a fifth higher each time.', 'In each key, find the first chord with its 3rd on top; then the top voice goes a step up, stays, and comes back.', 'Read each new chord from its symbol rather than working it out from C.'],
          { way: 'block' }),
        prelude('baroque2', 'opener2', 'hands', 'prelude;key=9;mode=minor;texture=broken',
          ['Break the minor opener up and back. Low, middle, top, middle, in even eighth notes.', 'Read the first time through, then let your hands find the pattern on the new chords.'],
          { way: 'read', bpm: 70 }),
        bach('baroque2', 'bach1', 'Prelude in C minor, BWV 999 (bars 1–16)',
          ['Read the first 16 bars of Bach\'s Prelude in C minor, BWV 999, written for the lute.', 'It is in 3/4: count three beats in each bar.', 'In each bar, after the bass on beat 1, play the chord up and back in sixteenths, then repeat its lowest note twice.', 'Listen to the opener over a held C (C−, F−/C, G7/C, C−), then the march down to G minor.'],
          { bpm: 50 }),
        prelude('baroque2', 'improvise', 'improvise', 'prelude;section=pedal;key=9;mode=minor',
          ['Make up a figuration on the opener over a pedal in A minor: A−, Bø7/A, E7/A, A−, the bass on A all the way.', 'Keep one pattern for the four bars, then play them again with another.', 'Listen to the E7 rub against the held A.'],
          { way: 'free', title: 'Your own figuration over a pedal, in A minor', done: 'every chord complete in two patterns of your own, at 60 BPM',
            selfCheck: ['I kept one pattern for all four bars', 'I heard the E7 rub against the held A', 'I played a second pattern of my own'] }),
        ear('baroque2', 'progression', ['The cadences so far with the minor one, iv-V-i (D− E7 A− in A minor).', 'Listen for the minor chord at the start and the major V7 before the end.'], { level: '5' }),
      ] },
      { week: 'baroque3', steps: [
        prelude('baroque3', 'hands1', 'hands', 'prelude;section=march',
          ['Play the march in block chords: Cmaj7 Fmaj7 Bø7 E−7 A−7 D−7 G7 C.', 'Left hand. The roots, down a fifth and up a fourth in turn, so that it stays in one place on the keyboard.', 'Right hand. Three notes moving only by steps; the 7th of each chord falls a step to the 3rd of the next.', 'Play it slowly until your hand finds each chord without looking.'],
          { way: 'block' }),
        prelude('baroque3', 'hands2', 'hands', 'prelude;section=march;key=9;mode=minor',
          ['Play the same march in A minor: A−7 D−7 G7 Cmaj7 Fmaj7 Bø7 E7 A−.', 'Move the voices as in C major. Each 7th falls to the next 3rd.', 'Listen for the G♯, which only comes with the E7.'],
          { way: 'block' }),
        prelude('baroque3', 'hear', 'listen', 'prelude;section=march;texture=bach',
          ['Listen to the march in Bach\'s figure.', 'Follow the bass as it falls a fifth and climbs a fourth.', 'Hear each new chord come as the bass moves.'],
          { way: 'hear', title: 'Hear the march in Bach\'s figure', done: 'you can hear each new chord come as the bass moves' }),
        prelude('baroque3', 'march1', 'hands', 'prelude;section=march;texture=bach',
          ['In each half bar, strike the bass on the beat (beats 1 and 3) with your left hand.', 'With your right hand, wait an eighth note, then play the three notes up twice in sixteenths.', 'Read the first bar, then follow the chord symbols.', 'Start slowly. At 50 BPM the sixteenths are about three notes a second.'],
          { way: 'read', bpm: 50 }),
        bach('baroque3', 'bach1', 'Prelude in C major, BWV 846 (bars 5–19)',
          ['Read bars 5 to 19 of the Prelude in C major.', 'Look ahead at each new chord symbol: A−/C, D7/C, G/B goes to the key of G, then the bass walks down to the ii-V-I of C (bars 17 to 19).', 'Keep the figure and the sixteenths even. The right hand waits an eighth, then plays its three notes up twice.'],
          { bpm: 50 }),
        prelude('baroque3', 'improvise', 'improvise', 'prelude;section=march;key=9;mode=minor',
          ['Make up a figuration on the march in A minor, and keep it for all eight bars.', 'Let your hand keep its shape from one chord to the next.', 'When a chord feels far, go back to block chords for a moment, then break them again.'],
          { way: 'free', title: 'Your own figuration on the march, in A minor', done: 'every chord complete for the eight bars, at 60 BPM',
            selfCheck: ['I kept one pattern for the eight bars', 'My right hand moved by steps from chord to chord', 'I heard the minor ii-V-i at the end'] }),
        ear('baroque3', 'progression', ['vi-ii-V-I, the end of the march (A−7 D−7 G7 C in C), among other progressions.', 'Listen for the bass falling in fifths, or climbing in fourths, towards the tonic.'], { level: '3' }),
      ] },
      { week: 'baroque4', steps: [
        prelude('baroque4', 'hands1', 'hands', 'prelude;section=cadence',
          ['Play the stretched cadence in block chords: D−7, C/G, G7sus, G7, C.', 'Left hand: D, then G for three bars, then C.', 'Hold the C of C/G into G7sus, then let it fall to B in G7: listen to the rub and its release.'],
          { way: 'block' }),
        prelude('baroque4', 'hands2', 'hands', 'prelude;section=ending',
          ['Play the ending over a pedal: C, C7, F/C, G7/C, C, the bass on C all the way.', 'Listen inside the chords for B♭, A, B, C: a line that leans down, then climbs back to the tonic.', 'Hold the last chord and let it ring.'],
          { way: 'block' }),
        prelude('baroque4', 'close1', 'hands', 'prelude;section=close;texture=neighbour',
          ['Play the cadence and the ending with a neighbour note. Low, middle, top, the note above the top, then top, middle, low, middle.', 'Let the neighbour note be lighter than the chord notes around it.'],
          { way: 'read', bpm: 60 }),
        bach('baroque4', 'bach1', 'Prelude in C major, BWV 846 (bars 20–35)',
          ['Read bars 20 to 35 of the Prelude in C major. The cadence and the ending.', 'From bar 24, hear the bass stay on G for eight bars, then move to C for the ending.', 'Play the final run slowly. It is written out note by note.'],
          { bpm: 50 }),
        prelude('baroque4', 'improvise', 'improvise', 'prelude;section=close;key=9;mode=minor',
          ['Make up a figuration on the cadence and the ending in A minor: Bø7, A−/E, E7sus, E7, A−, then over a held A: A−, A7, D−/A, E7/A, and A major.', 'You may use a neighbour note, but keep the chord notes on the beats.', 'End on A major, the Picardy third, and let it ring.'],
          { way: 'free', title: 'Your own figuration on the cadence and the ending, in A minor', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I heard the suspension fall a step', 'I kept one pattern to the end', 'I let the last chord, A major, ring'] }),
        ear('baroque4', 'progression', ['The four cadences of the course\'s first weeks, ii-V-I, II-V-I, IV-V-I and I-IV-V.', 'Listen to how each one ends. That tells you where you are in a piece.'], { level: '2' }),
      ] },
      { week: 'baroque5', steps: [
        prelude('baroque5', 'hands1', 'hands', 'prelude;section=prelude',
          ['Play the whole short prelude in block chords. The opener (4 bars), four links of the march (Fmaj7 Bø7 E−7 A−7), the stretched cadence and the ending, 17 bars.', 'Go from one part to the next without stopping. The joins are where your hand has to think.'],
          { way: 'block' }),
        prelude('baroque5', 'prelude1', 'hands', 'prelude;section=prelude;texture=bach',
          ['Play the whole prelude in Bach\'s figure. The bass on beats 1 and 3, the right hand up twice in each half bar.', 'In the last bar, roll the chord and hold it.'],
          { way: 'read', bpm: 60 }),
        bach('baroque5', 'bach1', 'Prelude in C major, BWV 846',
          ['Play the whole Prelude in C major, the 35 bars you have learnt in three parts, without stopping.', 'If a bar is hard, loop it (Practice > Loop), then play the whole piece again.'],
          { bpm: 60 }),
        prelude('baroque5', 'improvise', 'improvise', 'prelude;section=prelude;key=9;mode=minor',
          ['Improvise the whole prelude in A minor in figurations of your own.', 'Choose one pattern for each part, and change it only where a part begins. At the march, the cadence and the ending.', 'Plan your patterns before you start, then play the 17 bars without stopping.'],
          { way: 'free', title: 'Your own prelude in A minor', done: 'every chord complete for the 17 bars, at 60 BPM',
            selfCheck: ['I changed pattern only where a part began', 'I played the 17 bars without stopping', 'I ended on A major, the Picardy third'] }),
        prelude('baroque5', 'check', 'check', 'prelude;section=prelude;key=7',
          ['Record yourself playing the prelude in G major, in a figuration of your own.', 'Listen back as a listener would. Does the pattern stay steady, does each part arrive somewhere, does the end sound like an end?'],
          { way: 'free', record: true, title: 'Record your prelude in G major', done: 'every box ticked',
            selfCheck: ['I recorded the 17 bars without stopping', 'Each part kept one pattern', 'The bass was always my lowest note', 'I listened back and noted one thing to work on'] }),
        ear('baroque5', 'dictation', ['Write 6 notes.', 'Listen for the steps and the leaps, as the voices of the prelude move by step.'], { guesses: 6 }),
      ] },
      { week: 'baroque6', steps: [
        prelude('baroque6', 'hands1', 'hands', 'prelude;section=toKey',
          ['Play the opener in C, then A−7 D7 G, the ii-V-I of G, then the opener in G: G, A−7/G, D7/F♯, G.', 'Listen to the F♯ the D7 brings. The note of G major that C major does not have.', 'Say the name of the new key aloud when you reach it.'],
          { way: 'block' }),
        prelude('baroque6', 'hands2', 'hands', 'prelude;section=toKey;key=9;mode=minor;target=relative',
          ['Play the opener in A minor, then D−7 G7 C, the ii-V-I of C, then the opener in C.', 'Listen to the G♯ of A minor become G again in the G7, and the music turn major.'],
          { way: 'block' }),
        prelude('baroque6', 'toKey1', 'hands', 'prelude;section=toKey;target=subdominant;texture=broken',
          ['Play the journey from C to F in broken chords up and back. The opener in C, G−7 C7 F (the ii-V-I of F, whose C7 brings the B♭), then the opener in F.', 'Keep the same figuration all the way. Only the chords move.', 'Read it, then try it without looking, following the chord symbols.'],
          { way: 'read', bpm: 70 }),
        bach('baroque6', 'bach1', 'Little Prelude in C major, BWV 939',
          ['Read the Little Prelude in C major, BWV 939: 16 bars that make this week\'s journey.', 'Say the key aloud when the D7/F♯ comes (bar 5): it takes the music to G.', 'Watch for the run of sixteenths in bar 14.'],
          { bpm: 60 }),
        prelude('baroque6', 'improvise', 'improvise', 'prelude;section=toKey;key=9;mode=minor;target=dominant',
          ['Make up a figuration on the journey from A minor to E minor. The opener in A minor, F♯ø7 B7 E− (the minor ii-V-i of E minor), then the opener in E minor.', 'Keep one pattern from the first bar to the last, so that only the harmony travels.'],
          { way: 'free', title: 'Your own figuration from A minor to E minor', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I kept one pattern for the whole journey', 'I could name the new key when it came', 'I heard the D♯ of B7, the leading note of E minor'] }),
        ear('baroque6', 'progression', ['ii-V-I and II-V-I: is the chord before the V minor (D−7 in C), or a dominant (D7)?', 'D7 is the V7 of G: the chord that takes C major to its dominant key, as in this week\'s first step.'], { level: '1.1' }),
      ] },
      { week: 'baroque7', steps: [
        prelude('baroque7', 'hands1', 'hands', 'prelude;section=toKey;key=9;mode=minor;target=dominant;path=march',
          ['Play the journey from A minor to E minor by the march. The opener, D7 Gmaj7 Cmaj7 F♯ø7 B7, then E− with its opener.', 'Listen for the F♯ of E minor, which comes at once in the D7.', 'Move the voices by step, as in the march.'],
          { way: 'block' }),
        prelude('baroque7', 'hands2', 'hands', 'prelude;section=toKey;key=9;mode=minor;target=relativeSubdominant;path=march',
          ['Play the journey from A minor to F major by the march. The opener, D−7 G−7 C7, and F.', 'Listen for the B♭ of F major, which comes as early as it can, in G−7.'],
          { way: 'block' }),
        prelude('baroque7', 'hear', 'listen', 'prelude;section=toKey;key=9;mode=minor;target=subdominant;path=march;texture=bach',
          ['Listen to the longest journey, from A minor to D minor. The march goes once round the circle, D−7 G−7 C7 Fmaj7 B♭maj7 Eø7 A7, before it lands on D−.', 'Follow the bass falling in fifths.'],
          { way: 'hear', title: 'Hear the long way from A minor to D minor', done: 'you can tell when the march reaches A7, the V7 of D minor' }),
        prelude('baroque7', 'toKey1', 'hands', 'prelude;section=toKey;target=relative;path=march;texture=bach',
          ['Play the journey from C major to A minor by the march, in Bach\'s figure. The opener in C, Fmaj7 Bø7 E7, then A− with its opener.', 'Strike the bass on beats 1 and 3; the right hand goes up twice in each half bar.', 'Listen for the G♯ arriving with the E7.'],
          { way: 'read', bpm: 50 }),
        bach('baroque7', 'bach1', 'Prelude in C minor, BWV 999',
          ['Play the whole Prelude in C minor, BWV 999.', 'Hear it march to G minor (bar 13), hold D in the bass for 16 bars, and end on G major.', 'Keep the figure steady while the chords change over the held D.'],
          { bpm: 55 }),
        prelude('baroque7', 'improvise', 'improvise', 'prelude;section=toKey;path=march',
          ['Make up a figuration on the journey from C to G by the march: F♯ø7 B−7 E−7 A−7 D7, then G and its opener.', 'Choose a simple pattern and do not change it: on a long path, a steady pattern holds it together.'],
          { way: 'free', title: 'Your own figuration from C to G by the march', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I kept one pattern on the long march', 'I heard the F♯ come in the first chord of the march', 'I knew where I was when the D7 came'] }),
        ear('baroque7', 'progression', ['vi-ii-V-I, the end of every march.', 'Listen for the bass falling in fifths, or climbing in fourths, and count the steps to the tonic.'], { level: '3' }),
      ] },
      { week: 'baroque8', steps: [
        prelude('baroque8', 'hands1', 'hands', 'prelude;section=falling',
          ['Play the falling bass in block chords: C, G/B, A−, E−/G, F, C/E, then D−7 G7 C.', 'Listen to the bass walking down the scale: C B A G F E D.'],
          { way: 'block' }),
        prelude('baroque8', 'hands2', 'hands', 'prelude;section=rising',
          ['Play the rising sequence in block chords: C, C7/E, F, D7/F♯, G, G7, C.', 'Listen to the bass climbing C, E, F, F♯, G, by half steps where it can.'],
          { way: 'block' }),
        prelude('baroque8', 'falling1', 'hands', 'prelude;section=falling;key=9;mode=minor;texture=neighbour',
          ['Play the falling bass in A minor with the neighbour-note figuration: A−, E/G♯, F, C/E, D−, A−/C, Bø7, E7, A−.', 'Keep the neighbour note light.'],
          { way: 'read', bpm: 60 }),
        bach('baroque8', 'bach1', 'Little Prelude in C major, BWV 939',
          ['Play the Little Prelude again at 72 BPM, as a piece for an audience.', 'Before you play, find the three places where it moves to a new key: D7/F♯ in bar 5, the G passage from bar 9, C again in bar 13.'],
          { bpm: 72, title: 'Little Prelude in C major, BWV 939, at tempo' }),
        prelude('baroque8', 'improvise', 'improvise', 'prelude;section=rising',
          ['Make up a figuration on the rising sequence.', 'Keep the same shape, a step higher each time, and let the tension grow as the bass climbs.'],
          { way: 'free', title: 'Your own figuration on the rising sequence', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I kept one pattern for the whole sequence', 'I heard each dominant 7th lead to the next chord', 'My left hand climbed by half steps'] }),
        ear('baroque8', 'progression', ['I-V-vi-IV and its family. The first chords of the falling bass, as pop songs use them.', 'Listen for the bass going down by step from the tonic.'], { level: '6.3' }),
      ] },
      { week: 'baroque9', steps: [
        prelude('baroque9', 'hands1', 'hands', 'prelude;section=route',
          ['Play the journey round the neighbouring keys of C in block chords: G, A minor, F and D minor, each reached by its ii-V-I, and home: 37 bars.', 'Play it slowly, saying the name of each key as you reach it.'],
          { way: 'block' }),
        prelude('baroque9', 'route1', 'hands', 'prelude;section=route;key=9;mode=minor;texture=broken',
          ['Play Camus\'s journey from A minor, to C major, E minor, D minor, F major and home, in broken chords up and back.', 'Read it, then play it again looking at the chord symbols only.'],
          { way: 'read', bpm: 60 }),
        bach('baroque9', 'bach1', 'Prelude in C major, BWV 846',
          ['Play the Prelude in C major at a performing tempo, without stopping.', 'Listen to it as a route round the keys: C, a visit to G, a falling bass, the long wait on G, home to C.'],
          { bpm: 72, title: 'Prelude in C major, BWV 846, at tempo' }),
        prelude('baroque9', 'improvise', 'improvise', 'prelude;section=route;path=march',
          ['Improvise the journey round the keys of C by the march, in figurations of your own.', 'Change your pattern each time a new key arrives with its opener, and keep it until the next one.'],
          { way: 'free', title: 'Your own journey round the neighbouring keys of C', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I changed pattern at each new key and kept it until the next', 'I could name each key as it came', 'I played to the end without stopping'] }),
        prelude('baroque9', 'check', 'check', 'prelude;section=route;key=2;mode=minor',
          ['Record your own journey round the neighbouring keys of D minor: F major, A minor, G minor, B♭ major, and home.', 'Listen back. Does each new key arrive clearly with its opener? Does the end sound like coming home?'],
          { way: 'free', record: true, compare: ['baroque5-check'], title: 'Record a journey from D minor', done: 'every box ticked',
            selfCheck: ['I recorded the whole journey without stopping', 'Each key arrived clearly with its opener', 'The ending sounded like coming home', 'I listened back and noted one thing to work on'] }),
        ear('baroque9', 'progression', ['A review of the progressions so far. The cadences, the turnarounds and the pop progressions.', 'Answer quickly, then check.'], { level: '7' }),
      ] },
      { week: 'baroque10', steps: [
        prelude('baroque10', 'hands1', 'hands', 'prelude;section=iiVI;key=2;mode=minor;texture=swap',
          ['Over D−, Eø7, A7, D−, take two notes of each chord a 3rd apart and play them together on beat 1.', 'On beat 3, play the same two notes as a 6th: the upper one moved below the lower one.', 'The app judges the upper voice (the staff); other notes are welcome if they belong to the chord.'],
          { way: 'read', title: 'Two voices in D minor. A 3rd, then a 6th', times: 4, done: '90% of the upper voice right, 4 times through, at 60 BPM' }),
        prelude('baroque10', 'hands2', 'hands', 'prelude;section=iiVI;texture=swap',
          ['Do the same in C major, over C, D−7, G7, C: a 3rd on beat 1, the same notes as a 6th on beat 3.', 'Listen to the upper voice. It already moves like a melody.'],
          { way: 'read', title: 'Two voices in C major. A 3rd, then a 6th', times: 4, done: '90% of the upper voice right, 4 times through, at 60 BPM' }),
        prelude('baroque10', 'passing1', 'hands', 'prelude;section=iiVI;key=2;mode=minor;texture=passing',
          ['Between the two notes of the upper voice, a 3rd apart, play the note of the scale in between. A passing note.', 'The upper voice goes down the scale (on D−: F, E, D) while the lower voice holds.'],
          { way: 'read', title: 'Two voices in D minor with passing notes', times: 4, done: '90% of the upper voice right, 4 times through, at 60 BPM' }),
        prelude('baroque10', 'four1', 'hands', 'prelude;section=march;key=2;mode=minor;texture=four',
          ['On the march in D minor, play four notes to each chord. The 3rd\'s upper note, the passing note, the lower note, and a note a step from the next chord\'s first note.', 'Think "which note do I go to next?": the fourth note always leads somewhere.'],
          { way: 'read', title: 'Two voices on the march, four notes to each chord', done: '90% of the upper voice right at 60 BPM' }),
        bach('baroque10', 'bach1', 'Minuet in G, BWV Anh. 114 (bars 1–16)',
          ['Read the first 16 bars of the Minuet in G from Anna Magdalena Bach\'s notebook.', 'It is a dance in 3/4: feel one strong beat in each bar.', 'Listen to the tune against the bass line of the score. Mostly contrary motion, in 3rds, 6ths and 10ths.'],
          { bpm: 90 }),
        prelude('baroque10', 'improvise', 'improvise', 'prelude;section=iiVI;key=2;mode=minor',
          ['Improvise two voices over D−, Eø7, A7, D− while your left hand plays the bass.', 'Start with a 3rd on each chord, turn it into a 6th, add passing notes between, and aim at the next chord\'s note.', 'Look at the colours. The chord\'s notes on the beats, passing notes between them.'],
          { way: 'voices', title: 'Your own two voices in D minor', times: 4, done: 'four times through without stopping',
            selfCheck: ['My two voices played 3rds and 6ths on the beats', 'I put passing notes between the chord notes', 'Each phrase aimed at the next chord'] }),
        ear('baroque10', 'dictation', ['Write 6 notes.', 'Listen for the steps and the 3rds. A melody of two voices is made of them.'], { guesses: 6 }),
      ] },
      { week: 'baroque11', steps: [
        prelude('baroque11', 'hands1', 'hands', 'prelude;section=pivot;key=2;mode=minor;texture=swap',
          ['Play two voices on Camus\'s journey from D minor: D−, Eø7, A7, D−; then Bø7 E7 A− (A minor); then the march home, D−7 G−7 C7 Fmaj7 B♭maj7 Eø7 A7 D−.', 'Play a 3rd and a 6th on every chord, as last week.', 'Hear the D− become the iv of A minor. The pivot.'],
          { way: 'read', title: 'Two voices to A minor and back, a 3rd then a 6th', done: '90% of the upper voice right at 60 BPM' }),
        prelude('baroque11', 'pivot1', 'hands', 'prelude;section=pivot;key=2;mode=minor;texture=four',
          ['Play the same journey with four notes to each chord, the last aiming at the next chord.', 'Think of the 15 bars as one long melody, with its rise and fall.'],
          { way: 'read', title: 'Two voices to A minor and back, four notes to each chord', done: '90% of the upper voice right at 60 BPM' }),
        bach('baroque11', 'bach1', 'Minuet in G, BWV Anh. 114',
          ['Play the whole Minuet in G without stopping.', 'Hear its second part move to D major with the A7 (its C♯), then come back to G.', 'When it is easy, play the bass line of the score with your left hand instead of the single bass note.'],
          { bpm: 100 }),
        prelude('baroque11', 'improvise', 'improvise', 'prelude;section=pivot;key=2;mode=minor',
          ['Improvise two voices over the journey to A minor and back.', 'Start with a 3rd and a 6th on each chord; when that flows, add passing notes, then lines that aim at the next chord.'],
          { way: 'voices', title: 'Your own two voices to A minor and back', done: 'the journey twice without stopping',
            selfCheck: ['I heard the D− become the iv of A minor', 'My two voices kept to 3rds and 6ths on the beats', 'I aimed my lines at the next chord'] }),
        prelude('baroque11', 'improvise2', 'improvise', 'prelude;section=route',
          ['Improvise the journey round the neighbouring keys of C.', 'Play the openers as block chords or a figuration, and the paths between the keys in two voices.'],
          { way: 'voices', title: 'Your own prelude in two voices round the keys of C', done: 'the whole journey without stopping',
            selfCheck: ['I played the openers in chords and the paths in two voices', 'I knew which key I was in at every moment', 'I came home with the stretched cadence and the ending'] }),
        prelude('baroque11', 'check', 'check', 'prelude;section=pivot',
          ['Record a two-voice prelude of your own in C major. To G and back by the march.', 'Listen back. Does each voice sing? Do they move against each other rather than together?'],
          { way: 'voices', record: true, compare: ['baroque9-check'], title: 'Record a two-voice prelude in C', done: 'every box ticked',
            selfCheck: ['I recorded it without stopping', 'My voices moved by steps and small leaps', 'The 3rds and 6ths sounded on the beats', 'I listened back and noted one thing to work on'] }),
        ear('baroque11', 'progression', ['A last review of every progression of the screen, major and minor.'], { level: '15' }),
      ] },
    ],
  },
]

/** The units numbered in order, with their weeks numbered from 1 and each unit's range of weeks ("Weeks 5 to 10"). */
function numberWeeks(units: WrittenUnit[]): LessonUnit[] {
  let next = 1
  let unitNumber = 0
  return units.map((unit) => {
    const weekList = unit.weekList.map((week) => ({ week: next++, steps: week.steps }))
    const first = weekList[0].week
    const last = weekList[weekList.length - 1].week
    return { ...unit, number: ++unitNumber, weeks: first === last ? `Week ${first}` : `Weeks ${first} to ${last}`, weekList }
  })
}

export const PROGRAM: LessonUnit[] = numberWeeks(UNITS)

/** Every step of the program, in order. */
export const ALL_STEPS: LessonStep[] = PROGRAM.flatMap((unit) => unit.weekList.flatMap((week) => week.steps))

/** A unit's name as shown: "Unit 4" by its id. */
export function unitName(id: string): string {
  const unit = PROGRAM.find((u) => u.id === id)
  return unit ? `Unit ${unit.number}` : id
}

/** The unit and week a step is in (none for a step not in the program). */
export function placeOf(step: LessonStep): { unit: LessonUnit; week: number } | null {
  for (const unit of PROGRAM) for (const week of unit.weekList) if (week.steps.includes(step)) return { unit, week: week.week }
  return null
}
