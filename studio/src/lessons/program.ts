// The Lessons tab's program: 57 weeks of 20 to 30 minutes a day for a pianist new to jazz, in ten
// units and a review (docs/LESSONS.md explains how it was built and where each idea comes from).
// Unit 10 steps out of jazz into Baroque improvisation: figuration preludes on the ii-V-I.
// Units 1 to 3 and 5 end with a substitution week: one chord substitution, practised in an
// exercise, then heard, played and improvised over in the unit's song, once the song is learnt.
// The minor ii-V-i, the altered dominants and the minor blues have units of their own; intros and
// endings come back on several songs, and each unit's improvising brings one tool to build a solo.
// Each week has the four parts of a session: hands together, the song, improvising and ear
// training. Every step says what to do, why, how long and when it is done, and opens the screen
// that practises it (lessonLink.ts). Nothing is locked.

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
  what: string // what to do
  why: string // what it trains
  minutes: [number, number]
  done: string // when it is done: a target, never "mastered"
  link?: LessonLink // the screen that practises it
  goal?: Goal // a target the screen can check: the step is ticked when it is reached
  selfCheck?: string[] // what to tick for what the app cannot score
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
type WeekId = number | `${'sub' | 'minor' | 'alt' | 'mblues' | 'baroque'}${number}`

export interface LessonUnit {
  id: string // stable (the screen remembers the open units by it)
  number: number // its place in the program, counted from 1 (0 for the review)
  title: string
  weeks: string // e.g. "Weeks 1 to 4"
  goal: string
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
  patternText: string // the pattern in words, a full sentence or two
  about?: string // the song and its form, told the first time the song comes in the program
  listen?: string // a classic recording to hear it in, told with `about`
}

const SONGS = {
  avalon: { title: 'Avalon', pattern: 'open_fifths',
    patternText: 'The left hand plays the root of each chord with the 5th above it (an "open 5th"), both notes together, on beats 1 and 3. It is the simplest jazz accompaniment, and Jeremy Siskind starts his students with it.',
    about: 'Avalon (Vincent Rose and Al Jolson, 1920) is a 32-bar song in F made of four phrases of 8 bars. The first two phrases wait on C7 for several bars and then land on F. The third phrase moves to D7 and then to G minor, and the last phrase comes home to F through C7. Count the phrases as you play: knowing where each one starts is how you keep your place in a song.', listen: 'the Benny Goodman Quartet (1937), with Teddy Wilson at the piano: hear how lightly the swing eighths are played.' },
  studyBlues: { title: 'Study Blues', pattern: 'charleston',
    patternText: 'The left hand plays the Charleston rhythm: the whole chord struck on beat 1 and held to the middle of beat 2, then struck again, short, on the "and" of beat 2, and nothing on beats 3 and 4. This long-short figure is one of the most common comping rhythms in jazz.',
    about: 'Study Blues is a 12-bar jazz blues in F written for this course. A blues has three lines of four bars. The oldest blues uses only three chords, the I7, the IV7 and the V7 (in F: F7, B♭7 and C7); the jazz blues keeps that plan and adds a ii-V and a turnaround. The first line stays on F7, with a B♭7 in bar 2. The second line goes to B♭7 for two bars and comes back to F7. The third line is a ii-V (G−7 C7) that leads back to F, followed by a short turnaround that takes you back to the top. One time through the 12 bars is called a chorus.', listen: 'Charlie Parker, Now\'s the Time (1945), a blues in F: count the 12 bars of each chorus while you listen.' },
  tinRoof: { title: 'Tin Roof Blues', pattern: 'walking_bass',
    patternText: 'The left hand plays a walking bass: one note on every beat, starting each bar on the root and walking up or down step by step, the last note of the bar a step or a half step from the next root, so that the line leads into the next chord.',
    about: 'Tin Roof Blues (the New Orleans Rhythm Kings, 1923) is a 12-bar blues in E♭. The lead sheet writes it out three times, so you read 36 bars, but every chorus follows the same plan as Study Blues: E♭ in the first line, A♭ at the start of the second line, and B♭7 leading back to E♭ in the third line.' },
  ladyBeGood: { title: 'Oh Lady Be Good', pattern: 'type_a_shells',
    patternText: 'The left hand plays Type A shell voicings: the root at the bottom with the 3rd and the 7th above it (the 3rd under the 7th), struck on beat 1 and held to the middle of beat 2, then struck again on beat 3. A shell keeps only the notes that say what the chord is (Siskind).',
    about: 'Oh, Lady Be Good! (George and Ira Gershwin, 1924) is a 32-bar song in G in AABA form: an 8-bar phrase (A), the same phrase again, a contrasting 8-bar phrase called the bridge (B), and the first phrase one last time. The A phrase stays close to G, with a C7 and a passing G♯°. The bridge starts on C and travels through E minor and A7 before D7 brings it back to G.', listen: 'Count Basie\'s small group with Lester Young (1936), and Ella Fitzgerald\'s scat version (1947).' },
  honeysuckle: { title: 'Honeysuckle Rose', pattern: 'ragtime_bass',
    patternText: 'The left hand plays a ragtime (stride) bass: a low bass note on beats 1 and 3 (the root, then the 5th) and the chord in the middle of the keyboard on beats 2 and 4, so the hand jumps back and forth (Winn).',
    about: 'Honeysuckle Rose (Fats Waller, 1929) is a 32-bar AABA song in F. Its A section is built almost entirely on the ii-V G−7 C7, repeated several times, before it finally lands on F. The bridge climbs through a chain of dominants: F7 to B♭, then G7 to C7, which leads back to the last A.', listen: 'Fats Waller\'s own recordings: his left hand is the stride bass you will learn here.' },
  justYou: { title: 'Just You, Just Me', pattern: 'type_a_charleston',
    patternText: 'The left hand plays Type A shells in the Charleston rhythm: the whole shell (root, 3rd and 7th) on beat 1, then only the 3rd and the 7th on the "and" of beat 2 (Siskind).',
    about: 'Just You, Just Me (Jesse Greer, 1929) is a 32-bar song in C in AABA form, written in cut time (two beats in a bar). Its A sections are full of turnarounds and secondary dominants: A7 leads to D minor, and D7 G7 lead back to C. The bridge passes through F and F minor before more dominants bring it home.', listen: 'Thelonious Monk\'s Evidence, a new melody he wrote over these chords: jazz musicians often do this.' },
  gotRhythm: { title: 'I Got Rhythm', pattern: 'walking_bass',
    patternText: 'The left hand plays a walking bass through Rhythm Changes. Start with roots and 5ths, one note per beat, and add passing notes when that is comfortable.',
    about: 'I Got Rhythm (George and Ira Gershwin, 1930) opens on this lead sheet with its verse, in G minor. Then comes the chorus in B♭, the part jazz musicians play: 32 bars in AABA form. Its chords are so common that they have their own name, Rhythm Changes. The A sections are quick turnarounds (I vi ii V) and the bridge is a chain of dominant chords that leads back to B♭.', listen: 'Sonny Rollins, Oleo (1954), and Charlie Parker, Anthropology: two tunes written over Rhythm Changes.' },
  thisThing: { title: 'What Is This Thing Called Love', pattern: 'rootless_charleston',
    patternText: 'The left hand plays rootless voicings in the Charleston rhythm: four notes without the root (the band\'s bass plays it), with the 3rd or the 7th at the bottom, whichever moves least from the chord before (Levine).',
    about: 'What Is This Thing Called Love? (Cole Porter, 1929) is a 32-bar AABA song. Each A section is made of two minor ii-V\'s: Gø7 C7♭9 going to F minor, then Dø7 G7 going to C major. The bridge is a major ii-V to B♭ (C−7 F7 B♭maj7), followed by A♭7 and Dø7 G7, which lead back to the last A.', listen: 'the Bill Evans Trio, Portrait in Jazz (1959): the sound of rootless voicings.' },
  embraceable: { title: 'Embraceable You', style: 'ballad', pattern: 'rootless_held',
    patternText: 'The left hand plays rootless voicings held for two beats each, while the band\'s bass plays the roots (Levine). In a ballad, let each voicing ring until the next one.',
    about: 'Embraceable You (George and Ira Gershwin, 1928) is a 32-bar ballad in G in ABAC form: four phrases of 8 bars, the third like the first. A ballad is slow, so every note is exposed: play evenly, and let the chords ring.', listen: 'Charlie Parker (1947), who plays the melody only in his first notes and then improvises a new one over the chords.' },
  wonderful: { title: "'S Wonderful", style: 'bossa-nova', pattern: 'bossa_bass',
    patternText: 'The left hand plays bass and chords in turn, five strikes a bar: the root on beat 1, the chord on the "and" of 2, the 5th on beat 3, the root on beat 4, the chord on the "and" of 4, with straight eighth notes.',
    about: "'S Wonderful (George and Ira Gershwin, 1927) is a 32-bar AABA song in E♭, played here as a bossa nova, the Brazilian style of the late 1950s. The A sections sit on E♭ with a passing E°; the bridge moves to G and comes back through F9 and B♭13.", listen: 'João Gilberto, Amoroso (1977): the same Gershwin song as a bossa nova, sung softly over the guitar.' },
  teaForTwo: { title: 'Tea for two', style: 'bossa-nova', pattern: 'bossa_bass',
    patternText: 'The left hand plays the bossa pattern you learnt with \'S Wonderful: the root on 1, the chord on the "and" of 2, the 5th on 3, the root on 4, the chord on the "and" of 4.',
    about: 'Tea for Two (Vincent Youmans, 1925) is a 32-bar song in F in ABAC form. Its first phrase is a ii-V (G−7 C7) going to F; the second phrase takes the same idea up to the key of A.', listen: 'Art Tatum\'s solo piano recordings, for what a pianist alone can do with a song.' },
  modalStudy: { title: 'Modal Study', pattern: 'fourths_from_ninth',
    patternText: 'The left hand plays fourth chords: three notes stacked in 4ths, starting on the 9th of the chord, held for the whole bar (Levine). Over D−7 these are E, A and D.',
    about: 'Modal Study, written for this course, is a 32-bar AABA tune built like Miles Davis\'s So What: 16 bars of D−7, 8 bars of E♭−7 for the bridge (a half step higher), then 8 more bars of D−7. With so few chords, the shape of the music is up to you.', listen: 'Miles Davis, So What, on Kind of Blue (1959), with Bill Evans playing fourth chords.' },
  loveMe: { title: 'Love Me Or Leave Me', pattern: 'type_a_shells',
    patternText: 'The left hand plays Type A shells: the root with the 3rd under the 7th, struck on beat 1 and again on beat 3. Over a half-diminished chord the shell is the same as over a minor 7th (over Dø7: D, F and C); its ♭5 (A♭) is the note to listen for in the melody and the band (Siskind).',
    about: 'Love Me or Leave Me (Walter Donaldson, 1928) is a 32-bar AABA song in A minor. Its A sections are minor ii-V-i\'s (Bø7 E7 A−7) that turn towards C major; the bridge goes from A7 to D minor, then from G7 to C.', listen: 'Nina Simone, Little Girl Blue (1958): she sings it and plays a piano solo in the style of Bach.' },
  loveMeAltered: { title: 'Love Me Or Leave Me', pattern: 'rootless_charleston',
    patternText: 'The left hand plays rootless voicings in the Charleston rhythm. Over the dominant chords, include the ♭9 and the ♭13 that the band plays (Levine).' },
  minorBlues: { title: 'Minor Study Blues', pattern: 'rootless_charleston',
    patternText: 'The left hand plays rootless voicings in the Charleston rhythm. Over G7♭9♭13, include its ♭9 (A♭) and its ♭13 (E♭), as the band does (Levine).',
    about: 'Minor Study Blues, written for this course, is a 12-bar minor blues in C minor. The first line stays on C−7 (with F−7 in bar 2), the second line goes to F−7 for two bars and back to C−7, and the third line plays A♭7 and G7♭9♭13 before landing on C−7, with a minor ii-V (Dø7 G7) to turn around.', listen: 'John Coltrane, Mr. P.C., on Giant Steps (1960), a minor blues in C minor like this one.' },
  blackTan: { title: 'Black And Tan Fantasy', pattern: 'walking_bass',
    patternText: 'The left hand plays a walking bass: one note per beat, starting each bar on the root, reaching the next root by a step or a half step.',
    about: 'Black and Tan Fantasy (Duke Ellington and Bubber Miley, 1927) begins with a 12-bar minor blues in B♭ minor. A second strain follows in B♭ major, with faster-moving chords. It is one of the first famous jazz pieces in a minor key.', listen: 'Duke Ellington\'s own recording (1927), with Bubber Miley\'s growling trumpet.' },
} satisfies Record<string, CourseSong>
type SongId = keyof typeof SONGS

// What each stage of the song routine asks of the left hand
const STAGES = {
  1: { name: 'stage 1, bass', leftHand: 'bass',
    why: 'The bass notes are the floor of the harmony. Playing them under the melody teaches your left hand where every chord changes, without looking, while your eyes stay on the lead sheet: it is the simplest way to play a song with both hands from the first day.',
    what: 'Play the melody with your right hand, reading it from the lead sheet. With your left hand, play only the bass note of each chord: its root, the note the chord is named after (F for F7, G for G−7), or the note after the slash in a chord such as C7/E. Strike it on the beat where the chord starts and hold it until the chord changes, as the picture below shows; once that is easy, strike it again on beat 3 of a chord that lasts a whole bar. The band plays along with its piano muted, so the harmony you hear comes from your left hand.' },
  2: { name: 'stage 2, chords', leftHand: 'beats',
    why: 'With the whole chord under your hand you learn what each chord is made of and how it leads to the next, and striking it on every beat keeps you in time with the band. These are the chords that the song\'s pattern will play in its own rhythm at stage 3.',
    what: 'Play the melody with your right hand. With your left hand, play the chord itself on every beat: four chords in a bar of 4/4 (three in 3/4), counted 1 2 3 4, all equally loud, like a guitarist strumming. For a 7th chord three notes are enough, the root, the 3rd and the 7th: the 5th adds little to the sound, and the app does not ask for it. From one chord to the next, keep the notes the two chords share and move the others to the nearest key, so that your hand hardly moves; the picture below shows the first bars played that way.' },
  3: { name: 'stage 3, pattern', leftHand: 'pattern',
    why: 'The pattern is how a pianist really accompanies the song: the same chords, in a rhythm that swings and leaves room for the melody. Keeping it steady while the right hand reads is the independence of the hands that every later song builds on.',
    what: "Play the melody with your right hand and the song's own accompaniment pattern with your left hand, in the rhythm of the band's piano (which is muted, so that you hear yourself). The picture below shows the first bars, with the count under each strike of the left hand." },
} as const

// The feel of a song the lessons play in a style of its own, recalled on each of its steps
const STYLE_WORDS: Record<string, string> = {
  'bossa-nova': 'The band plays a bossa nova: the eighth notes are straight, two even halves of the beat instead of the long-short of swing, the drums play a soft rim click, and the bass rocks between the root and the 5th. Keep everything light and even; the theory below shows the bossa rhythm on a staff.',
  ballad: 'The band plays a ballad: slowly, with brushes on the drums. At this tempo every note is heard, so play evenly, let each chord ring until the next one, and do not rush the long notes.',
}

/** The words recalling a style's feel, as a sentence to add to a step ('' for the usual swing). */
const styleWords = (style: string | undefined): string => (style && STYLE_WORDS[style] ? ` ${STYLE_WORDS[style]}` : '')

const WHY = {
  hands: 'Playing the same material with both hands at once builds the coordination that the songs need, and reading it from the staff trains your eyes at the same time. Short drills repeated every day make chords and scales automatic, which frees your attention for the music itself.',
  rhythm: 'In jazz the rhythm comes before the notes: a simple note in good time sounds better than a clever one out of time. Playing one figure against the band, again and again, trains the inner pulse and the swing feel that every later step leans on.',
  guide: 'A chord in one hand and its moving guide tones in the other is jazz piano in miniature: an accompaniment and a line at once. Played slowly through a progression, it teaches your ear how the harmony moves, and your hands to follow it without thinking.',
  voicing: 'A voicing is how the notes of a chord are laid out under your hand. Practising one kind over an endless line of chords, read as they come, builds the reflex every song needs: seeing a chord symbol and finding its voicing at once.',
  listen: 'Hearing a pattern before you play it makes its rhythm much easier to copy. Jazz is learnt by ear first: the band plays the pattern you are about to learn, so that you absorb its feel before you think about the notes.',
  song: 'Each song is learnt with both hands, the left hand growing one stage at a time: first the roots, then the full chords, then the song\'s own pattern. A real tune is where everything else comes together, and every song you learn becomes material for improvising.',
  improvise: 'Improvising a little every day, with one new tool at a time, is how you learn to make up music rather than only read it. The aim is not to play many notes but to choose them: each tool gives you a reason to play one note rather than another.',
  ear: 'Hearing progressions and melodies is what lets you play what you hear, follow other musicians and learn tunes from recordings. A few minutes every day add up quickly.',
  check: 'Some things cannot be scored by the app. You check them by listening to yourself honestly, which is a skill in itself.',
}

/** Options of a step: its key (pitch class), tempo, target (with a timing in ms), substitutions, and more of its link. */
interface StepOptions { key?: number; bpm?: number; done?: string; timing?: number; link?: Partial<LessonLink>; title?: string; what?: string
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
function step(week: WeekId, name: string, kind: StepKind, title: string, what: string, done: string,
  link?: LessonLink, extra: { selfCheck?: string[]; goal?: Goal; why?: string } = {}): LessonStep {
  const id = `${typeof week === 'number' ? `w${week}` : week}-${name}`
  const { goal, selfCheck } = extra
  return {
    id, kind, title: prettyChordText(title), what: prettyChordText(what), why: extra.why ?? WHY[kind], minutes: MINUTES[kind], done: prettyChordText(done),
    ...(link ? { link: goal ? goalLink(link, id, goal) : { ...link, step: id } } : {}),
    ...(goal ? { goal } : {}), ...(selfCheck ? { selfCheck } : {}),
  }
}

/** How a short exercise is repeated: this many times through, the key moving by `keyStep` semitones each time. */
interface Repeat { times?: number; keyStep?: number }

/** The words saying how an exercise is repeated ("Play it 4 times, a fourth higher each time: C, F, B♭ and E♭."). */
function repeatText({ times = 1, keyStep = 0 }: Repeat): string {
  if (times <= 1) return ''
  if (!keyStep) return ` The band plays it ${times} times in a row: keep going without stopping, and make each time a little better than the last.`
  const names = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
  const keys = Array.from({ length: times }, (_, i) => names[(i * keyStep) % 12])
  const step = keyStep === 5 ? 'a fourth higher' : keyStep === 7 ? 'a fifth higher' : keyStep === 1 ? 'a half step higher' : `${keyStep} half steps higher`
  return ` The band plays it ${times} times in a row, ${step} each time: ${keys.slice(0, -1).join(', ')} and ${keys.at(-1)}. Read the new key from the staff each time rather than working it out in your head.`
}

/** Hands together on an exercise built from its settings (exerciseBuilder.ts spec text, locked on the step), both hands judged, repeated as asked. */
function hands(week: WeekId, n: number, spec: string, what: string,
  options: StepOptions & Repeat & { check?: LessonLink['check'] } = {}): LessonStep {
  const { bpm = 70, times = 1, keyStep, check = 'together' } = options
  const settings = readSpec(spec)
  if (!settings) throw new Error(`Lesson ${week} hands${n}: the exercise "${spec}" cannot be read`)
  const exercise = exerciseTitle(settings)
  const done = options.done ?? (times > 1 ? `90% of the notes right over the ${times} times through, at ${bpm} BPM` : `90% of the notes right at ${bpm} BPM`)
  // The left hand of a guide-tone line, as the app checks it: with the right hand, the whole chord
  const leftHand = check !== 'both' ? '' : spec.includes('line=guide2')
    ? ' With your left hand, play the root of each chord when it starts (a shell, root, 3rd and 7th, is fine too): with your right hand\'s 3rd and 7th, the chord is complete.'
    : ' With your left hand, play the root and the guide tone your right hand is not playing: the 7th when the right hand has the 3rd, the 3rd when it has the 7th. Between your two hands each chord is then complete, root, 3rd and 7th, and that is what the app checks.'
  const why = spec.startsWith('rhythm') ? WHY.rhythm : check === 'both' ? WHY.guide : WHY.hands
  return step(week, `hands${n}`, 'hands', exercise, what + leftHand + repeatText(options), done,
    { route: ROUTES.exerciseSightreading, exercise: specText(settings), song: exercise, bpm, check, ...(check === 'both' ? { leftHand: 'chord' as const } : {}),
      ...(times > 1 ? { choruses: times } : {}), ...(keyStep ? { keyStep } : {}), ...options.link },
    { goal: { percent: 90, bpm }, why })
}

/** A voicing drill of Chord Sightreading over an endless line of progressions (in a style other than swing if asked). */
function voicings(week: WeekId, n: number, voicing: NonNullable<LessonLink['voicing']>, title: string, what: string, bpm = 60, style?: string): LessonStep {
  return step(week, `hands${n}`, 'hands', title,
    `${what}${styleWords(style)} The screen writes an endless line of progressions; play each chord when the band reaches it, and it turns green when your voicing is right.`,
    `every chord green for one whole line at ${bpm} BPM`,
    { route: ROUTES.chordSightreading, voicing, bpm, infinite: true, ...(style ? { style } : {}) }, { goal: { percent: 100, bpm }, why: WHY.voicing })
}

/**
 * How a prelude step of Unit 10 is played: block chords (any voicing, the bass lowest), a written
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
  block: 'In Bach\'s time keyboard players learnt to improvise by playing a few progressions in block chords, in every key, until their hands knew them; the patterns came afterwards. Block chords let you hear each voice move and fix the shape of the hand that every figuration will break up.',
  read: 'Reading a figuration written out is how Bach\'s own pupils began: his son Wilhelm Friedemann learnt the preludes of his little keyboard book before he made up his own. Playing the model teaches your hands the pattern, so that they can keep it going while your mind follows the chords.',
  free: 'A figuration prelude is a chord progression broken in one constant pattern: once the chords are in your hands, the pattern is yours to choose. Making up your own and keeping it steady is improvising in the Baroque style, as Bach\'s pupils did at the keyboard.',
  voices: 'Two voices that move against each other are the beginning of counterpoint, the art of Bach\'s fugues and inventions. Thirds and sixths are the intervals that sound sweetest together; aiming each voice at the next chord\'s note turns broken chords into melody, the step Bach\'s pupils took after the figuration preludes.',
  hear: 'Hearing the music before you play it tells your hands where they are going. The ear learns the sound of the style, the pattern and the line on top, so that your own preludes can sound like it.',
}

// The left hand of every prelude step
const PRELUDE_BASS = 'Your left hand plays the bass: the root of each chord, or the note after the slash (B in G7/B), struck on beat 1 and held for the bar.'

/**
 * A step of Unit 10 on a Baroque prelude exercise (exerciseBuilder.ts, family prelude: a section,
 * its mode and texture, in one key or several), played as `way` says, by the Baroque band. A step
 * played the same several times in a row says so (`times`); a recording (`record`) has no target
 * for the screen, only its self-check.
 */
function prelude(week: WeekId, name: string, kind: StepKind, spec: string, what: string,
  options: { way: PreludeWay; bpm?: number; times?: number; done?: string; title?: string; selfCheck?: string[]; record?: boolean }): LessonStep {
  const { way, bpm = 60, times = 1 } = options
  const settings = readSpec(spec)
  if (!settings || settings.family !== 'prelude') throw new Error(`Lesson ${week} ${name}: the prelude "${spec}" cannot be read`)
  const title = options.title ?? exerciseTitle(settings)
  const { check, leftHand, mute } = PRELUDE_WAYS[way]
  // A recording, and two voices of your own, are ticked by their self-check, not by the screen
  const judged = way === 'hear' || way === 'voices' || options.record ? undefined : { percent: 90, bpm }
  const done = options.done ?? (way === 'hear' ? 'you have heard it twice through'
    : `90% of the ${way === 'read' ? 'notes' : 'chords'} right${times > 1 ? `, ${times} times through,` : ''} at ${bpm} BPM`)
  return step(week, name, kind, title, `${what}${way === 'hear' ? '' : `\n${PRELUDE_BASS}`}${repeatText({ times })}`, done,
    { route: PRELUDE_WAYS[way].route, exercise: specText(settings), song: exerciseTitle(settings), bpm, style: 'baroque', check, leftHand, mute,
      // In one key, the key it is in: the step's page draws its pictures there
      ...(settings.move === 'none' && settings.key ? { key: settings.key } : {}),
      ...(times > 1 ? { choruses: times } : {}) },
    { ...(judged ? { goal: judged } : {}), ...(options.selfCheck ? { selfCheck: options.selfCheck } : {}), why: PRELUDE_WHY[way] })
}

// Why Unit 10 plays Bach's own pieces
const BACH_WHY = 'Bach\'s pupils learnt his pieces before they made up their own, and every pattern of this unit comes from them: playing the real music puts the figurations, the cadences and the journeys between keys into your hands as Bach wrote them. Each piece is written as a lead sheet: the right hand on the staff, the harmony in chord symbols.'

// The left hand of a Bach piece's lead sheet
const BACH_BASS = 'Your left hand plays the bass: the root of each chord, or the note after the slash (B in G7/B), struck on beat 1 and held for the bar. The app checks the right hand\'s notes and the bass.'

/**
 * A step of Unit 10 on one of Bach's pieces (scripts/bach-pieces.mjs), read with the Baroque band:
 * a whole piece in Lead Sheet Sightreading (a song of the catalogue), the bars a step learns in
 * Exercises Sightreading (the parts are exercises only). The right hand reads the staff, the left
 * plays the bass; the band's piano, bass and melody are muted (you play them).
 */
function bach(week: WeekId, name: string, piece: string, what: string, options: { bpm: number; times?: number; title?: string }): LessonStep {
  const { bpm, times = 1 } = options
  return step(week, name, 'song', options.title ?? piece, `${what}\n${BACH_BASS}${repeatText({ times })}`,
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

/** The song's story and form, the first time it comes in the program (an empty text after that). */
function aboutOnce(id: SongId): string {
  const item: CourseSong = SONGS[id]
  if (introduced.has(item.title) || !item.about) return ''
  introduced.add(item.title)
  return `\nAbout the song: ${item.about}${item.listen ? `\nListen to: ${item.listen}` : ''}`
}

/** The song at one stage of the routine (stage 3 starts with hearing the pattern); `what` adds to its text. */
function song(week: WeekId, id: SongId, stage: 1 | 2 | 3, options: StepOptions = {}): LessonStep[] {
  const item: CourseSong = SONGS[id]
  const { key, bpm = 80, done = `90% of the notes right at ${bpm} BPM`, subs } = options
  const band = { key, style: item.style, pattern: stage === 3 ? item.pattern : undefined, subs }
  const listen = stage === 3 ? step(week, `${id}-listen`, 'listen', `Hear the pattern: ${item.title}`,
    `Play the song and listen carefully to the band's piano: it plays the pattern you will learn next. ${item.patternText}\n` +
    'Listen to a whole chorus first, without playing. Then join in softly with your left hand, copying the rhythm before you worry about the exact notes.' + styleWords(item.style) + aboutOnce(id),
    'you can tap or hum the rhythm of the pattern', { route: ROUTES.leadSheetSightreading, song: item.title, bpm, check: 'melody', ...band, pattern: item.pattern }) : null
  const words = stage === 3
    ? `${STAGES[3].what} ${item.patternText} Go slowly at first: a steady pattern at a slow tempo is worth more than a stumbling one at the target tempo.`
    : STAGES[stage].what
  const feel = styleWords(item.style)
  const play = step(week, `${id}${stage}`, 'song', options.title ?? `${item.title}, ${STAGES[stage].name}`,
    words + feel + (options.what ? `\n${options.what}` : '') + (listen ? '' : aboutOnce(id)), done,
    { route: ROUTES.leadSheetSightreading, song: item.title, bpm, check: 'both', leftHand: STAGES[stage].leftHand, mute: ['comp'], ...band },
    { goal: { percent: 90, bpm, ...(options.timing ? { timingMs: options.timing } : {}) }, why: STAGES[stage].why })
  if (stage === 3) patternLearnt.add(id)
  return listen ? [listen, play] : [play]
}

// The left hand while improvising: the song's pattern once it is learnt, the roots before
const IMPROVISE_WITH_PATTERN = 'Your left hand keeps the song\'s pattern while you improvise. If that is too much at first, go back to stage 1 (the roots) or stage 2 (the chords): today, the ideas of your right hand matter more than the left hand.'
const IMPROVISE_WITH_ROOTS = 'Your left hand plays the roots, as in stage 1 (the chords of stage 2 once they are easy): the song\'s own pattern comes later, and today the ideas of your right hand matter more than the left hand.'

/** Improvising over a song in Free Improvisation, the left hand keeping its pattern (or a simpler stage). */
function improvise(week: WeekId, id: SongId, what: string, options: StepOptions = {}): LessonStep {
  const item: CourseSong = SONGS[id]
  const { key, bpm = 80, done = 'one chorus without stopping' } = options
  return step(week, `improvise-${id}`, 'improvise', options.title ?? `Improvise over ${item.title}`,
    `${what}${styleWords(item.style)}\n${patternLearnt.has(id) ? IMPROVISE_WITH_PATTERN : IMPROVISE_WITH_ROOTS} Every note you play is written on the sheet and coloured, so you can see which notes belonged to the chord.`, done,
    { route: ROUTES.freeImprovisation, song: item.title, bpm, key, style: item.style, pattern: item.pattern, mute: ['comp'], subs: options.subs },
    { selfCheck: ['I kept my place in the form', 'I played some notes on purpose, not only scale runs', 'I came back to the melody at the end'] })
}

// How every lick step goes on, once the lick itself is described
const LICK_ROUTINE = 'Learn it the way jazz musicians learn a phrase from a record. First read it slowly and play it with the band, listening to how each note sounds against the chord. Then play it without looking at the staff. Finally, sing or hum it before you play it: a phrase you can sing is a phrase you can use in a solo.'

/**
 * A lick of Lick Sightreading (one chord), over an endless line: the screen opens on `lick` (the
 * start of a title in the lick playlist) and moves it to fit each new chord; the other licks of
 * the list are in its Licks menu for later.
 */
function licks(week: WeekId, playlist: string, lick: string, what: string, bpm = 80): LessonStep {
  return step(week, 'licks', 'improvise', `${playlist.replace(/^Licks: /, '')} licks: ${lick}`,
    `${what}\nThe screen writes this lick over an endless line of chords and moves it to fit each new chord, so you hear the same shape over many chords. ${LICK_ROUTINE}\n` +
    'When it is in your fingers, open the Licks menu: the other licks of the same list use the same idea. Choose one more you like and use both in the improvising step.',
    `90% of the notes right at ${bpm} BPM`,
    { route: ROUTES.lickSightreading, playlist, song: lick, bpm, infinite: true }, { goal: { percent: 90, bpm } })
}

/**
 * A lick over a whole progression (a ii-V-I from a standard), in Exercises Sightreading: played
 * `times` times through, a fourth higher each time.
 */
function phrase(week: WeekId, lick: string, what: string, options: { bpm?: number; times?: number } = {}): LessonStep {
  const { bpm = 80, times = 4 } = options
  return step(week, 'licks', 'improvise', `A lick from a standard: ${lick.replace(/^Standards: /, '')}`,
    `${what}\n${LICK_ROUTINE}${repeatText({ times, keyStep: FOURTH })}`,
    `90% of the notes right over the ${times} times through, at ${bpm} BPM`,
    { route: ROUTES.exerciseSightreading, song: lick, bpm, check: 'melody', choruses: times, keyStep: FOURTH }, { goal: { percent: 90, bpm } })
}

/** How a dictation step sets Melodic Dictation: the notes to write in each melody, and whether notes outside the key may come. */
interface Dictation { guesses: number; alterations?: 'none' | 'with' | 'any' }
/** Name the progression: the level its questions come from (exercises/nameProgression.ts LEVELS). */
interface Naming { level: string }

/** A few minutes of ear training, ticked at 80% right (a round of 10 questions, or 20 notes written). */
function ear(week: WeekId, kind: 'progression' | 'dictation', what: string, settings: Dictation | Naming = { guesses: 4 }): LessonStep {
  const goal = { goal: { percent: 80, bpm: 0 } }
  const dictation = 'guesses' in settings ? settings : { guesses: 4 }
  return kind === 'progression'
    ? step(week, 'ear', 'ear', 'Name the progression',
      `${what}\nThe screen plays a short chord progression and you choose its name among the answers. Questions come in rounds of 10: the counter at the top of the screen shows how many you have answered and how many were right. Listen to the bass first, and play each progression as many times as you need before you answer.`,
      '8 right answers in a round of 10 questions', { route: ROUTES.nameProgression, level: 'level' in settings ? settings.level : undefined }, goal)
    : step(week, 'ear', 'ear', 'Melodic dictation',
      `${what}\nThe screen plays a short melody from a song or a lick, with ${dictation.guesses} of its notes hidden; write them on the staff or play them on your keyboard. Sing the melody back before you answer, and find each note by its distance from the tonic of the key. The counter adds up the notes you have written.`,
      '80% of the notes right, over 20 notes or more',
      { route: ROUTES.melodicDictation, guesses: dictation.guesses, alterations: dictation.alterations ?? 'none' }, goal)
}

/** A step to tick by yourself (recording, playing for someone...). */
function selfCheck(week: WeekId, title: string, what: string, items: string[]): LessonStep {
  return step(week, 'check', 'check', title, what, 'every box ticked', undefined, { selfCheck: items })
}

/**
 * Intros and endings on a song (introEndings.ts): the sheet opens with bars added before and after
 * the head, their chords written and no melody, and the step says how to build the intro and the
 * ending in them. The band plays them with you (its piano muted, so your left hand is heard).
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
  practise: string // what the exercise plays, chord by chord
  song: SongId
  bpm: number
  hear: string // what to listen for
  play: string // what changes for the left hand
  improvise: string // what to try over the new chord
  ear: [kind: 'progression' | 'dictation', what: string, settings?: Dictation | Naming]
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
    hands(week, 1, plan.exercise, `This exercise practises the new chords on their own before you meet them in the song. ${plan.practise} Play the guide tones with your right hand, one note per chord, so that you hear how the new chord leads on to the next one.`,
      { check: 'both', bpm: Math.min(plan.bpm, 80) }),
    step(week, `${plan.song}-hear`, 'listen', `Hear the ${name}: ${item.title}`,
      `${plan.hear}\nThe new chords are written in blue on the sheet. Listen to two choruses without playing, and raise a hand (or say "now") each time the new chord comes.`,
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

const UNITS: WrittenUnit[] = [
  {
    id: 'u1', title: 'Time, chords and the first song',
    goal: 'Play a song with both hands in time and improvise a little over it, in F, then C.',
    source: 'Kelly and Rasmussen, A Guide to Exploring Jazz Improvisation, Book 1, Module 1',
    weekList: [
      { week: 1, steps: [
        hands(1, 1, 'scale;scale=Ionian (major)', 'Play the major scale up and down with both hands together, one octave apart. Use the usual fingering (in C: 1 2 3, thumb under, 1 2 3 4 5 in the right hand) and keep the two hands exactly together. The major scale is the starting point of all the scales in this course: the others are described by how they differ from it.', { times: 4, keyStep: FOURTH }),
        hands(1, 3, 'rhythm;figure=backbeat', 'Count "1 2 3 4" out loud and play a note on beats 2 and 4 only, letting 1 and 3 go by. In swing the weight of the bar falls on 2 and 4: the drummer closes the hi-hat there and listeners snap their fingers there, while marches and most classical music lean on 1 and 3. Listen for the band\'s hi-hat and land exactly with it. This is the first secret of swing: you will feel 2 and 4 under everything you play in this course.', { check: 'melody', times: 4 }),
        ...song(1, 'avalon', 1, { bpm: 70, done: 'the melody 90% right at 70 BPM, with the roots' }),
        improvise(1, 'avalon', 'Improvise using only three notes: the root, the 3rd and the 5th of the chord that is playing (C, E and G over C7; F, A and C over F). Play them in any order and any rhythm, while your left hand plays the roots. With so few notes you cannot play a wrong one, so listen to how each note sounds against the chord.', { bpm: 70 }),
        ear(1, 'progression', 'Two progressions today, both made of the chords I, IV and V in a different order: I-IV-V and IV-V-I. Follow the bass. Does it start on the tonic and climb away from it, ending on V (I-IV-V)? Or does it start on IV and come home to the tonic at the end (IV-V-I)? The ending is the clue: away from home, or at home.', { level: '1.2' }),
      ] },
      { week: 2, steps: [
        hands(2, 1, 'arpeggio;move=halfUp', 'Play each major triad as an arpeggio (root, 3rd, 5th and the octave), both hands together, then move up a half step to the next triad. A major triad is a major 3rd (four half steps) with a minor 3rd (three half steps) on top. Moving through all the keys makes every triad familiar, not only C, F and G.'),
        hands(2, 2, 'arpeggio;move=halfUp;chord=minor', 'Play the same exercise with minor triads. A minor triad turns the order around: a minor 3rd at the bottom and a major 3rd on top, so only the middle note changes. Listen to the darker sound that this one note makes.'),
        ...song(2, 'avalon', 2, { bpm: 80 }),
        improvise(2, 'avalon', 'Improvise again with the root, the 3rd and the 5th of each chord, but this time choose one rhythm two bars long and keep repeating it, changing only the notes. A repeated rhythm makes even simple notes sound like a melody, and the listener can follow it.'),
        ear(2, 'dictation', 'Write 4 notes. Today\'s melodies stay inside the key, with no sharps or flats added. Start with the first note: is it the tonic, the 3rd or the 5th of the key? Once you know it, the others are easier to find.', { guesses: 4 }),
      ] },
      { week: 3, steps: [
        hands(3, 1, 'scale;scale=Dorian', 'Play the Dorian scale up and down, both hands together. Dorian is a minor scale with a natural 6th: on C, it is C D E♭ F G A B♭. It is the scale jazz musicians use most over minor 7th chords, as you will see in the theory below.', { times: 4, keyStep: FOURTH }),
        hands(3, 2, 'arpeggio;chord=dom7;notes=1-3-5-7', 'Play each dominant 7th chord as an arpeggio (root, 3rd, 5th and 7th), both hands together, moving round the circle of fourths: C7, F7, B♭7 and so on. A dominant 7th chord is a major triad with a minor 7th added. Going up by fourths is the way chords most often move in jazz, so this order prepares you for real songs.'),
        ...song(3, 'avalon', 3, { bpm: 80, done: 'one chorus with the band without stopping' }),
        improvise(3, 'avalon', 'Play two bars of the melody, then improvise two bars of your own, and keep alternating all the way through the song. The melody keeps you in the right place, and your own bars can borrow its rhythm or its notes.'),
        ear(3, 'progression', 'The same two progressions, I-IV-V and IV-V-I, from other songs and in other keys. Before you answer, sing the tonic: then ask whether the last chord is on it (IV-V-I) or a 5th above it (I-IV-V).', { level: '1.2' }),
      ] },
      { week: 4, steps: [
        hands(1, 2, 'rhythm', 'Now play between the beats. Count "1 and 2 and 3 and 4 and" out loud, and play only on the "and"s, the off-beats, while you still feel 2 and 4 from week 1. Swing the eighths: the "and" comes a little late, the last third of the beat rather than its middle. Jazz lives on the off-beat: a note placed there calmly pushes the music forward, and your lines start to swing.', { check: 'melody', times: 4 }),
        hands(4, 2, 'rhythm;figure=groups3', 'Then play groups of three eighth notes followed by an eighth rest. Because each group lasts two beats, the groups start on a different part of the beat each time, and your phrases learn to begin anywhere, not only on beat 1. When this is easy, try groups of 4 and of 5 eighth notes.', { check: 'melody', times: 4 }),
        ...song(4, 'avalon', 2, { key: C, bpm: 90, done: 'in C at 90 BPM' }),
        ...song(4, 'avalon', 3, { key: C, bpm: 90, done: 'two keys (F and C) at 90 BPM' }),
        improvise(4, 'avalon', 'Improvise one chorus over the open 5ths and build it with space: play for two bars, then rest for two bars. Make each phrase answer the one before it, as in a conversation; musicians call this call and response.', { key: C, bpm: 90 }),
        introEnding(4, 'avalon', { key: C, bpm: 90 }),
        ear(4, 'dictation', 'Write 4 notes, then 6 when 4 feel easy (the menu of the screen changes it). Before you write anything, listen to the contour: does the melody go up, down, or turn around? Draw its shape in the air with your hand.', { guesses: 4 }),
      ] },
      { week: 'sub1', steps: substitutionWeek('sub1', {
        practise: 'It starts in F: a bar of Fmaj7, then a bar shared by G−7 and C7 (the ii and the V, two beats each), then two bars of Fmaj7. Then the same in C. Without the ii, that middle bar would be C7 alone.',
        sub: 'addII', exercise: 'line;progression=add ii;key=5;move=fifthUp;keys=2;line=guide3', song: 'avalon', bpm: 90,
        hear: 'Where C7 lasts four bars, the band now plays G−7 for the first two bars, then C7. G−7 is the ii chord of C7 (the minor chord built a 5th above C), and together they form a ii-V, the move you will meet in almost every song from Unit 3 onwards.',
        play: 'Where the band plays G−7, your left hand plays G and D (the open 5th of G) instead of C and G.',
        improvise: 'Over G−7, aim for its own notes (G, B♭, D and F). When C7 arrives, move to E and B♭, the 3rd and 7th of C7. Listen to how the ii leads into the V.',
        ear: ['progression', 'This week\'s new chord, the ii, against the IV you know: is the progression ii-V-I or IV-V-I? Both chords lead to the V, and their roots are a 3rd apart (D and F in C). The ii is minor and sounds softer; the IV is major and brighter.', { level: '1.3' }],
      }) },
    ],
  },
  {
    id: 'u2', title: 'The 12-bar blues',
    goal: 'Play a blues head with a left-hand comp or a walking bass, then improvise 2 choruses, in F and Bb.',
    source: 'Kelly and Rasmussen, Book 1, Module 2 (the blues steps, in order)',
    weekList: [
      { week: 5, steps: [
        hands(5, 2, 'scale;scale=Mixolydian', 'Play the Mixolydian scale up and down, both hands together: the major scale with a flat 7th (on C: C D E F G A B♭). It is the dominant 7th arpeggio of week 3 (C E G B♭) with the steps between its notes filled in: the 2nd, the 4th and the 6th. Every chord of a blues is a dominant 7th, so Mixolydian is the scale of this whole unit, taken one chord at a time.', { times: 4, keyStep: FOURTH }),
        ...song(5, 'studyBlues', 1, { bpm: 80 }),
        ...song(5, 'studyBlues', 2, { bpm: 80, done: '2 choruses at 80 BPM' }),
        improvise(5, 'studyBlues', 'Improvise with the triad of each chord only: the root, the 3rd and the 5th of F7, then of B♭7, and so on. Changing notes exactly when the chord changes teaches you to hear the form of the blues.'),
        ear(5, 'progression', 'The four basic progressions together: I-IV-V, IV-V-I, ii-V-I and II-V-I. The blues is built on the moves of the first two. II-V-I is a ii-V-I whose ii has become a dominant 7th (D7 instead of D−7 in C): it is brighter and pulls harder towards the V.', { level: '2' }),
      ] },
      { week: 6, steps: [
        hands(6, 1, 'line;progression=jazz blues;line=guide3', 'Play the guide-tone line with your right hand: one note per chord, the 3rd or the 7th, each moving as little as possible to the next. The guide tones are the notes that define each chord, so this line sounds the whole progression with very few notes.', { check: 'both', bpm: 80 }),
        ...song(6, 'studyBlues', 3, { bpm: 90 }),
        improvise(6, 'studyBlues', 'Improvise with the chord triads again, but reach each note from a half step below: play E before F, G♯ before A, and so on. These approach notes are the first step towards the sound of bebop.', { bpm: 90 }),
        ear(6, 'dictation', 'Write 6 notes. Most notes of a melody move by step, to the next note of the scale; listen for the one leap and ask yourself how far it goes.', { guesses: 6 }),
      ] },
      { week: 7, steps: [
        hands(7, 2, 'scale;scale=Minor pentatonic', 'Play the minor pentatonic scale up and down, both hands together: five notes, on C: C E♭ F G B♭ (the 1st, ♭3rd, 4th, 5th and ♭7th). It has no half steps, so none of its notes clash, and over a whole blues in C it fits every chord: blues and rock players start here.', { times: 4, keyStep: FOURTH }),
        hands(7, 1, 'scale;scale=Blues', 'Now add one note to the pentatonic: the flat 5th (G♭ on C), called the blue note. That makes the blues scale, six notes: C E♭ F G♭ G B♭. The blue note is a passing note: play it on the way from F to G or back, rarely hold it.', { times: 4, keyStep: FOURTH }),
        ...song(7, 'studyBlues', 2, { key: Bb, bpm: 90, done: 'in B♭ at 90 BPM' }),
        improvise(7, 'studyBlues', 'Improvise with the blues scale of the key and work on the blue third: slide from the minor 3rd to the major 3rd (in B♭, from D♭ to D), as blues singers and guitarists bend their notes. On the piano you cannot bend a note, so play the two notes quickly one after the other, or both together.', { key: Bb, done: '2 choruses improvised' }),
        licks(7, 'Licks: Blues', 'Blue third', 'This lick is the sound of this week\'s improvising. It starts on the minor 3rd (E♭ over C7) and slides straight up to the major 3rd (E), then climbs through the chord to the 7th (B♭) and comes back down to the root. Play the first two notes quickly, as if you were bending one note on a guitar. Every blues player uses this slide: once you know it, you will hear it in almost every blues solo.'),
        ear(7, 'progression', 'Two progressions that reach the V from a major chord: II-V-I (D7 G7 C in C) and IV-V-I (F G C). Listen to the first chord\'s bass: a step above the tonic for II, a 4th above for IV. The II7 also has a note outside the key (F♯ in C) that leans towards the V.', { level: '1.4' }),
      ] },
      { week: 8, steps: [
        hands(8, 1, 'arpeggio', 'Play major triad arpeggios moving round the circle of fourths, both hands together. The blues moves the same way (F7 to B♭7), and these arpeggios are the skeleton of the walking bass you will learn next week.'),
        ...song(8, 'tinRoof', 1, { bpm: 80 }),
        ...song(8, 'tinRoof', 2, { bpm: 80, done: 'the head at 80 BPM' }),
        improvise(8, 'tinRoof', 'Improvise with the blues scale over the roots, and put rhythm first. Choose just two notes and change only their rhythm. Then make up a short riff and repeat it as the chords change underneath, as blues players do: the same riff sounds different over each chord.'),
        ear(8, 'dictation', 'Write 6 notes. As you write each note, sing it on its number in the scale (1, 2, 3...): this links what you hear to where the note sits in the key.', { guesses: 6 }),
      ] },
      { week: 9, steps: [
        hands(9, 1, 'line;progression=jazz blues;line=chordTones', 'Play the notes of each chord (root, 3rd, 5th and 7th) in eighth notes through the blues, both hands together, changing to the next chord\'s notes exactly when it comes. Landing on a chord tone on each beat is what makes a line follow the chords; next week\'s exercise fills the gaps between them with the notes of each chord\'s scale.', { bpm: 80 }),
        ...song(9, 'tinRoof', 3, { bpm: 90, done: 'the head with a walking bass at 90 BPM' }),
        improvise(9, 'tinRoof', 'Improvise with the notes of each chord, filling the spaces between them with notes of the scale. Aim to land on a chord tone at the start of each bar.', { bpm: 90 }),
        ear(9, 'progression', 'The four basic progressions and a fifth one, vi-ii-V-I: the turnaround, the chords that bring a chorus back to its first bar (as at the end of a jazz blues). Its bass falls by 5ths three times: A D G C in C.', { level: '3' }),
      ] },
      { week: 10, steps: [
        hands(10, 1, 'line;progression=jazz blues;line=chordScales', 'Play eighth notes through the scale of each chord of the blues, both hands together. This is a review in three keys: the key moves at each chorus.', { bpm: 90, times: 3, keyStep: FOURTH }),
        improvise(10, 'tinRoof', 'Improvise two choruses over the walking bass (or over the roots if the walking bass is still hard), with the head before and after, as in a real performance.', { bpm: 90, done: 'the head, 2 choruses, the head' }),
        selfCheck(10, 'Record a blues', 'Record yourself playing the head, two improvised choruses, and the head again. Listen back the next day, when you hear it with fresh ears, and use the boxes below to check how it went.',
          ['I recorded it', 'The time was steady', 'I knew where I was in the 12 bars', 'I listened back']),
        introEnding(10, 'tinRoof', { bpm: 90 }),
        ear(10, 'dictation', 'Write 8 notes. Split the melody in two halves of 4 notes, and write one half at a time.', { guesses: 8 }),
      ] },
      { week: 'sub2', steps: substitutionWeek('sub2', {
        practise: 'In C, the turnaround C A−7 D−7 G7 becomes C A7 D7 G7: each chord is now a dominant 7th that leads to the next one, a 5th lower. Listen to the C♯ of A7 and the F♯ of D7, the notes that were not in the key before.',
        sub: 'secondary', exercise: 'line;progression=secondary;line=guide3', song: 'studyBlues', bpm: 90,
        hear: 'In the last bar, the band now plays G7 instead of G−7: the ii chord is turned into a dominant (II7), with B natural instead of B♭. The turnaround F7 D7 G7 C7 becomes a chain of dominants, each one the V of the next.',
        play: 'In the last bar, your left hand plays G7 (with B natural) where the chart says G−7.',
        improvise: 'In the turnaround, land on the 3rd of each dominant: F♯ over D7, B over G7, E over C7. Each of these notes leads up a half step to the root of the next chord.',
        ear: ['progression', 'ii-V-I or II-V-I: is the chord before the V a minor 7th (ii) or a dominant 7th (II7)? A dominant that resolves to another dominant is a chain of dominants, the sound of this week\'s turnaround.', { level: '1.1' }],
      }) },
    ],
  },
  {
    id: 'u3', title: 'The ii-V-I',
    goal: 'Play ii-V-I with shells in 6 keys, and two ii-V songs with both hands.',
    source: 'Kelly and Rasmussen, Book 1, Module 3; Open Music Theory, ii-V-I',
    weekList: [
      { week: 11, steps: [
        hands(11, 2, 'arpeggio;move=diatonic;chord=maj7;notes=1-3-5-7', 'Play the seven chords of the C major scale as arpeggios, both hands together: on each note of the scale, stack 3rds using only the notes of the scale. You get Cmaj7, D−7, E−7, Fmaj7, G7, A−7 and Bø7, the major scale "harmonized". Say each chord\'s Roman numeral as you play it: I, ii, iii, IV, V, vi and viiø. Every major key has these seven chords in the same order, and the ii-V-I of this unit is three of them: D−7 G7 Cmaj7 in C.'),
        hands(11, 1, 'line;move=fourthUp;keys=12;line=guide3', 'Play the guide tones with your right hand, one note per chord, starting from the 3rd of the ii. The exercise goes round all twelve keys; the first time, stop after C, F and B♭. Notice how each guide tone either stays or moves down a half step: this smooth movement is the sound of the ii-V-I.', { check: 'both', bpm: 70 }),
        ...song(11, 'ladyBeGood', 1, { bpm: 80 }),
        ...song(11, 'ladyBeGood', 2, { bpm: 80 }),
        improvise(11, 'ladyBeGood', 'Improvise freely, but land on a guide tone (the 3rd or the 7th of the chord) on beat 1 of every bar. Notes on the downbeat are the ones the ear remembers, so a guide tone there makes your line sound the chords.'),
        ear(11, 'progression', 'The four basic progressions again, now that the ii-V-I is the subject of the unit. Listen for its bass: it falls a 5th from ii to V, and again from V to I (D G C in C).', { level: '2' }),
      ] },
      { week: 12, steps: [
        hands(12, 1, 'line;move=fourthUp;keys=12;line=guide7', 'Play the same guide-tone exercise, this time starting from the 7th of the ii, round the twelve keys (the first time, stop after six). Starting from the 7th gives a second line that moves the same way: you now know both guide-tone paths through a ii-V-I.', { check: 'both', bpm: 80 }),
        voicings(12, 2, 'shell', 'Shells through endless progressions', 'Play shell voicings with your left hand: three notes, the root at the bottom with the 3rd and the 7th above it, and nothing else. They come in two shapes: the 3rd under the 7th (D F C for D−7) or the 7th under the 3rd (G F B for G7). Through a ii-V-I, alternate the shapes so that your hand hardly moves: D F C, then G F B, then C E B. The 3rd of D−7 (F) stays as the 7th of G7, and the 7th of G7 (F) falls a half step to the 3rd of C (E): that is voice leading, the reason a shape is chosen. Shells are what jazz pianists play when they want a clear, light sound that leaves room for the melody.'),
        ...song(12, 'ladyBeGood', 3, { bpm: 90, done: 'the head at 90 BPM with shells' }),
        improvise(12, 'ladyBeGood', 'Improvise with the guide tones, filling the space between them with notes of the scale. Then try a motif: a two-bar idea that you play once, repeat, and then move so that it fits the next ii-V-I. Developing one idea is far more musical than playing new notes all the time.', { bpm: 90 }),
        ear(12, 'dictation', 'Write 6 notes. Many of them are notes of the chord playing under them: listen with the chord in mind, as you do when you play guide tones.', { guesses: 6 }),
      ] },
      { week: 13, steps: [
        voicings(13, 1, 'twoHand', 'Two-hand voicings', 'Spread each chord over both hands, five notes: with your left hand the root and the 7th (D and C for D−7), with your right hand the 3rd, the 5th and the 9th above them (F, A and E). Over G7 that is G and F, then B, D and A; over Cmaj7, C and B, then E, G and D. The root stays at the bottom, and the app accepts exactly these five notes: root, 3rd, 5th, 7th and 9th. Two hands give a fuller, richer chord, the way a pianist sounds when there is no other instrument playing chords.'),
        improvise(13, 'ladyBeGood', 'Improvise with short cells over each ii-V-I: the pattern 1-2-3-5 of each chord (D E F A over D−7), and the same notes played as an arpeggio, 1-3-5-7. Cells are small building blocks: play one per chord, then join two into a longer line.', { bpm: 90, done: 'one chorus improvised' }),
        phrase(13, 'Standards: ii-V-I major 8', 'This phrase comes from the melody of a standard, over D−7 G7 C. Look at its long notes: F over D−7, B over G7 and E over C. These are the 3rds of the three chords, the guide-tone line you played in week 13, and the shorter notes simply walk from one to the next. Many melodies are built like this: a guide-tone line, decorated.', { bpm: 80 }),
        ear(13, 'progression', 'The ii-V-I among the basic progressions, and the turnaround vi-ii-V-I: the I-vi-ii-V of this week\'s songs, heard from its vi. Count the chords: three for a ii-V-I, four for the turnaround.', { level: '3' }),
      ] },
      { week: 14, steps: [
        hands(14, 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=guide2', 'Play two guide tones per chord with your right hand, the 3rd and the 7th, through minor ii-V-i\'s. In a minor key the ii chord is half-diminished and the V chord often takes a ♭9: you will study them properly in the next unit.', { check: 'both', bpm: 80 }),
        ...song(14, 'honeysuckle', 1, { bpm: 90 }),
        ...song(14, 'honeysuckle', 2, { bpm: 90 }),
        licks(14, 'Licks: Arpeggios', 'Arpeggio 5-7-1-3, scale down to the root', 'This lick starts on the 5th of the chord and climbs through the 7th, the root and the 3rd (G B♭ C E♭ over C−7), then comes back down by step to the root. Starting an arpeggio on the 5th instead of the root is a small change that makes it sound much less like an exercise. Notice the shape: up by leaps, down by steps, the shape of many good melodies.', 90),
        ear(14, 'dictation', 'Write 6 notes. Listen to the last note first: melodies often end on the tonic or the 3rd, and knowing where a melody lands helps you find the way there.', { guesses: 6 }),
      ] },
      { week: 15, steps: [
        hands(15, 1, 'line;move=fourthUp;keys=12;line=chordScales', 'Play eighth notes through the scale of each chord, both hands together, starting each chord on one of its chord tones. This is the raw material of bebop lines.', { bpm: 80 }),
        ...song(15, 'honeysuckle', 3, { bpm: 100, done: 'the head at 100 BPM' }),
        licks(15, 'Licks: Approach notes', 'Approach into the 5: b5-5-6-7', 'This lick starts a half step below the 5th of the chord (G♭ before G over C−7), lands on the 5th, and climbs the scale to the 7th. The first note does not belong to the chord at all, yet it sounds right, because it resolves at once onto a chord tone: that is what an approach note is. Accent the 5th a little, so the ear hears where the line was going.', 90),
        ear(15, 'progression', 'A minor progression joins the major ones: iv-V-i, a cadence in a minor key, where the IV and the I have become minor chords (F−, G7, C− in C minor). Listen to the last chord: a minor tonic sounds darker, and the V7 before it pulls to it by a half step (B to C).', { level: '5' }),
      ] },
      { week: 16, steps: [
        voicings(16, 1, 'shell', 'Shells, faster', 'Play shell voicings again (root, 3rd and 7th, in the shape nearest the chord before), now at 70 BPM. Read each chord as it comes rather than playing from memory: reading chord symbols at sight is the skill this drill trains.', 70),
        improvise(16, 'honeysuckle', 'Improvise one chorus over the ragtime bass (or over shells if the jumps are still too hard), with the head before and after.', { bpm: 100, done: 'the head, one chorus, the head' }),
        introEnding(16, 'honeysuckle', { bpm: 100 }),
        ear(16, 'dictation', 'Write 8 notes. Before you write, sing the whole melody back once with the screen silent; then write it from memory.', { guesses: 8 }),
      ] },
      { week: 'sub3', steps: substitutionWeek('sub3', {
        practise: 'In each key, the ii-V-I D−7 G7 C becomes D−7 D♭7 C: the V7 is replaced by the dominant a tritone away. The guide tones do not change (F and B for G7, F and C♭ for D♭7), but the bass now falls by half steps, D, D♭, C. The key moves up a fourth after each one.',
        sub: 'tritone', exercise: 'line;progression=tritone;move=fourthUp;keys=12;line=guide3', song: 'honeysuckle', bpm: 100,
        hear: 'Before F, the band now plays G♭7 instead of C7: the dominant a tritone away. G♭7 has the same 3rd and 7th as C7 (B♭ and E, which G♭7 spells F♭), so it leads to F just as well, and the bass now falls by half steps: G, G♭, F. The song already does this once by itself, with A♭−7 D♭7 before G−7.',
        play: 'Where the band plays G♭7, your ragtime bass plays G♭ (then D♭), and the chord in the middle keeps B♭ and E (F♭).',
        improvise: 'Over G♭7, play the guide tones of C7 (B♭ and E): they still fit, because the two chords share them. Then try the G♭ major triad and listen to it fall to F.',
        ear: ['progression', 'ii-♭II7-I is a ii-V-I with its V replaced by the tritone substitute, a dominant a half step above the tonic (D♭7 in C): the bass falls by half steps, D, D♭, C. The other answer, ii-♭VII7-I, puts a dominant a step below the tonic instead (B♭7 in C, the "backdoor" dominant). Follow the bass into the last chord: from a half step above, or from a step below.', { level: '8' }],
      }) },
    ],
  },
  {
    id: 'uMinor', title: 'The minor ii-V-i',
    goal: 'Play the minor ii-V-i with shells and guide tones in all keys, and a song in a minor key with both hands.',
    source: 'Mark Levine, The Jazz Piano Book (ch. 9, minor scale harmony); Jeremy Siskind, Jazz Piano Fundamentals; Open Music Theory, the minor ii-V-i',
    weekList: [
      { week: 'minor1', steps: [
        hands('minor1', 1, 'arpeggio;chord=half;notes=1-3-5-7', 'Play half-diminished chords as arpeggios, both hands together, round the circle of fourths. A half-diminished chord (ø7) is a minor 7th chord with a flat 5th: on C, C E♭ G♭ B♭. It is the ii chord of a minor key.'),
        hands('minor1', 2, 'scale;scale=Harmonic minor', 'Play the harmonic minor scale up and down, both hands together. Start from the natural minor scale, the Aeolian mode (on C: C D E♭ F G A♭ B♭, the notes of E♭ major from its 6th note), and raise its 7th a half step: C D E♭ F G A♭ B. The raised 7th gives the V chord of a minor key its major 3rd, the leading tone that pulls towards the tonic.', { times: 4, keyStep: FOURTH }),
        ...song('minor1', 'loveMe', 1, { bpm: 100 }),
        ...song('minor1', 'loveMe', 2, { bpm: 100 }),
        improvise('minor1', 'loveMe', 'Improvise with the A minor pentatonic over the A minor bars, and the C major pentatonic over the C major bars. Leave space: two bars of music, then two bars of rest.', { bpm: 100 }),
        ear('minor1', 'progression', 'The minor cadence iv-V-i among the major progressions. The minor tonic at the end is the clue: it sounds darker than the major I, and the V7 before it often has the ♭9 (A♭ over G7) that this unit\'s scale gives it.', { level: '5' }),
      ] },
      { week: 'minor2', steps: [
        hands('minor2', 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=guide7', 'Play the guide tones with your right hand, starting from the 7th of the ii, through minor ii-V-i\'s in all keys. Over the half-diminished ii its 7th falls a half step to the 3rd of the V7, and the V7\'s 7th falls to the minor 3rd of the i.', { check: 'both', bpm: 80 }),
        hands('minor2', 2, 'scale;scale=Phrygian dominant', 'Play the Phrygian dominant scale up and down, both hands together. It is Mixolydian with a flat 9th and a flat 13th (on C: C D♭ E F G A♭ B♭), and it is the fifth mode of the harmonic minor scale. It is the sound of the V chord in a minor key.', { times: 4, keyStep: FOURTH }),
        ...song('minor2', 'loveMe', 3, { bpm: 100, done: 'the head at 100 BPM with shells' }),
        improvise('minor2', 'loveMe', 'Over each E7, play its ♭9 (F) and let it fall a half step to E, the 5th of A−7. Lines that resolve like this make the minor ii-V-i sound complete.', { bpm: 100 }),
        ear('minor2', 'dictation', 'Write 6 notes. Some melodies now have notes outside the key signature, like the raised 7th of a minor key: write them as a sharp or a flat of the nearest note.', { guesses: 6, alterations: 'any' }),
      ] },
      { week: 'minor3', steps: [
        hands('minor3', 1, 'scale;scale=Locrian #2', 'Play the Locrian ♮2 scale up and down, both hands together. It is the scale of the half-diminished chord: the Locrian mode with a natural 2nd (on C: C D E♭ F G♭ A♭ B♭).', { times: 4, keyStep: FOURTH }),
        hands('minor3', 2, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=chordScales', 'Play eighth notes through the three scales of the minor ii-V-i, both hands together: Locrian ♮2 over the ii, Phrygian dominant over the V, and melodic minor (a minor scale with a natural 6th and 7th) over the i, which is a minor 6th chord.', { bpm: 90 }),
        phrase('minor3', 'Standards: minor ii-V-i 4', 'This phrase comes from the melody of a standard in a minor key. Watch the last notes: B, the 3rd of G7, falls a half step to B♭, the 7th of C−7. That half step is the guide-tone movement of every ii-V-i, and in a minor key it is what makes the arrival sound dark and final.', { bpm: 90 }),
        improvise('minor3', 'loveMe', 'In each minor ii-V-i, play one of the licks from the licks step, then a phrase of your own that answers it.', { bpm: 110 }),
        ear('minor3', 'progression', 'Two progressions in a minor key that walk down from the tonic: i-♭VII-♭VI-V (in A minor: A−, G, F, E7) and i-♭VII-♭VI-♭VII. Listen to the last chord: the V7, with its raised 7th, pulls back to the tonic; the ♭VII does not and leaves the line hanging.', { level: '14' }),
      ] },
      { week: 'minor4', steps: [
        hands('minor4', 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=guide3', 'Review the minor ii-V-i before you play the song in a new key, the guide tones in your right hand, in as many keys as you can. Say the name of each chord before it comes; this habit is what lets you play a song in any key.', { check: 'both', bpm: 90 }),
        ...song('minor4', 'loveMe', 3, { key: G, bpm: 110, done: 'in G (E minor) at 110 BPM' }).slice(1),
        improvise('minor4', 'loveMe', 'Improvise one chorus over the shells, with the head before and after.', { key: G, bpm: 110, done: 'the head, one chorus, the head' }),
        introEnding('minor4', 'loveMe', { bpm: 100 }),
        ear('minor4', 'dictation', 'Write 8 notes, with or without notes outside the key signature. In a minor key, listen for the raised 7th, the leading tone just below the tonic.', { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'u4', title: 'Song form and Rhythm Changes',
    goal: 'Keep your place in a 32-bar form while comping and improvising.',
    source: 'Kelly and Rasmussen, Book 1, Module 4 (song form, What Is This Thing Called Love?, melodic embellishment); Rhythm Changes added for the course',
    weekList: [
      { week: 17, steps: [
        hands(17, 1, 'line;progression=I-vi-ii-V;line=guide3', 'Play the I-vi-ii-V turnaround with the guide tones in your right hand. Turnarounds are the two-bar progressions that take a song back to its beginning, and you will find them everywhere in this unit\'s songs. Here the vi is a minor chord (A−7 in C); songs often turn it into a dominant (A7), which you will meet in week 27 and can practise as I-VI7-ii-V in the exercise builder.', { check: 'both', bpm: 80 }),
        ...song(17, 'justYou', 1, { bpm: 100 }),
        ...song(17, 'justYou', 2, { bpm: 100 }),
        ...song(17, 'justYou', 3, { bpm: 100, done: 'the head at 100 BPM without losing a bar' }),
        improvise(17, 'justYou', 'Improvise by embellishing the melody: play some of its notes a little early (anticipation) or a little late (delay). Jazz singers do this all the time; it is the first step from playing a melody to making it your own.', { bpm: 100 }),
        ear(17, 'progression', 'The basic progressions with two turnarounds: vi-ii-V-I, and IV-V-I-vi, which ends on the minor vi instead of the tonic. Listen to the last chord: home (I) or the relative minor (vi).', { level: '4' }),
      ] },
      { week: 18, steps: [
        hands(18, 1, 'line;progression=rhythm changes;line=guide3', 'Play the A section of Rhythm Changes with the guide tones in your right hand. The chords change twice a bar, so plan the smallest possible move from each chord to the next.', { check: 'both', bpm: 90 }),
        improvise(18, 'justYou', 'Alternate a phrase of the melody with a phrase of your own, all the way through the song.', { bpm: 100, done: 'one chorus with the band' }),
        ...song(18, 'gotRhythm', 1, { bpm: 100 }),
        ...song(18, 'gotRhythm', 2, { bpm: 100 }),
        ear(18, 'dictation', 'Write 8 notes. Listen for repeated notes and repeated shapes: a melody often says the same thing twice, a little changed.', { guesses: 8 }),
      ] },
      { week: 19, steps: [
        hands(19, 1, 'line;progression=rhythm changes;line=guide2', 'Play two guide tones per chord, the 3rd and the 7th, through the A section of Rhythm Changes, both hands together. The two notes form two voices: follow the top one with your ear, and you will hear it move by half steps or stay where it is from chord to chord. With the chords changing twice a bar, these two voices are what keep you from getting lost.', { bpm: 100 }),
        ...song(19, 'gotRhythm', 3, { bpm: 110, done: 'the A sections at 110 BPM' }),
        licks(19, 'Licks: Neighbours and turns', 'Turn around the 3', 'This lick circles the 3rd of the chord (E over C): it steps down to the root and back up in quick sixteenth notes, plays the 3rd again, touches the 5th and comes back to the 3rd. Coming back to the same note from both sides is called a turn, and it makes that note stand out among the others. Practise the quick notes slowly at first, and listen for the 3rd each time it returns.', 100),
        ear(19, 'progression', 'The turnarounds again: the A section of Rhythm Changes is I-vi-ii-V over and over, which the screen names from its vi, vi-ii-V-I. Count four chords and follow the bass falling by 5ths.', { level: '4' }),
      ] },
      { week: 20, steps: [
        hands(20, 1, 'line;progression=iii-VI-ii-V;line=guide3', 'Play the iii-VI-ii-V turnaround with the guide tones in your right hand. It is a variation of I-vi-ii-V in which the iii chord replaces the I and the VI becomes a dominant.', { check: 'both', bpm: 90 }),
        improvise(20, 'gotRhythm', 'Add approach notes to the melody. Then quote it: start a phrase with the first notes of the melody and continue in your own way. Quoting the melody helps the listener follow your solo.', { bpm: 110, done: 'the head, one chorus, the head' }),
        introEnding(20, 'gotRhythm', { bpm: 110 }),
        ear(20, 'dictation', 'Write 8 notes. Listen for the leaps of a 4th or a 5th: they often jump between the root and the 5th of the chord.', { guesses: 8 }),
      ] },
      { week: 21, steps: [
        hands(21, 1, 'line;progression=minor ii-V-i;move=fourthUp;keys=12;line=chordTones', 'Play the chord tones of each chord of the minor ii-V-i in eighth notes, through all keys, both hands together. This week\'s song is built on minor ii-V\'s, so this prepares you for it.', { bpm: 90 }),
        ...song(21, 'thisThing', 1, { bpm: 100 }),
        ...song(21, 'thisThing', 2, { bpm: 100, done: '90% of the notes right at 100 BPM' }),
        improvise(21, 'thisThing', 'Embellish the melody: anticipate and delay some notes, add approach notes, then answer each phrase of the melody with a phrase of your own.', { bpm: 100 }),
        ear(21, 'progression', 'The two minor-key descents again, i-♭VII-♭VI-V and i-♭VII-♭VI-♭VII, from other songs. Sing the tonic before each question; then listen for the last chord leaning back to it (V) or not (♭VII).', { level: '14' }),
      ] },
      { week: 22, steps: [
        voicings(22, 1, 'rootless', 'Rootless voicings', 'Play rootless voicings with your left hand: the 3rd, the 7th and the 9th (with the 5th or the 13th if you like), but no root, because the bass player plays it. They are the sound of modern jazz piano, and the pattern of What Is This Thing Called Love?', 60),
        ...song(22, 'thisThing', 3, { bpm: 100 }),
        improvise(22, 'thisThing', 'Improvise one chorus over the rootless voicings (or over shells), with the head before and after.', { bpm: 100, done: 'the head, one chorus, the head' }),
        ear(22, 'dictation', 'Write 8 notes, after hearing the melody twice at most. Trust your first impression, then check it by singing.', { guesses: 8 }),
      ] },
      { week: 'sub4', steps: substitutionWeek('sub4', {
        practise: 'In C, the turnaround C A−7 D−7 G7 becomes C C♯°7 D−7 G7: a diminished chord a half step above the I leads up to the ii, and the bass climbs by half steps, C, C♯, D.',
        sub: 'passingDim', exercise: 'line;progression=passing dim;line=guide3', song: 'gotRhythm', bpm: 110,
        hear: 'In the A sections, the band now plays B°7 between B♭ and C−7: a diminished chord a half step above the I, leading up to the ii, as in most recordings of Rhythm Changes. The bass walks up by half steps: B♭, B, C.',
        play: 'Your walking bass goes B♭, B, C there.',
        improvise: 'Over B°7, play its arpeggio (B, D, F and A♭) going up, and let it lead into the root of C−7.',
        ear: ['progression', 'A review of the progressions so far, the pop progressions included (I-V-vi-IV, vi-IV-I-V, I-vi-IV-V). Name the first chord before anything else: the tonic, IV, ii or vi.', { level: '7' }],
      }) },
    ],
  },
  {
    id: 'uAltered', title: 'Altered dominants',
    goal: 'Hear and play the b9 and b13 of a dominant chord: in rootless voicings, and in lines that resolve them.',
    source: 'Mark Levine, The Jazz Piano Book (ch. 8, altering notes in left-hand voicings; ch. 9, melodic minor and diminished scale harmony); Jeremy Siskind, Jazz Piano Fundamentals, Book 1 (units 10 to 12)',
    weekList: [
      { week: 'alt1', steps: [
        hands('alt1', 1, 'line;progression=ii-V7b9-I;move=fourthUp;keys=12;line=guide3', 'Play the guide tones with your right hand through ii-V7♭9-I\'s, and listen for the ♭9 of the V in the band\'s chords. The ♭9 adds tension that resolves when the I arrives.', { check: 'both', bpm: 80 }),
        hands('alt1', 2, 'scale;scale=Half-whole diminished', 'Play the half-whole diminished scale up and down, both hands together. It alternates half steps and whole steps (on C: C D♭ E♭ E F♯ G A B♭), so it contains the ♭9, the ♯9 and the natural 13th. Use it over a V7♭9 that goes to a major chord.', { times: 4, keyStep: FOURTH }),
        voicings('alt1', 3, 'rootless', 'Rootless voicings with alterations', 'Play rootless voicings in which the dominant chords are altered: a 7♭9 chord takes the ♭9 instead of the 9th, and a 7♭9♭13 chord also takes the ♭13 instead of the 13th. The endless line adds some altered chords by itself.', 70),
        ...song('alt1', 'thisThing', 3, { bpm: 110, subs: ['altered'], title: 'What Is This Thing Called Love? with altered dominants',
          what: 'The band now plays the dominant chords with their ♭9 (and with the ♭13 when they lead to a minor chord). Play these alterations in your rootless voicings too.', done: 'the head at 110 BPM, the altered dominants included' }),
        ear('alt1', 'progression', 'Everything so far, with the two dominants that replace the V: ii-♭II7-I (the tritone substitute, a half step above the tonic) and ii-♭VII7-I (the backdoor dominant, a step below). The bass of the chord before the tonic tells them apart.', { level: '9' }),
      ] },
      { week: 'alt2', steps: [
        hands('alt2', 1, 'line;progression=minor ii-V7b9b13-i;move=fourthUp;keys=12;line=guide2', 'Play two guide tones per chord with your right hand, the 3rd and the 7th, through minor ii-V7♭9♭13-i\'s. Over the half-diminished ii the 7th falls to the 3rd of the V; over the V, listen for the ♭9 and the ♭13 in the band, the notes your right hand will soon add to its line.', { check: 'both', bpm: 80 }),
        hands('alt2', 2, 'scale;scale=Altered', 'Play the altered scale up and down, both hands together. It contains every alteration of a dominant chord: the ♭9, the ♯9, the ♯11 and the ♭13. It is the melodic minor scale started a half step above the root (C altered is D♭ melodic minor).', { times: 4, keyStep: FOURTH }),
        improvise('alt2', 'thisThing', 'Work on tension and release: over each altered dominant, play its ♭9 or its ♭13, then resolve it down a half step into the next chord.', { bpm: 110, subs: ['altered'] }),
        ear('alt2', 'dictation', 'Write 8 notes, with notes outside the key signature. Like the ♭9 of an altered dominant, these notes usually sit a half step from a note of the key and move to it.', { guesses: 8, alterations: 'with' }),
      ] },
      { week: 'alt3', steps: [
        hands('alt3', 1, 'line;progression=ii-V7b9-I;move=fourthUp;keys=12;line=chordScales', 'Play eighth notes through the scale of each chord, both hands together: Dorian over the ii, Phrygian dominant over the V7♭9 (Mixolydian with a ♭9 and a ♭13, the scale you learnt in the minor unit), and the major scale over the I. Start each chord on a chord tone and let the ♭9 fall a half step into the next chord.', { bpm: 90 }),
        ...song('alt3', 'loveMeAltered', 3, { bpm: 110, subs: ['altered'], title: 'Love Me Or Leave Me with altered dominants', done: 'the head at 110 BPM with rootless voicings' }),
        improvise('alt3', 'loveMeAltered', 'Over each E7♭9♭13, play F (its ♭9) moving down to E, and C (its ♭13) held into A−7, where it becomes the 3rd of the new chord. One note, two meanings: that is the magic of resolution.', { bpm: 110, subs: ['altered'] }),
        ear('alt3', 'progression', 'The minor-key progressions among everything else: i-♭VII-♭VI-V, i-♭VII-♭VI-♭VII and iv-V-i. The V7 of a minor key is where this unit\'s altered notes (♭9, ♭13) go: listen for its pull to the minor tonic.', { level: '15' }),
      ] },
      { week: 'alt4', steps: [
        hands('alt4', 1, 'line;progression=minor ii-V7b9b13-i;move=fourthUp;keys=12;line=chordScales', 'Play eighth notes through the scales of the minor ii-V7♭9♭13-i, both hands together: Locrian ♮2 over the half-diminished ii, Phrygian dominant over the V (its ♭9 and ♭13 are the band\'s alterations), and melodic minor over the i, a minor 6th chord.', { bpm: 90 }),
        improvise('alt4', 'loveMeAltered', 'Improvise one chorus in which every dominant chord has an altered note in your line, resolved each time into the next chord.', { bpm: 120, subs: ['altered'], done: 'the head, one chorus, the head' }),
        introEnding('alt4', 'thisThing', { bpm: 110 }),
        ear('alt4', 'dictation', 'Write 8 notes, with or without notes outside the key signature. Aim for three hearings at most.', { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'uMinorBlues', title: 'The minor blues',
    goal: 'Play a minor blues with rootless voicings and a walking bass, and improvise over it for several choruses with a shape.',
    source: 'Kerry Politzer, Beginning Jazz Piano (the minor blues module); Duke Ellington and Bubber Miley, Black and Tan Fantasy (1927); Mark Levine, The Jazz Piano Book',
    weekList: [
      { week: 'mblues1', steps: [
        hands('mblues1', 1, 'line;progression=minor blues;line=guide3', 'Play the guide-tone line through the minor blues with your right hand, one note per chord. The minor blues has the same plan as the major blues, but its chords are minor, so the 3rds are a half step lower: listen to how dark the line sounds.', { check: 'both', bpm: 80 }),
        ...song('mblues1', 'minorBlues', 1, { bpm: 100 }),
        ...song('mblues1', 'minorBlues', 2, { bpm: 100 }),
        improvise('mblues1', 'minorBlues', 'Improvise with the C minor pentatonic and the C blues scale over every chord. In a minor blues these scales are the notes of the key, so nothing clashes. Repeat a riff, changing it a little each time.', { bpm: 100 }),
        ear('mblues1', 'progression', 'The minor blues ends with ♭VI7 and V7 in bars 9 and 10 (A♭7 G7 in C minor). The same two chords, ♭VI and V, end i-♭VII-♭VI-V: listen for the bass falling a half step from ♭VI to V.', { level: '14' }),
      ] },
      { week: 'mblues2', steps: [
        hands('mblues2', 1, 'line;progression=minor blues;line=guide2', 'Play two guide tones per chord through the minor blues with your right hand, the 3rd and the 7th. Listen for bar 9: over A♭7 the line uses G♭ and C, then over G7♭9♭13 it moves to F and B, a half step away, before it settles on C−7.', { check: 'both', bpm: 90 }),
        ...song('mblues2', 'minorBlues', 3, { bpm: 110, done: '2 choruses at 110 BPM with rootless voicings' }),
        improvise('mblues2', 'minorBlues', 'Now follow the chords: Dorian over C−7 and F−7, Mixolydian over A♭7, and the ♭9 and ♭13 over G7♭9♭13.', { bpm: 110 }),
        ear('mblues2', 'dictation', 'Write 8 notes, with or without notes outside the key signature. Listen for the blue notes: the ♭3 and the ♭5 of the blues scale.', { guesses: 8, alterations: 'any' }),
      ] },
      { week: 'mblues3', steps: [
        hands('mblues3', 1, 'line;progression=minor blues;line=chordScales', 'Play eighth notes through the scales of the minor blues, both hands together: Dorian over C−7 and F−7, Mixolydian over A♭7, and Phrygian dominant over G7♭9♭13. These are the scales of next week\'s improvising: knowing them by hand lets you follow the chords instead of using one scale for everything.', { bpm: 90 }),
        ...song('mblues3', 'blackTan', 1, { bpm: 100 }),
        ...song('mblues3', 'blackTan', 2, { bpm: 100 }),
        improvise('mblues3', 'blackTan', 'The first 12 bars are a minor blues in B♭ minor: improvise there with the B♭ minor pentatonic and the B♭ blues scale. The second strain turns to B♭ major, so change to the major scale there.', { bpm: 100 }),
        ear('mblues3', 'progression', 'Every progression of the screen, major and minor. First decide whether the tonic is major or minor; then name the chords.', { level: '15' }),
      ] },
      { week: 'mblues4', steps: [
        hands('mblues4', 1, 'line;progression=minor blues;line=guide7', 'Play the guide-tone line through the minor blues with your right hand, starting from the 7th. It is the second path through the same chords: when you know both, you can start a phrase from either guide tone.', { check: 'both', bpm: 100 }),
        ...song('mblues4', 'blackTan', 3, { bpm: 110, done: 'the whole tune with a walking bass at 110 BPM' }),
        improvise('mblues4', 'minorBlues', 'Improvise three choruses with a shape: the first low and sparse, the second higher and busier, the third the highest and busiest, then play the head. A solo that builds like this tells a story.', { bpm: 110, done: 'the head, 3 choruses, the head' }),
        introEnding('mblues4', 'minorBlues', { bpm: 100 }),
        selfCheck('mblues4', 'Record a minor blues', 'Record yourself playing the intro, the head, three improvised choruses, the head and the ending. Listen back the next day and check the boxes below.',
          ['I recorded it', 'My solo had a shape: from low and sparse to high and busy', 'I kept the form', 'I listened back']),
        ear('mblues4', 'dictation', 'Write 8 notes, a review. Write each melody after two hearings.', { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'u5', title: 'Ballad and bossa',
    goal: 'Play slowly and evenly, and feel the bossa.',
    source: 'Added for the course; rootless voicings from Mark Levine, The Jazz Piano Book (ch. 7); styles from the band',
    weekList: [
      { week: 23, steps: [
        voicings(23, 1, 'rootless', 'Rootless voicings, faster', 'Play rootless voicings again, a little faster. They are the pattern of this week\'s ballad, Embraceable You.', 70),
        ...song(23, 'embraceable', 1, { bpm: 60 }),
        ...song(23, 'embraceable', 2, { bpm: 60, timing: 60, done: 'even notes, without rushing: 90% right at 60 BPM, on time within 60 ms on average' }),
        improvise(23, 'embraceable', 'Improvise with long notes and space: let a note ring for a whole bar, and listen to it against the chords.', { bpm: 60 }),
        ear(23, 'dictation', 'Write 6 notes, at a slow tempo, as befits a ballad week: lower the tempo on the screen, then hold each note in your ear and sing it before you look for it on the keyboard.', { guesses: 6 }),
      ] },
      { week: 24, steps: [
        voicings(24, 1, 'rootless', 'Rootless voicings, faster still', 'Play rootless voicings at 80 BPM, a step faster than last week. When a chord is missed, do not stop: find the next one in time, as you would with a band.', 80),
        ...song(24, 'embraceable', 3, { bpm: 60, done: 'one whole chorus at 60 BPM' }),
        improvise(24, 'embraceable', 'Improvise for 8 bars, then play the melody. Among the long notes, play one phrase in double time (twice as fast), then come back to long notes. The contrast makes both sound better.', { bpm: 60 }),
        introEnding(24, 'embraceable', { bpm: 60 }),
        ear(24, 'progression', 'Two progressions with a ballad\'s sound: V-iv-I and I-III-IV-iv, both with a minor iv in a major key (F− in C). Listen for the one note that changes, the 3rd of the IV going down a half step (A to A♭ in C): it makes the music sound tender and a little sad.', { level: '12' }),
      ] },
      { week: 25, steps: [
        voicings(25, 1, 'twoHand', 'Bossa comping with two hands', 'Play two-hand voicings in the bossa nova rhythm, the rhythm the band\'s piano plays in this week\'s song. It lasts two bars: in the first bar the chord comes on beat 1, on the "and" of 2 and on beat 4; in the second bar, on the "and" of 1, on beat 3 and on the "and" of 4. Count "1 (2) and (3) 4, (1) and (2) 3 (4) and" out loud, slowly, before you play it. Every chord counts as right when it comes, so take the time to place the rhythm.', 100, 'bossa-nova'),
        ...song(25, 'wonderful', 1, { bpm: 120 }),
        ...song(25, 'wonderful', 2, { bpm: 120 }),
        ...song(25, 'wonderful', 3, { bpm: 120, done: 'the head at 120 BPM' }),
        improvise(25, 'wonderful', 'Improvise with short rhythmic motifs two bars long, repeated and varied. A bossa melody floats over the rhythm: try starting your motifs on an "and" rather than on the beat.', { bpm: 120 }),
        ear(25, 'dictation', 'Write 8 notes. Name the first and the last note before anything else, then fill in the middle.', { guesses: 8 }),
      ] },
      { week: 26, steps: [
        hands(26, 1, 'line;move=fourthUp;keys=12;line=chordScales', 'Review the chord scales of the ii-V-I in eighth notes, both hands together, at a faster tempo than in Unit 3. Keep the eighths swung and light; if the tempo makes you tense, go back to 80 BPM and climb 5 BPM at a time.', { bpm: 100 }),
        improvise(26, 'wonderful', 'Improvise one chorus over the bossa, with the head before and after.', { bpm: 120, done: 'the head, one chorus, the head' }),
        ...song(26, 'teaForTwo', 2, { bpm: 120, done: 'the head in bossa' }),
        ear(26, 'progression', 'A review of the progressions so far, the minor iv included. Answer quickly: trust your first impression, then play the progression again to check it.', { level: '13' }),
      ] },
    ],
  },
  {
    id: 'u6', title: 'Modal playing',
    goal: 'Improvise in phrases over long chords.',
    source: 'Added for the course; chord scales from Open Music Theory, fourth chords from Mark Levine, The Jazz Piano Book',
    weekList: [
      { week: 27, steps: [
        voicings(27, 1, 'quartal', 'Quartal voicings', 'Play quartal voicings: chords built from notes stacked in 4ths, taken from the chord\'s scale. They sound open and modern, and they are the sound of modal jazz.', 80),
        hands(27, 2, 'scale;scale=Dorian;pattern=thirds;direction=up', 'Play the Dorian scale in thirds (C E♭, D F, E♭ G and so on), both hands together. Thirds break up the scale and make it sound less like an exercise.', { bpm: 80, times: 4, keyStep: FOURTH }),
        ...song(27, 'modalStudy', 1, { bpm: 100 }),
        ...song(27, 'modalStudy', 2, { bpm: 100 }),
        improvise(27, 'modalStudy', 'Improvise in phrases of two bars, each followed by two bars of rest. Over a long chord there is no harmony to guide you, so phrasing is what gives the music its shape.', { bpm: 100, done: '2 minutes without stopping at 100 BPM' }),
        ear(27, 'dictation', 'Write 8 notes. Find the tonic first, then hear every note as a step above or below it, as you do when you improvise over a long chord.', { guesses: 8 }),
      ] },
      { week: 28, steps: [
        hands(28, 2, 'scale;scale=Aeolian (natural minor)', 'Play the Aeolian scale, the natural minor (on C: C D E♭ F G A♭ B♭), up and down, both hands together; then play Dorian again. The two scales differ by one note, the 6th: A♭ in Aeolian, A in Dorian. Over a long minor chord that one note sets the colour, dark and sad with Aeolian, brighter and more jazz with Dorian; it is called the characteristic note of the mode. Modal Study is Dorian: make its 6th heard.', { bpm: 100, times: 4, keyStep: FOURTH }),
        ...song(28, 'modalStudy', 3, { bpm: 100, done: 'one whole chorus with the band' }),
        improvise(28, 'modalStudy', 'Improvise with the Dorian scale and the minor pentatonic. Try moving between them: the pentatonic sounds open, Dorian adds colour with its 6th (B over D−7, C over E♭−7), the characteristic note of this week\'s scale exercise.', { bpm: 100 }),
        licks(28, 'Licks: Scale lines', 'The Lick', 'This is the most famous phrase in jazz, simply called "The Lick". It runs up the Dorian scale from the root (C D E♭ F over C−7), drops back to D, and turns down through B♭ to land on the root. Jazz musicians quote it so often that it has become a joke among them, which is a good reason to know it. It shows how a scale line becomes a phrase: a run, a leap back, and a turn onto a strong note.', 100),
        ear(28, 'progression', 'A final review of every progression of the screen, major and minor.', { level: '15' }),
      ] },
      { week: 29, steps: [
        voicings(29, 1, 'quartal', 'Quartal voicings, review', 'Play quartal voicings through endless progressions, at a faster tempo.', 100),
        improvise(29, 'modalStudy', 'Improvise two choruses. Take one motif up a half step when the bridge moves to E♭−7, and bring it back down afterwards.', { bpm: 110, done: 'the head, 2 choruses, the head' }),
        ear(29, 'dictation', 'Write 8 notes, a final review: try to write the whole melody at the first hearing.', { guesses: 8, alterations: 'any' }),
      ] },
    ],
  },
  {
    id: 'baroque', title: 'Baroque Improvisation',
    goal: 'Improvise preludes in the style of Bach: an opener, a march round the circle of fifths, a stretched cadence and an ending in one key; then journeys to the neighbouring keys; then two voices of your own in 3rds and 6ths.',
    source: "John Mortensen, The Pianist's Guide to Historic Improvisation (2020), ch. 2, the figuration prelude; Austin Gross, The Improvisation of Figuration Preludes and the Enduring Value of Bach Family Pedagogy (Journal of Music Theory Pedagogy 27, 2013); Kellian Camus, Improvise ton premier prélude, comme Bach; Michael Callahan, Improvising Motives (Integral 24, 2010), after Wiedeburg; Robert Gjerdingen, Music in the Galant Style (2007); ideas only",
    weekList: [
      { week: 'baroque1', steps: [
        prelude('baroque1', 'hands1', 'hands', 'prelude',
          'This unit leaves jazz for a while and goes back to where keyboard improvisation was first taught: the preludes of J. S. Bach. A figuration prelude is a chord progression with each chord broken in one constant pattern, and Bach\'s pupils learnt to make them up at the keyboard. You already know the most important progression.\n' +
          'This is the opener of Bach\'s Prelude in C major, the first page of the Well-Tempered Clavier (1722): four chords, one a bar, C, D−7/C, G7/B and C. Look closely: D−7 G7 C is the ii-V-I of Unit 3. Bach plays the ii over a C held in the bass and the V7 with its 3rd (B) in the bass, so that the bass hardly moves: C, C, B, C.\n' +
          'Play each chord as a block, struck on beat 1 and held for the whole bar. Your right hand plays three notes, as in the picture below: G C E, then A D F, then G D F, then G C E. Notice how little the hand moves: the top note goes E, F, F, E, and from one chord to the next only one or two fingers change key. The chords change, the hand keeps its shape: that is the secret of the whole style. The staff of the exercise writes only the top voice, the line heard above everything; the chord symbols tell you the rest.',
          { way: 'block', times: 4, done: '90% of the chords right, 4 times through, at 60 BPM' }),
        prelude('baroque1', 'hear', 'listen', 'prelude;texture=bach',
          'Press play and listen: this is the opener as Bach broke it. In each half bar the bass sounds first, then the three notes of the right hand go up twice in quick notes, sixteenths, and the pattern never changes from the first bar to the last. Listen twice. The first time, follow the top note: E, F, F, E. The second time, follow the bass: C, C, B, C. You will play this figuration yourself in week 3.',
          { way: 'hear', title: 'Hear the opener as Bach broke it', done: 'you can sing the top voice, E F F E, while it plays' }),
        prelude('baroque1', 'opener1', 'hands', 'prelude;texture=broken',
          'Now break the chords yourself, in the simplest figuration there is: your right hand plays its three notes up and back, low, middle, top, middle, in even eighth notes, twice in each bar. The staff shows every note of your right hand. Read it the first time through, then try to look away: it is the same shape in every bar, and only the notes you played in block chords move. Keep the eighth notes straight and even: Baroque music does not swing.',
          { way: 'read', bpm: 70 }),
        bach('baroque1', 'bach1', 'Prelude in C major, BWV 846 (bars 1–4)',
          'Now the real thing: the first four bars of Bach\'s Prelude in C major, exactly as he wrote them for the right hand. They are the opener you have just played, C, D−7/C, G7/B, C, in Bach\'s figure: in each half bar the right hand waits an eighth note (the left hand plays there), then goes up its three notes twice in sixteenths. Read the first bar, then follow the chord symbols: the hand only moves as it did in block chords. In Bach\'s score the left hand also plays the note above the bass, a sixteenth after it, and holds both (C and E, C and D, B and D, C and E): add it when the bass is easy.',
          { bpm: 50, times: 2 }),
        prelude('baroque1', 'improvise', 'improvise', 'prelude',
          'Make up your own figuration on the same four chords. Keep your right hand on its three notes and choose an order for them: top to bottom; low, top, middle; the two lower notes together, then the top one; whatever you like. Then keep that one pattern for all four bars: a constant figuration is what makes the music sound Baroque. When it is steady, try a second pattern. The app checks that each chord is complete with its bass as the lowest note, and that a key is played on every beat; the order of the notes is up to you.',
          { way: 'free', title: 'Your own figuration on the opener', done: 'every chord complete in two patterns of your own, at 60 BPM',
            selfCheck: ['I kept one pattern for all four bars', 'My left hand held the bass under the pattern', 'I played a second pattern of my own'] }),
        ear('baroque1', 'progression', 'Two cadences Bach\'s preludes use all the time: the ii-V-I of the opener (D−7 G7 C in C) and IV-V-I (F G7 C). Listen to the chord before the V: the ii is a minor chord on the second note of the scale; the IV is a major chord a fourth above the tonic, brighter and more open.', { level: '1.3' }),
      ] },
      { week: 'baroque2', steps: [
        prelude('baroque2', 'hands1', 'hands', 'prelude;key=9;mode=minor',
          'The opener in A minor: A−, Bø7/A, E7/G♯, A−. It is the minor ii-V-i of Unit 4 (Bø7 E7 A−) laid out as Bach lays it: the ii over a held A, the V7 with its 3rd, G♯, in the bass. Your right hand plays E A C, then F B D, then E B D, then E A C: the top voice goes C, D, D, C, the same shape as in C major. Listen to the G♯ in the bass: it is the leading note of A minor, half a step below the tonic, and it pulls up to A.',
          { way: 'block', times: 4, done: '90% of the chords right, 4 times through, at 60 BPM' }),
        prelude('baroque2', 'hands2', 'hands', 'prelude;section=pedal;move=fifthUp;keys=2',
          'Now keep the bass on the tonic for all four chords: C, D−7/C, G7/C, C. Your right hand plays as before, except over the G7: G B F, because the bass C no longer plays the B, so the right hand takes it. A bass note held while the chords change over it is called a pedal; organists hold it with their feet. The G7 over C rubs against the bass, and the rub makes the return to C sound like coming home: Bach begins and ends many preludes over a pedal. Play it in C, then a fifth higher, in G.',
          { way: 'block' }),
        prelude('baroque2', 'hands3', 'hands', 'prelude;move=fifthUp;keys=4',
          'Play the opener in C, G, D and A, a fifth higher each time, in block chords. In every key the shape is the same: find the first chord with its 3rd on top, then the top voice goes a step up, stays, and comes back. Read each new chord from its symbol rather than working it out from C. Mortensen asks his students to play the opener in all twenty-four keys: four today, a few more each time you come back to it.',
          { way: 'block' }),
        prelude('baroque2', 'opener2', 'hands', 'prelude;key=9;mode=minor;texture=broken',
          'The minor opener broken up and back: low, middle, top, middle, in even eighth notes. As in C major, read the first time through, then let your hands find the pattern on the new chords.',
          { way: 'read', bpm: 70 }),
        bach('baroque2', 'bach1', 'Prelude in C minor, BWV 999 (bars 1–16)',
          'Bach\'s Prelude in C minor, BWV 999, written for the lute: its first 16 bars. It begins with this week\'s opener over a pedal, C−, F−/C, G7/C, C−, each chord held for two bars over the C in the bass, then marches down to the key of G minor. In each bar the bass sounds on beat 1, the right hand plays its chord up and back in sixteenths, then repeats the lowest note twice as the bass moves. It is in 3/4: count three beats in each bar.',
          { bpm: 50 }),
        prelude('baroque2', 'improvise', 'improvise', 'prelude;section=pedal;key=9;mode=minor',
          'Make up a figuration on the opener over a pedal, in A minor: A−, Bø7/A, E7/A, A−, the bass on A all the way. With the bass held, the right hand carries all the movement: keep it constant, and listen to the E7 rubbing against the A before the tonic comes back. Play it through with one pattern, then with another.',
          { way: 'free', title: 'Your own figuration over a pedal, in A minor', done: 'every chord complete in two patterns of your own, at 60 BPM',
            selfCheck: ['I kept one pattern for all four bars', 'I heard the E7 rub against the held A', 'I played a second pattern of my own'] }),
        ear('baroque2', 'progression', 'The cadences so far with the minor ones: iv-V-i is the minor key\'s IV-V-I (D− E7 A− in A minor). Bach\'s minor preludes use the same cadences as his major ones, with the darker minor iv. Listen for the minor chord at the start and the major V7 before the end.', { level: '5' }),
      ] },
      { week: 'baroque3', steps: [
        prelude('baroque3', 'hands1', 'hands', 'prelude;section=march',
          'A march (in English also called a sequence) repeats one move again and again, a step lower each time. Bach\'s favourite is the one you know from jazz as the diatonic cycle: every chord of the key, each a fifth below the one before, Cmaj7 Fmaj7 Bø7 E−7 A−7 D−7 G7 C. Its last three chords are the ii-V-I.\n' +
          'Your left hand plays the roots: down a fifth, up a fourth, down a fifth, so that it stays in one place on the keyboard. Your right hand plays three notes and only moves by steps: the 7th of each chord falls a step to the 3rd of the next one, like the guide tones of Unit 3, and the other notes stay where they are or move a step. Play it slowly, with the picture below, until your hand finds each chord without looking.',
          { way: 'block' }),
        prelude('baroque3', 'hands2', 'hands', 'prelude;section=march;key=9;mode=minor',
          'The same march in A minor: A−7 D−7 G7 Cmaj7 Fmaj7 Bø7 E7 A−. It ends with the minor ii-V-i, and the G♯ only comes in the E7, when the march reaches the dominant. The voices move exactly as in C major: the 7th falls to the next 3rd.',
          { way: 'block' }),
        prelude('baroque3', 'hear', 'listen', 'prelude;section=march;texture=bach',
          'Listen to the march in Bach\'s figure, the figuration of his C major prelude: in each half bar the bass, then the three upper notes twice in sixteenths. Follow the bass as it falls a fifth and climbs a fourth, and hear how the pattern makes eight plain chords sound like a piece.',
          { way: 'hear', title: 'Hear the march in Bach\'s figure', done: 'you can hear each new chord come as the bass moves' }),
        prelude('baroque3', 'march1', 'hands', 'prelude;section=march;texture=bach',
          'Now Bach\'s own figuration, on the march. In each half bar your left hand strikes the bass on the beat (on beats 1 and 3), your right hand waits an eighth note, then plays its three notes up twice in sixteenth notes. Start slowly: at 50 BPM the sixteenths are about three notes a second. Read the first bar, then follow the chord symbols: the shape of the hand only moves as it did in block chords.',
          { way: 'read', bpm: 50 }),
        bach('baroque3', 'bach1', 'Prelude in C major, BWV 846 (bars 5–19)',
          'The middle of Bach\'s Prelude in C major. From bar 5 the music travels: A−/C, D7/C, G/B is a II-V-I to the key of G (the D7 brings the F♯), then the bass walks down, B, A, G, F, E, D, under chords that lead back to C, with the ii-V-I of C at the end (D−7, G7, C, bars 17 to 19). The figure never changes: the right hand waits an eighth, then plays its three notes up twice. Look ahead at each new chord symbol, and keep the sixteenths even.',
          { bpm: 50 }),
        prelude('baroque3', 'improvise', 'improvise', 'prelude;section=march;key=9;mode=minor',
          'Make up a figuration on the march in A minor, and keep it for all eight bars: a march is a good place for a constant pattern, because the pattern repeats as the chords repeat their move. Let your hand keep its shape from one chord to the next; when a chord feels far, go back to the block chords for a moment, then break them again.',
          { way: 'free', title: 'Your own figuration on the march, in A minor', done: 'every chord complete for the eight bars, at 60 BPM',
            selfCheck: ['I kept one pattern for the eight bars', 'My right hand moved by steps from chord to chord', 'I heard the minor ii-V-i at the end'] }),
        ear('baroque3', 'progression', 'vi-ii-V-I is the end of the march: A−7 D−7 G7 C in C, three steps round the circle of fifths. Today it comes with other progressions: listen for the bass falling in fifths, or climbing in fourths, towards the tonic.', { level: '3' }),
      ] },
      { week: 'baroque4', steps: [
        prelude('baroque4', 'hands1', 'hands', 'prelude;section=cadence',
          'The march brings you to a cadence, the ii-V-I that ends a part of the prelude. Bach stretches it, so that the arrival is felt: D−7, then C/G, the tonic over G in the bass, which here sounds like a dominant still held back, then G7sus with the C held over from C/G, then G7 as that C falls to B, and only then C. A note held over that then falls a step is a suspension, the "4-3" of the harmony books: listen to the rub, and to its release.\n' +
          'Your left hand plays D, then G for three bars, then C. It is the ii-V-I you know, with two chords added in the middle to make you wait.',
          { way: 'block' }),
        prelude('baroque4', 'hands2', 'hands', 'prelude;section=ending',
          'A prelude ends over a pedal, as it began: C, C7, F/C, G7/C, C, the bass on C all the way. Listen inside the chords for a line of four notes, B♭ in the C7, A in the F/C, B in the G7/C, and C at the end: it leans down, then climbs back to the tonic. Bach\'s preludes in C major and C minor both end like this. Hold the last chord and let it ring.',
          { way: 'block' }),
        prelude('baroque4', 'close1', 'hands', 'prelude;section=close;texture=neighbour',
          'The cadence and the ending in a new figuration: up and back with a neighbour note. Your right hand plays low, middle, top, then the note above the top, then top, middle, low, middle. The note above is not in the chord: it decorates the top note and comes straight back to it. That is a neighbour note, the first note outside the chord you have played in this unit. Let it be lighter than the chord notes around it.',
          { way: 'read', bpm: 60 }),
        bach('baroque4', 'bach1', 'Prelude in C major, BWV 846 (bars 20–35)',
          'The end of the Prelude in C major: this week\'s cadence and ending as Bach wrote them. From bar 24 the bass stays on G for eight bars, a dominant pedal, while the chords above it hold the arrival back (G7sus with its suspension, diminished chords that rub against the G). Then the bass moves to C for the ending over a tonic pedal, C7, F/C, G7/C, and the last two bars break the figure into a free run before the final chord. Play the run slowly: it is written out note by note.',
          { bpm: 50 }),
        prelude('baroque4', 'improvise', 'improvise', 'prelude;section=close;key=9;mode=minor',
          'Make up a figuration on the cadence and the ending in A minor: Bø7, A−/E, E7sus, E7, A−, then over a held A: A−, A7, D−/A, E7/A, and A major at the end. A piece in minor that ends on a major chord: the raised 3rd at the end is called a Picardy third, and Bach ends nearly all his minor preludes with one. You may use a neighbour note in your pattern, but keep the chord notes on the beats.',
          { way: 'free', title: 'Your own figuration on the cadence and the ending, in A minor', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I heard the suspension fall a step', 'I kept one pattern to the end', 'I let the last chord, A major, ring'] }),
        ear('baroque4', 'progression', 'The four cadences of this course\'s first weeks: ii-V-I, II-V-I, IV-V-I and I-IV-V. Every part of a prelude ends with a cadence, so knowing them by ear tells you where you are in a piece.', { level: '2' }),
      ] },
      { week: 'baroque5', steps: [
        prelude('baroque5', 'hands1', 'hands', 'prelude;section=prelude',
          'Put the parts together: the opener (4 bars), four links of the march (Fmaj7 Bø7 E−7 A−7), the stretched cadence and the ending, 17 bars in all. This is the plan of a short prelude, and Bach\'s son C. P. E. Bach taught the same one: begin over the tonic, travel, hold the dominant, end over the tonic. Play it in block chords until you can go from one part to the next without stopping: the joins are where your hand has to think.',
          { way: 'block' }),
        prelude('baroque5', 'prelude1', 'hands', 'prelude;section=prelude;texture=bach',
          'The whole prelude in Bach\'s figure, at the tempo of a calm performance. Your left hand strikes the bass on beats 1 and 3, your right hand plays its notes up twice in each half bar, and the last bar rolls the chord and holds it. Played like this, the 17 bars sound like a real prelude in the style of Bach.',
          { way: 'read', bpm: 60 }),
        bach('baroque5', 'bach1', 'Prelude in C major, BWV 846',
          'The whole Prelude in C major, the 35 bars you have learnt in three parts. Its plan is the plan of this week\'s prelude: an opener over the tonic, a journey and a falling bass, a long dominant pedal, an ending over the tonic. Play it through without stopping; if a bar is hard, loop it (Practice > Loop), then play the whole piece again.',
          { bpm: 60 }),
        prelude('baroque5', 'improvise', 'improvise', 'prelude;section=prelude;key=9;mode=minor',
          'Improvise the whole prelude in A minor, in figurations of your own. Choose one pattern for each part and change it only where a part begins, at the march, at the cadence and at the ending, the way Bach changes his texture only at a new section. Plan your patterns before you start, then play the 17 bars without stopping.',
          { way: 'free', title: 'Your own prelude in A minor', done: 'every chord complete for the 17 bars, at 60 BPM',
            selfCheck: ['I changed pattern only where a part began', 'I played the 17 bars without stopping', 'I ended on A major, the Picardy third'] }),
        prelude('baroque5', 'check', 'check', 'prelude;section=prelude;key=7',
          'Record yourself playing the prelude in G major, in a figuration of your own: the same plan, a new key. Listen back as a listener would, not as the player: does the pattern stay steady, does each part arrive somewhere, does the end sound like an end?',
          { way: 'free', record: true, title: 'Record your prelude in G major', done: 'every box ticked',
            selfCheck: ['I recorded the 17 bars without stopping', 'Each part kept one pattern', 'The bass was always my lowest note', 'I listened back and noted one thing to work on'] }),
        ear('baroque5', 'dictation', 'Write 6 notes. Listen for the steps and the leaps, as you listened for the voices of the prelude moving by step.', { guesses: 6 }),
      ] },
      { week: 'baroque6', steps: [
        prelude('baroque6', 'hands1', 'hands', 'prelude;section=toKey',
          'So far every prelude has stayed in its key. A real prelude travels: it visits other keys and comes home. The keys it visits are the neighbouring keys, the five whose scales differ from the home key\'s by one note at most. From C major they are G major (the dominant, one sharp), F major (the subdominant, one flat), A minor (the relative, no sharps or flats), and E minor and D minor, the relatives of G and F.\n' +
          'To reach a new key you need nothing new: its own ii-V-I. From C to G, play the opener, then A−7 D7 G, the ii-V-I of G (the D7 brings the F♯, the note of G major that C major does not have), then the opener again in G: G, A−7/G, D7/F♯, G. Camus\'s advice: always think from the key you are going to. Play it in block chords, and say the name of the new key aloud when you reach it.',
          { way: 'block' }),
        prelude('baroque6', 'hands2', 'hands', 'prelude;section=toKey;key=9;mode=minor;target=relative',
          'From A minor to its relative, C major: the opener in A minor, then D−7 G7 C, the ii-V-I of C, then the opener in C. The two keys share all their notes: the only change is that the G♯ of A minor becomes G again, in the G7. Listen to the light coming in as the music turns major.',
          { way: 'block' }),
        prelude('baroque6', 'toKey1', 'hands', 'prelude;section=toKey;target=subdominant;texture=broken',
          'From C to F, its subdominant, in broken chords up and back: the opener in C, then G−7 C7 F, the ii-V-I of F (the C7 brings the B♭, F major\'s new note), then the opener in F. The figuration stays the same all the way: only the chords move. Read it, then try it without looking, following the chord symbols.',
          { way: 'read', bpm: 70 }),
        bach('baroque6', 'bach1', 'Little Prelude in C major, BWV 939',
          'One of Bach\'s Five Little Preludes, written for his pupils: 16 bars that make this week\'s journey. It starts in C over a held C, moves through D7/F♯ (the chord that brings the F♯) to a long passage on G, the dominant key, with G7 taking the music home, and ends in C. The right hand plays broken chords in eighth notes, then a run of sixteenths in bar 14. Say the key aloud when the D7 comes.',
          { bpm: 60 }),
        prelude('baroque6', 'improvise', 'improvise', 'prelude;section=toKey;key=9;mode=minor;target=dominant',
          'Make up a figuration on a journey from A minor to E minor, its dominant: the opener in A minor, then F♯ø7 B7 E−, the minor ii-V-i of E minor, then the opener in E minor. Keep one pattern from the first bar to the last, so that the listener hears the journey in the harmony and nothing else changes.',
          { way: 'free', title: 'Your own figuration from A minor to E minor', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I kept one pattern for the whole journey', 'I could name the new key when it came', 'I heard the D♯ of B7, the leading note of E minor'] }),
        ear('baroque6', 'progression', 'ii-V-I and II-V-I: in II-V-I the ii is made a dominant 7th (D7 instead of D−7 in C), the secondary dominant of Unit 2. D7 is also the V7 of G: it is the chord that takes C major to its dominant key, the journey of this week\'s first step.', { level: '1.1' }),
      ] },
      { week: 'baroque7', steps: [
        prelude('baroque7', 'hands1', 'hands', 'prelude;section=toKey;key=9;mode=minor;target=dominant;path=march',
          'The ii-V-I is the quick way to a new key. The march is the scenic route: the chords fall in fifths, as in week 48, but from the first step they are the chords of the new key, and the march stops when it reaches the new V7. From A minor to E minor: the opener, then D7 Gmaj7 Cmaj7 F♯ø7 B7, and E− with its opener. The F♯ of E minor comes at once, in the D7: Camus\'s rule is to bring in the new key\'s note as soon as you can. The voices move by step as they did in the march.',
          { way: 'block' }),
        prelude('baroque7', 'hands2', 'hands', 'prelude;section=toKey;key=9;mode=minor;target=relativeSubdominant;path=march',
          'From A minor to F major by the march: the opener, then D−7 G−7 C7, and F. The B♭, F major\'s new note, comes in G−7, as early as it can. This is the example Camus plays: some journeys are long, others are only three chords.',
          { way: 'block' }),
        prelude('baroque7', 'hear', 'listen', 'prelude;section=toKey;key=9;mode=minor;target=subdominant;path=march;texture=bach',
          'Listen to the longest journey of all, from A minor to D minor by the march: from A, the march goes once round the circle, D−7 G−7 C7 Fmaj7 B♭maj7 Eø7 A7, before it lands on D−. Camus plays it to show that a path can be long; the shortcut would be A7 straight after the opener. Follow the bass falling in fifths.',
          { way: 'hear', title: 'Hear the long way from A minor to D minor', done: 'you can tell when the march reaches A7, the V7 of D minor' }),
        prelude('baroque7', 'toKey1', 'hands', 'prelude;section=toKey;target=relative;path=march;texture=bach',
          'From C major to A minor by the march, in Bach\'s figure: the opener in C, then Fmaj7 Bø7 E7 and A−, with its opener. The G♯ arrives with the E7, the V7 of A minor. As in week 48, the bass is struck on beats 1 and 3 and the right hand goes up twice in each half bar.',
          { way: 'read', bpm: 50 }),
        bach('baroque7', 'bach1', 'Prelude in C minor, BWV 999',
          'The whole Prelude in C minor, BWV 999, the longest journey of the unit: from C minor it marches to G minor (bar 13), then holds D in the bass for 16 bars, the dominant of G, under diminished chords that rub against it, and ends on G major: Bach leaves the piece on the dominant of the home key, as if it asked a question. Keep the figure steady and listen to the chords change over the held D.',
          { bpm: 55 }),
        prelude('baroque7', 'improvise', 'improvise', 'prelude;section=toKey;path=march',
          'Make up a figuration on the journey from C to G by the march, a long one: F♯ø7 B−7 E−7 A−7 D7, then G and its opener. When the path is long, a steady pattern is what holds it together: choose a simple one and do not change it.',
          { way: 'free', title: 'Your own figuration from C to G by the march', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I kept one pattern on the long march', 'I heard the F♯ come in the first chord of the march', 'I knew where I was when the D7 came'] }),
        ear('baroque7', 'progression', 'vi-ii-V-I is the end of every march: three falls of a fifth before the tonic. Listen for the bass falling in fifths, or climbing in fourths, and count the steps to the tonic.', { level: '3' }),
      ] },
      { week: 'baroque8', steps: [
        prelude('baroque8', 'hands1', 'hands', 'prelude;section=falling',
          'Two more sequences, each a step of the bass repeated. The first is the falling bass: C, G/B, A−, E−/G, F, C/E, then D−7 G7 C. The bass walks down the scale, C B A G F E D, and the chords alternate between root position and the 3rd in the bass. Pachelbel built his Canon on it; Gjerdingen calls its first half the Romanesca, and it opens countless Baroque pieces. It ends, as always, with a ii-V-I.',
          { way: 'block' }),
        prelude('baroque8', 'hands2', 'hands', 'prelude;section=rising',
          'The second climbs: C, C7/E, F, D7/F♯, G, G7, C. Each chord is preceded by its own dominant 7th, with its 3rd in the bass: the secondary dominants of Unit 2. The bass rises C, E, F, F♯, G, by half steps where it can. The 18th-century teacher Riepel called this sequence the Monte, the mountain, because it climbs.',
          { way: 'block' }),
        prelude('baroque8', 'falling1', 'hands', 'prelude;section=falling;key=9;mode=minor;texture=neighbour',
          'The falling bass in A minor, with the neighbour-note figuration: A−, E/G♯, F, C/E, D−, A−/C, Bø7, E7, A−. In minor the falling bass sounds like a lament. Keep the neighbour note light, as in week 49.',
          { way: 'read', bpm: 60 }),
        bach('baroque8', 'bach1', 'Little Prelude in C major, BWV 939',
          'The Little Prelude again, faster, as a piece for an audience: 72 BPM is close to a calm performance. Before you play, find the three places where the harmony moves to a new key (D7/F♯ in bar 5, the G passage from bar 9, C again in bar 13) and listen for them as you play.',
          { bpm: 72, title: 'Little Prelude in C major, BWV 939, at tempo' }),
        prelude('baroque8', 'improvise', 'improvise', 'prelude;section=rising',
          'Make up a figuration on the rising sequence, the Monte. Listen to the tension growing as the bass climbs, and let your pattern climb with it: the same shape, a step higher each time.',
          { way: 'free', title: 'Your own figuration on the rising sequence', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I kept one pattern for the whole sequence', 'I heard each dominant 7th lead to the next chord', 'My left hand climbed by half steps'] }),
        ear('baroque8', 'progression', 'I-V-vi-IV and its family: the first chords of the falling bass, as pop songs use them. Listen for the bass going down by step from the tonic.', { level: '6.3' }),
      ] },
      { week: 'baroque9', steps: [
        prelude('baroque9', 'hands1', 'hands', 'prelude;section=route',
          'Now a longer prelude, built the way Camus builds his: the opener at home, then a path to each neighbouring key and the opener there, and at the end the stretched cadence and the ending at home. From C major the journey goes to G, A minor, F and D minor, each reached by its ii-V-I, and comes home from D minor, whose chord is the ii of C: 37 bars. Play it in block chords, slowly, saying the name of each key as you reach it. You now have a map: you know where you are, where you go next, and how to get there.',
          { way: 'block' }),
        prelude('baroque9', 'route1', 'hands', 'prelude;section=route;key=9;mode=minor;texture=broken',
          'The journey Camus plays in his video, from A minor: to C major, E minor, D minor, F major, and home to A minor, in broken chords up and back. The pattern never changes; only the keys do. Read it, then play it again looking at the chord symbols only.',
          { way: 'read', bpm: 60 }),
        bach('baroque9', 'bach1', 'Prelude in C major, BWV 846',
          'The Prelude in C major at a performing tempo. After the journeys of the last weeks, listen to it as a route round the keys: C, a visit to G, back through a falling bass, the long wait on G, home to C. Play it through without stopping.',
          { bpm: 72, title: 'Prelude in C major, BWV 846, at tempo' }),
        prelude('baroque9', 'improvise', 'improvise', 'prelude;section=route;path=march',
          'Improvise the journey round the keys of C major by the march, in figurations of your own. Change your pattern each time a new key arrives with its opener, and keep it until the next one: each key then has a colour of its own.',
          { way: 'free', title: 'Your own journey round the neighbouring keys of C', done: 'every chord complete to the last bar, at 60 BPM',
            selfCheck: ['I changed pattern at each new key and kept it until the next', 'I could name each key as it came', 'I played to the end without stopping'] }),
        prelude('baroque9', 'check', 'check', 'prelude;section=route;key=2;mode=minor',
          'Record your own journey round the neighbouring keys of D minor: F major, A minor, G minor, B♭ major, and home. Listen back: does each new key arrive clearly, with its opener? Does the end sound like coming home?',
          { way: 'free', record: true, title: 'Record a journey from D minor', done: 'every box ticked',
            selfCheck: ['I recorded the whole journey without stopping', 'Each key arrived clearly with its opener', 'The ending sounded like coming home', 'I listened back and noted one thing to work on'] }),
        ear('baroque9', 'progression', 'A review of the progressions so far: the cadences, the turnarounds and the pop progressions. Answer quickly, then check.', { level: '7' }),
      ] },
      { week: 'baroque10', steps: [
        prelude('baroque10', 'hands1', 'hands', 'prelude;section=iiVI;key=2;mode=minor;texture=swap',
          'Instead of breaking the chords in a fixed pattern, your right hand now plays two voices that move: this is how Camus leads from figurations to counterpoint. On each chord of D−, Eø7, A7, D− take two of its notes a 3rd apart and play them together on beat 1; on beat 3 play the same two notes as a 6th, the upper one moved below the lower one. A 3rd turned upside down is a 6th, and both are the sweetest intervals two voices can make.\n' +
          'The staff writes your upper voice; the picture below shows both. The app judges the upper voice, and your other notes are welcome as long as they belong to the chord.',
          { way: 'read', title: 'Two voices in D minor: a 3rd, then a 6th', times: 4, done: '90% of the upper voice right, 4 times through, at 60 BPM' }),
        prelude('baroque10', 'hands2', 'hands', 'prelude;section=iiVI;texture=swap',
          'The same in C major, over C, D−7, G7, C: a 3rd on beat 1, the same notes as a 6th on beat 3. Listen to the upper voice: it moves by steps and small leaps, already a melody, while the lower voice answers it.',
          { way: 'read', title: 'Two voices in C major: a 3rd, then a 6th', times: 4, done: '90% of the upper voice right, 4 times through, at 60 BPM' }),
        prelude('baroque10', 'passing1', 'hands', 'prelude;section=iiVI;key=2;mode=minor;texture=passing',
          'Now fill the gap: between the two notes of the upper voice, a 3rd apart, play the note of the scale in between, a passing note. The upper voice goes down the scale (on D−: F, E, D), while the lower voice holds. The passing note is not in the chord: it passes, on a weak beat, from one chord note to another.',
          { way: 'read', title: 'Two voices in D minor with passing notes', times: 4, done: '90% of the upper voice right, 4 times through, at 60 BPM' }),
        prelude('baroque10', 'four1', 'hands', 'prelude;section=march;key=2;mode=minor;texture=four',
          'Four notes to each chord, on the march in D minor: the 3rd\'s upper note, the passing note, the lower note, and a fourth note a step from the next chord\'s first note, aiming at it. Think the way Wiedeburg taught in Bach\'s time: not "what do I play now?" but "which note do I go to next?"; the fourth note always leads somewhere.',
          { way: 'read', title: 'Two voices on the march, four notes to each chord', done: '90% of the upper voice right at 60 BPM' }),
        bach('baroque10', 'bach1', 'Minuet in G, BWV Anh. 114 (bars 1–16)',
          'Two voices in a real piece: the famous Minuet in G from the notebook Bach kept for his wife Anna Magdalena (it is now thought to be by his friend Christian Petzold). The right hand sings the tune; in the score the left hand answers with a bass line of its own, and the two voices move mostly in contrary motion and in 3rds, 6ths and 10ths, as this week\'s voices do. A minuet is a dance in 3/4: feel one strong beat in each bar.',
          { bpm: 90 }),
        prelude('baroque10', 'improvise', 'improvise', 'prelude;section=iiVI;key=2;mode=minor',
          'Improvise two voices of your own over D−, Eø7, A7, D− while your left hand plays the bass. Start with a 3rd on each chord, turn it into a 6th, add passing notes between, and aim at the next chord\'s note. Free Improvisation writes every key on the sheet and colours it: the chord\'s notes on the beats, passing notes between them.',
          { way: 'voices', title: 'Your own two voices in D minor', times: 4, done: 'four times through without stopping',
            selfCheck: ['My two voices played 3rds and 6ths on the beats', 'I put passing notes between the chord notes', 'Each phrase aimed at the next chord'] }),
        ear('baroque10', 'dictation', 'Write 6 notes. Listen for the steps and the 3rds: a melody of two voices is made of them.', { guesses: 6 }),
      ] },
      { week: 'baroque11', steps: [
        prelude('baroque11', 'hands1', 'hands', 'prelude;section=pivot;key=2;mode=minor;texture=swap',
          'Two voices that travel, the plan of Camus\'s second video. In D minor: D−, Eø7, A7, D−; then the D− is heard as the iv of A minor, and Bø7 E7 A− take you there (the chord the two keys share is the pivot); then the march brings you home: D−7 G−7 C7 Fmaj7 B♭maj7 Eø7 A7 D−. A 3rd and a 6th on every chord, as last week.',
          { way: 'read', title: 'Two voices to A minor and back, a 3rd then a 6th', done: '90% of the upper voice right at 60 BPM' }),
        prelude('baroque11', 'pivot1', 'hands', 'prelude;section=pivot;key=2;mode=minor;texture=four',
          'The same journey with four notes to each chord, the last one aiming at the next chord. It is a long line, 15 bars: think of it as a melody, with its rise and fall, rather than as chords.',
          { way: 'read', title: 'Two voices to A minor and back, four notes to each chord', done: '90% of the upper voice right at 60 BPM' }),
        bach('baroque11', 'bach1', 'Minuet in G, BWV Anh. 114',
          'The whole Minuet in G: its second part (bars 17 to 32) moves to D major, the dominant key, with the A7 that brings the C♯, and comes back to G for the end, the journey of Part B in a dance. Play both parts through without stopping; when it is easy, play the bass line of the score with your left hand instead of the single bass note.',
          { bpm: 100 }),
        prelude('baroque11', 'improvise', 'improvise', 'prelude;section=pivot;key=2;mode=minor',
          'Improvise two voices over the same journey, to A minor and back by the march. Start simply, a 3rd and a 6th on each chord; when that flows, add passing notes, then lines that aim at the next chord.',
          { way: 'voices', title: 'Your own two voices to A minor and back', done: 'the journey twice without stopping',
            selfCheck: ['I heard the D− become the iv of A minor', 'My two voices kept to 3rds and 6ths on the beats', 'I aimed my lines at the next chord'] }),
        prelude('baroque11', 'improvise2', 'improvise', 'prelude;section=route',
          'Your own prelude, the two ways together: improvise the journey round the neighbouring keys of C, in two voices this time. Play the openers as block chords or a figuration, and the paths between the keys in two voices, as Bach mixes textures from one section to the next.',
          { way: 'voices', title: 'Your own prelude in two voices round the keys of C', done: 'the whole journey without stopping',
            selfCheck: ['I played the openers in chords and the paths in two voices', 'I knew which key I was in at every moment', 'I came home with the stretched cadence and the ending'] }),
        prelude('baroque11', 'check', 'check', 'prelude;section=pivot',
          'Record a prelude of your own in C major in two voices: to G, the dominant key, and back by the march. Then listen as a listener would: does each voice sing? Do they move against each other rather than together?',
          { way: 'voices', title: 'Record a two-voice prelude in C', done: 'every box ticked',
            selfCheck: ['I recorded it without stopping', 'My voices moved by steps and small leaps', 'The 3rds and 6ths sounded on the beats', 'I listened back and noted one thing to work on'] }),
        ear('baroque11', 'progression', 'A last review of every progression of the screen, major and minor: the end of Unit 10.', { level: '15' }),
      ] },
    ],
  },
  {
    id: 'review', title: 'Review',
    goal: "Each unit's last song in a key not used yet, 10 to 20 BPM faster, then a recording of a blues and of a standard.",
    source: "As in Kelly and Rasmussen's module projects",
    weekList: [
      { week: 30, steps: [
        ...song(30, 'avalon', 3, { key: Bb, bpm: 100, done: 'in B♭ at 100 BPM' }).slice(1),
        ...song(30, 'tinRoof', 3, { key: F, bpm: 100, done: 'in F at 100 BPM' }).slice(1),
        ...song(30, 'honeysuckle', 3, { key: C, bpm: 110, done: 'in C at 110 BPM' }).slice(1),
        ...song(30, 'gotRhythm', 3, { key: Eb, bpm: 120, done: 'in E♭ at 120 BPM' }).slice(1),
        ...song(30, 'embraceable', 3, { key: F, bpm: 70, done: 'in F at 70 BPM' }).slice(1),
        ...song(30, 'modalStudy', 3, { key: G, bpm: 120, done: 'a fourth higher at 120 BPM' }).slice(1),
        selfCheck(30, 'Record a blues and a standard', 'Record a blues and a standard, each with the head, a chorus of comping, a solo and the head again. Then start again at Unit 1, faster: the program is a loop, not a ladder, and every time round the same songs teach you something new.',
          ['I recorded a blues', 'I recorded a standard', 'I kept the form', 'I listened back and noted one thing to work on']),
      ] },
    ],
  },
]

/**
 * The units numbered in order (the review apart), with their weeks numbered from 1 and each unit's
 * range of weeks ("Weeks 5 to 10").
 */
function numberWeeks(units: WrittenUnit[]): LessonUnit[] {
  let next = 1
  let unitNumber = 0
  return units.map((unit) => {
    const weekList = unit.weekList.map((week) => ({ week: next++, steps: week.steps }))
    const first = weekList[0].week
    const last = weekList[weekList.length - 1].week
    return { ...unit, number: unit.id === 'review' ? 0 : ++unitNumber, weeks: first === last ? `Week ${first}` : `Weeks ${first} to ${last}`, weekList }
  })
}

export const PROGRAM: LessonUnit[] = numberWeeks(UNITS)

/** Every step of the program, in order. */
export const ALL_STEPS: LessonStep[] = PROGRAM.flatMap((unit) => unit.weekList.flatMap((week) => week.steps))

/** A unit's name as shown: "Unit 4" by its id (the review: "Review"). */
export function unitName(id: string): string {
  const unit = PROGRAM.find((u) => u.id === id)
  return !unit ? id : unit.number ? `Unit ${unit.number}` : unit.title
}

/** The unit and week a step is in (none for a step not in the program). */
export function placeOf(step: LessonStep): { unit: LessonUnit; week: number } | null {
  for (const unit of PROGRAM) for (const week of unit.weekList) if (week.steps.includes(step)) return { unit, week: week.week }
  return null
}
