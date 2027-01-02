# Lessons

The **Lessons** tab (main menu; the home screen also offers today's lesson) is a
61-week jazz piano program. It takes about a year at 20 to 30 minutes a day, 5
days a week, and it's meant for a pianist who reads music and has a MIDI
keyboard. The program is in `studio/src/lessons/program.ts`; this page
says what it holds, how the screens are set up from it, and where it comes
from.

- [The program](#the-program)
- [How the explanations are structured](#how-the-explanations-are-structured)
- [How a song is learnt](#how-a-song-is-learnt)
- [Practice that comes back](#practice-that-comes-back)
- [Time and the order of ideas](#time-and-the-order-of-ideas)
- [Scales](#scales)
- [Substitution weeks](#substitution-weeks)
- [Minor, altered and minor blues](#minor-altered-and-minor-blues)
- [Intros and endings](#intros-and-endings)
- [Building a solo](#building-a-solo)
- [Baroque improvisation (Unit 11)](#baroque-improvisation-unit-11)
- [Steps and their links](#steps-and-their-links)
- [Progress](#progress)
- [Songs](#songs)
- [Sources](#sources)

## The program

Nine jazz units, a review (Unit 10) and Baroque improvisation (Unit 11), each
jazz unit bringing 1 to 3 songs and most songs one new left-hand pattern; Unit 11
improvises preludes in the style of Bach on the ii-V-I. Every week has the four parts of a session. **Hands
together** (6 to 8 minutes), **the song** (10 to 12), **improvising** (4 to 6)
and **ear training** (2 to 4).

| Unit | Weeks | Theme | Songs |
|---|---|---|---|
| 1 | 1 to 5 | Time, chords and the first song | Avalon (in F, then C); week 5: adding the ii |
| 2 | 6 to 12 | The 12-bar blues | Study Blues, Tin Roof Blues; week 12: the secondary dominant |
| 3 | 13 to 19 | The ii-V-I | Oh Lady Be Good, Honeysuckle Rose; week 19: the tritone substitution |
| 4 | 20 to 25 | The minor ii-V-i | Love Me or Leave Me (six weeks: one new scale a week, the guide tones in six keys before all twelve) |
| 5 | 26 to 32 | Song form and Rhythm Changes | Just You, Just Me; I Got Rhythm; What Is This Thing Called Love?; week 32: the passing diminished chord |
| 6 | 33 to 36 | Altered dominants | What Is This Thing Called Love? and Love Me or Leave Me, their dominants with the ♭9 (and ♭13) |
| 7 | 37 to 40 | The minor blues | Minor Study Blues, Black and Tan Fantasy |
| 8 | 41 to 44 | Ballad and bossa | Embraceable You, 'S Wonderful, Tea for Two |
| 9 | 45 to 47 | Modal playing | Modal Study |
| 10 | 48 to 50 | Review | a song of every jazz unit in a new key, faster; a recording of a blues and a standard, compared with the earlier ones; a standard you have never played, learnt on your own |
| 11 | 51 to 61 | Baroque Improvisation | figuration preludes: the opener, the march in fifths, the stretched cadence, the ending, a whole prelude; journeys to the neighbouring keys, the falling bass and the Monte; two voices in 3rds and 6ths; Bach's own pieces as the songs: the Prelude in C major BWV 846, the Prelude in C minor BWV 999, the Little Prelude BWV 939, the Minuet in G ([below](#baroque-improvisation-unit-11)) |

The units and weeks are numbered from the program (`numberWeeks`; `unitName`
gives "Unit 5" from a unit's id). A step's id keeps the week it was first
written in (`w23-embraceable2`, now in week 41), and a unit keeps its id
(`u4` is now Unit 5), so the progress kept on the device stays when weeks are
added; the weeks added later have ids of their own (`sub1-...` to `sub4-...`,
`minor1-...`, `alt1-...`, `mblues1-...`, `review1-...`). A step moved to
another week keeps the progress of the step whose id it takes.

Nothing is locked. Any step can be opened at any time. Each step ends with a
concrete target ("90% right at 80 BPM") rather than "until you know it". On the
page, units start closed; an open unit shows one week at a time, with a tab for
each week. The units opened and the weeks shown are kept for the visit, so going
back from a step's screen finds the page as it was.

## How the explanations are structured

Each open unit now starts with a short introduction connecting the skill already
learnt to the new musical problem. Its goal names the performance to work toward;
the **What to remember** recap below the week's steps identifies the ideas to
carry into the next unit. The recap is available before completion as a guide,
not as another task. Unit 11 explains the transfer from jazz skills (bass,
cadence and voice leading) to Baroque figuration while treating the styles as
different musical languages. The first step page of a unit repeats its
introduction; the last step page shows its recap, including for learners who
arrive through Today's lesson.

A step's **What to do** is a short numbered list of actions, one per line, in
the order they are done; the explanations belong to its theory, shown before
it. A brief musical reason stays under **Why**, with its measurable **Done
when** target. The pattern a song's listening step makes you hear is explained
once, in its theory card and its picture; the list only says what to listen to
and what to do with it.
Scale maps present pentatonics as useful starting sounds, then name where a
particular chord needs a chord-tone target or resolution. In particular,
the bluesy minor 3rd can rub against a dominant chord's major 3rd; that sound
is a choice to hear and shape, not a guarantee that every note fits every chord.

This sequence follows Kelly, Rasmussen and Roberts's
[introduction](https://open.maricopa.edu/exploringjazzimprovisationbook1ed2/front-matter/introduction/)
to *A Guide to Exploring Jazz Improvisation* (earlier ideas carried into later
modules and concrete goals), [Open Music Theory's ii-V-I voice leading](https://viva.pressbooks.pub/openmusictheory/chapter/ii-v-i/),
and the focus on essential chord tones in [Siskind's sample chapter](https://jeremysiskind.com/wp-content/uploads/2022/12/Chapter-B-1.pdf).
Mortensen's [introduction](https://api.pageplace.de/preview/DT0400.9780190920418_A39482766/preview-9780190920418_A39482766.pdf)
starts historical improvisation with the accessible figuration prelude.
The app's descriptions are written for its own lessons and do not reproduce
the books' prose or examples.

## How a song is learnt

Each song goes through the same stages, the right hand on the melody in Lead
Sheet Sightreading, the band's piano muted so the left hand is heard:

1. **Bass.** The root of each chord (Scoring > Left hand, Bass note only).
2. **Chords.** The whole chord on every beat (Whole chord on each beat).
3. **Pattern.** The song's left-hand pattern, first heard from the band's piano
   (a Listen step), then played in its rhythm (The piano pattern's rhythm).
4. **Improvise.** Free Improvisation over the song, the left hand keeping its
   pattern.

| Song | Left-hand pattern | Piano pattern id |
|---|---|---|
| Avalon | the root with an open 5th above it, on beats 1 and 3 (Siskind) | `open_fifths` |
| Study Blues | Charleston: the chord on 1 and on the "and" of 2 | `charleston` |
| Tin Roof Blues, I Got Rhythm | walking bass | `walking_bass` |
| Oh Lady Be Good | Type A shells: the root, the 3rd under the 7th from C3; long on 1, short on 3 (Siskind) | `type_a_shells` |
| Honeysuckle Rose | ragtime bass: the root and the 5th on 1 and 3, the chord on 2 and 4 (Winn) | `ragtime_bass` |
| Just You, Just Me | Type A shells in the Charleston rhythm: the whole shell on 1, the 3rd and 7th on the "and" of 2 (Siskind) | `type_a_charleston` |
| What Is This Thing Called Love? | rootless voicings in the Charleston rhythm, the 3rd or the 7th at the bottom, whichever moves least (Levine) | `rootless_charleston` |
| Love Me or Leave Me (Unit 4) | Type A shells; over the ø7, the root, 3rd and ♭5 (Siskind) | `type_a_shells` |
| Love Me or Leave Me (Unit 6), Minor Study Blues | rootless voicings in the Charleston rhythm, the dominants with the ♭9 and ♭13 written or played by the band | `rootless_charleston` |
| Black and Tan Fantasy | walking bass | `walking_bass` |
| Embraceable You | rootless voicings held for two beats (Levine) | `rootless_held` (Ballad) |
| 'S Wonderful, Tea for Two | bossa bass | `bossa_bass` (Bossa Nova) |
| Modal Study | fourth chords: three notes in 4ths from the 9th, held (Levine) | `fourths_from_ninth` |

The patterns are in `left_hand_patterns.py` (the Lessons tab entries), so they
are in the Piano pattern menu of the other screens too, under every style they
suit. They follow three books. Jeremy Siskind, *Playing Solo Jazz Piano* (2022)
for the bass notes and the Type A shells (the 3rd under the 7th, between C3
and G4); Mark Levine, *The Jazz Piano Book* (1989) for the rootless left-hand
voicings (chapter 7, four notes, the 3rd or the 7th at the bottom; chapter 8:
the ♭9, ♯9 and ♭13 of a dominant written in its symbol take the place of the
9th and 13th, as in the band's comping, one shared voicing table) and the
fourth chords; and Edward R. Winn, *How to Play Ragtime* (1913, public domain)
for the bass note and chord alternation, here with single bass notes instead of
octaves.

## Practice that comes back

Following an outside review of the program, the course leads each drill back to
music and brings songs back after a while:

- **One new demand at a time.** The first weeks change one thing at once. The
  first scale is played slowly (60 BPM), each hand alone first, with the
  fingering of each key for both hands; Avalon stays at 70 BPM while its left
  hand goes from the bass to chords and to its pattern, and when it moves to C
  the tempo goes back to one already played. The first improvising uses one
  note per chord and plays with rhythm; the triad comes the week the triads are
  drilled. The minor ii-V-i unit has six weeks. One new scale a week, the guide
  tones in six keys before all twelve.
- **Drills lead to the song.** Every hands-together drill of the jazz units
  ends with a line "In the song:", saying where in the week's song it is used
  (the bars to loop with Practice > Loop, or the chords to find). The guide
  tones of Study Blues' bars 9 to 12, the E7 of Love Me or Leave Me for
  Phrygian dominant, the bridge of Modal Study for E♭ Dorian (`IN_THE_SONG` in
  `program.ts`, by step id). The bar numbers are those of the sheet, where a
  pickup counts as bar 1.
- **If you get stuck.** Each song stage has a short list of common
  difficulties and what to try (`stuck`). Losing the pulse, a note not found in
  time (Wait in Practice), a hand stopping at a change (a loop of the two bars),
  the pattern falling apart when the melody comes in.
- **Reviews.** About every few weeks a step brings back an earlier song. From
  memory before opening the sheet (Avalon, Love Me or Leave Me, I Got Rhythm),
  in a key not played yet (Study Blues in G, Oh Lady Be Good in F, Honeysuckle
  Rose in B♭, Tin Roof Blues in F, What Is This Thing Called Love? in F), or
  from another part of its form; Unit 5 has a step that starts from the bridge
  and from the last A, and recovers after a mistake without stopping.
- **Recordings kept and compared.** A step that asks for a recording (Avalon
  at the end of Unit 1, a blues in Unit 2, the minor blues, the review, the
  standard of your own, the Baroque preludes) lists the takes made with the
  **Rec** button of its screen, those of its song first, and keeps the one
  chosen as the step's own (`kept` in the lesson progress). A later step that
  compares (the blues with Avalon, the minor blues with the blues, the review
  with all three, a second take of the standard with the first) sets the kept
  takes side by side with **Listen**, or says which step has none kept yet,
  with a button to open it (`LessonRecordings.tsx`).
- **The review (Unit 10)** comes back to a song of every jazz unit in a new
  key, a little faster, then ends with a standard you have never played. Map
  its form and cadences by ear, learn it with a left hand of your choice,
  record a performance, and a second take the next day to compare.

## Time and the order of ideas

The course follows the order most jazz piano methods agree on rhythm and
swing feel first, then triads and 7th chords, the harmonized major scale and the ii-V-I, shells
before rootless voicings, the blues, then the minor key, song forms, ballad and bossa, and modal
playing; everything is played in songs and in several keys, with feedback from the MIDI keyboard.
Swing is taught from week 1. Notes on 2 and 4 with the band's hi-hat (Exercises Sightreading's
rhythm figure **quarter notes on 2 and 4**), then on the off-beats, then in groups of three
eighth notes that start anywhere in the bar (week 4). Each song's first step names a classic
recording to listen to (`listen` in `program.ts`), and the first song step has a card of the
words of jazz (lead sheet, changes, form, chorus, head, comping, swing).

A test checks this order (`studio/tests/lessonOrder.test.ts`). It walks the
program step by step and reads what each step teaches and uses
(`studio/src/lessons/concepts.ts`). A drill teaches the chords of the exercise it
builds, or a voicing in Chord Sightreading. A listen step teaches the pattern and
the substitutions it lets you hear. A song step that plays chords uses the song's
chords, and at stage 3 its pattern and the voicing the pattern is made of. It
fails when a step uses something no earlier step taught. A few gaps are known
and listed in the test with the reason. Avalon's whole chords in week 2 come
before the 7th chords are drilled in week 3, and the augmented and sus chords of
a few songs are never drilled.

## Scales

Each unit brings one new scale idea and keeps the earlier ones:

| Unit | New idea |
|---|---|
| 1 | the major scale; the chord's own notes on beat 1, the major pentatonic as a starting sound, with chord tones at changes |
| 2 | Mixolydian, the dominant 7th arpeggio filled in, for every chord of a blues; the key's minor pentatonic, then the blues scale (the pentatonic and its blue note) over the whole blues |
| 3 | the major scale harmonized (its seven 7th chords, I to viiø), so a ii-V-I is three chords of one key: Dorian, Mixolydian and major share the notes of the I's major scale; guide tones |
| 4 | the natural minor (Aeolian) with its 7th raised, the harmonic minor; the minor ii-V-i from it: Locrian ♮2 over the ø7, Mixolydian ♭9 ♭13 over the V7; the ♭9 falling to the 5th of the i |
| 5 | a V7 going to a minor chord takes Mixolydian ♭9 ♭13; the bebop dominant scale over a V7 going to major |
| 6 | the altered dominant: half-whole over a 7♭9 going to major, the altered scale, the ♭9 and ♭13 resolved by a half step |
| 7 | the minor blues: a shared pentatonic or blues sound, with chord tones at changes; Dorian over i−7 and iv−7 |
| 8 | a pentatonic on each chord's root (minor over a minor chord), long notes and space |
| 9 | Aeolian and Dorian compared: one note apart, the 6th, the characteristic note of a mode; Dorian over long minor chords; the minor pentatonic a 5th up |

Each lesson song has a **scale map** (`studio/src/lessons/scaleMaps.ts`). Its
parts (bars), and for each part the scales to try, over which chords, and why,
in a few words. The map is shown on the song's improvising steps (the **Scale
ideas for this song** button, named in the key the step plays) and under the
sheet of Free Improvisation, following the part being played; a tap on a
chord there opens the chord helper, with the scales of that chord. Where the song
moves to another key that its chart does not mark, the map lists the passage
(`keys`), so the green notes of Free Improvisation take the scales of that key.
A part's bar numbers are those of the sheet, where a pickup counts as bar 1.
The idea order follows Kelly and Rasmussen (major, Dorian and Mixolydian first,
chord tones as the best notes, the blues scale with the blues).

## Steps and their links

Each step says what to do, why, how long and when it is done. Its **Start**
button opens a screen set up for it. The settings ride in the address
(`studio/src/lessons/lessonLink.ts`), e.g.
`/sightreading/lead-sheets?song=Avalon&bpm=70&check=both&leftHand=bass&mute=comp`,
and the screen applies those it knows when it opens, for that visit only. The
screen's own settings (Scoring, the lick playlists, the voicing) are left as
they were, unless you change one on the screen:

| Setting | Screens | What it does |
|---|---|---|
| `song` | Lead Sheet and Exercises Sightreading, Free Improvisation | opens the matching song or exercise; bundled course charts take precedence over saved charts with the same title |
| `exercise` | Exercises Sightreading, Free Improvisation | the settings of the exercise the step builds (`exercise=arpeggio;chord=dom7;notes=1-3-5-7`, [the builder](EXERCISES.md#the-exercise-builder)), locked for the step; `song` is its title. Free Improvisation plays its chords alone (the Baroque two-voice steps) |
| `key`, `bpm`, `style`, `pattern` | the same | the band for that song |
| `check`, `leftHand` | Lead Sheet and Exercises Sightreading | Scoring > Check and Left hand |
| `subs` | Lead Sheet and Exercises Sightreading, Free Improvisation | the chord substitutions the band plays, every chorus (`subs=addII`) |
| `frame` | Lead Sheet Sightreading | bars added before and after the head for an intro and an ending (`frame=avalon`, [Intros and endings](#intros-and-endings)) |
| `mute` | every screen with a band | parts muted in the Mixer at first |
| `playlist`, `infinite` | Lick Sightreading | the lick playlist; an endless line (`song`: the lick it opens on) |
| `guesses`, `alterations` | Melodic Dictation | how many notes to write in each melody, and whether notes outside the key may come |
| `level` | Name the progression | the level its questions come from (`exercises/nameProgression.ts` LEVELS), chosen so that the step's words name the progressions it plays; the screen's own level is not changed |
| `voicing`, `infinite` | Chord Sightreading | the voicing drill; an endless line |
| `step`, `goal` (with `bpm`, `timing`) | Lead Sheet, Exercises, Lick and Chord Sightreading, Name the progression, Melodic Dictation | the step to tick, and its target |

A step's address ends with `from=lessons` and carries the step's id (`step`,
also for steps without a target). The back button, the screen's title and the
"Target reached" line lead back to the step's page (`/lessons/step?id=...`),
not to the screen's menu; the page leads back to the Lessons tab, which opens
at that step again.

Hands-together steps use Scoring > Check > **Melody, hands together**; voicing
steps use Chord Sightreading's **Voicing** menu ([EXERCISES.md](EXERCISES.md)).
Steps the app cannot score (recording yourself) have a short **self-check** to
tick. Chord symbols in the titles and texts are written for reading (Cmaj7,
C−7, Cø7, ♭9) by `music/chordText.ts`; the links keep the song names the
screens look for. A hands-together step names its exercise by its settings
(`hands(week, n, 'scale;scale=Dorian', ...)` in `program.ts`). Its title is made
from them, and the screen builds the exercise.

## Progress

The screen draws the program as a **path**. Each unit is a card with its number
(a trophy once complete), its progress, and a row of week circles. Done (a
tick, in the second accent colour), the week of the next step (larger, in the
accent colour, a play sign), started (a ring), or to come (its number).
Clicking a circle opens the unit at that week; the week's steps are cards with
an icon and a colour for each kind (hands together, the song, improvising, ear,
self-check), a title and one sentence (the first of what to do), **Start** and
**Mark done**.

## A step's page

Start (on a step card or Today's lesson) opens the step's page
(`LessonStepPage.tsx`) before its exercise, in the order a student needs it:

- **The theory** (`theory.ts`), first. Up to three short cards, the most
  specific first. The progression or substitution, the scale, the song's
  left-hand pattern (on the song's stage 3 and its listening step), the chord
  or voicing, the style. They are matched by the step's title, text, kind or
  link. A step with nothing to explain has no theory section. Most ear
  training, a song at stage 1 or 2, recording steps. A card does more than
  define its subject. It says what it is for and when it is used (the major
  scale first because every other scale is described from it; Mixolydian as
  the scale of each chord of a blues; rootless voicings because the bass
  already plays the root), how it differs from what came before (Dorian
  against the major scale and the natural minor, the blues scale against the
  pentatonic, approach notes against passing notes), and where it comes from
  (the blues, bebop, Kind of Blue, flamenco for Phrygian dominant). A term is
  explained where it first comes. The turnaround on the Unit 2 steps that
  first name it, the cadences (I, IV and V, home and away) on the first ear
  steps, approach notes, motifs (call and response, riffs), embellishing the
  melody, the melodic minor and modal jazz on cards of their own. When a step
  uses something a later unit studies (the ii-V-I before Unit 3), its text or
  card says so. Just hear it for now. Each card has a
  picture written in C. A staff engraved by abcjs (a scale, a voicing on one or
  two staves, a pattern, a guide-tone line, a lick), or a progression as chord
  boxes with their Roman numerals (the ii-V-I, the minor ii-V-i, the jazz and
  minor blues, the turnarounds, Rhythm Changes, the substitutions, the sections
  of a prelude). The page shows the theory **in the key the step is played
  in** (its link's key, else its intro and ending's song, its song or its
  exercise. `stepKey` in `stepPictures.ts`), and the **Key** menu next to it
  moves the pictures and the explanations together. The notes and chords of a
  card's text are written in braces (`on {C}, it is {C D E♭}`) and moved there
  by `keyText` (`theoryMusic.ts`), spelled in the new key (C Dorian in E♭ is
  E♭ F G♭ A♭ B♭ C D♭; a black-key tonic is written the way with fewer double
  flats, so C Dorian in F♯ rather than G♭). Facts about a piece (Bach's Prelude
  in C major, the key Camus plays in) are left outside braces. Chords can be
  shown as chord names or Roman numerals, and **Listen** plays each picture on
  the app's piano (`listen.ts`; the sound loads with the first press);
- **What to do.** The numbered actions, then right under them the **pictures of
  what to play** (`stepPictures.ts`), in the step's key with chord names, so
  that no picture of the exercise waits in the theory:
  - a song step at a stage, and the step that hears its pattern. The song's
    first 4 bars (2 on a phone, a pickup on top) on a grand staff, the melody
    with its chords over the left hand of the stage, and the count under each
    left-hand strike ("1", "&" between beats, nothing under a rest)
    (`songExcerpt.ts`). The left hand is made by the rules the app judges it
    by stage 1 the bass note of each chord, struck when it starts and held;
    stage 2 the notes the judge requires (root, 3rd and 7th of a 7th chord) on
    every beat, each chord in the inversion nearest the one before; stage 3 the
    song's pattern as the band's piano plays it. Notes are spelled as degrees of
    their chord (the 7th of A♭7 is G♭);
  - an exercise step. Its first bars as the exercise writes them
    (`exerciseAbc`). Both hands an octave apart for a scale or an arpeggio, the
    right hand alone for a rhythm ("Play only on 2 and 4" shows those beats on
    a staff), or the right hand's guide tones over the left hand's roots (with
    the guide tone the right hand is not playing, when the step asks for it);
  - a prelude step. Its section in the texture it is played in (block chords
    when the figuration or the voices are your own), its first bars only on a
    long section (`preludeAbc`'s `bars`);
  - then the advice on how to work that fits the step (improvising over a
    song, training the ear, listening first, recording yourself. The cards
    marked `tip`, `tipsFor`), and when it is done, how long, its tempo and key.
  A short exercise (a scale, a rhythm) is played several times in a row, often
  a fourth higher each time (lessonLink `choruses` and `keyStep`), and its
  target counts every time through. A lick step names its lick and says what to
  listen for in it (the screen opens on that lick; the others of its list come
  after); a step in a style of its own (the bossa nova songs, the ballad)
  recalls its feel; a dictation step sets how many notes to write and gives one
  thing to listen for;
- **If you get stuck.** On a song stage, common difficulties and what to try;
- **Your recording** / **Compare your recordings.** On a step that asks for a
  recording, the takes to keep as the step's own; on a step that compares, the
  takes kept on earlier steps, each with Listen ([Practice that comes
  back](#practice-that-comes-back));
- **About the song.** The first step of each song tells the song's story, its
  form (blues, AABA, ABAC...) and a recording to hear;
- **Why.** What it trains;
- the song's scale ideas, for an improvising step; the self-check, when it has
  one;
- **References.** The unit's source and the books of its theory cards and tips
  (Levine, Aebersold, Siskind, Ligon, Open Music Theory, PianoFitness...);
- at the end of the page, where the scroll leaves them. **Understood, start**
  (opens the exercise set up for the step), Mark done, Back to the lessons.
Today's lesson (the first step not done) heads the page as on the home screen.

A step with a target is **ticked by itself** when its screen reaches it
(`useLessonGoal`), and stays ticked:

- hands-together, song, lick and voicing steps ("90% right at 80 BPM", "every
  chord green"): the whole song or exercise judged (32 notes or 16 chords of an
  endless line), at least that percent right, at the step's tempo or faster;
  Embraceable You's stage 2 also wants an average distance of at most 60 ms
  from each note's start; early and late notes cannot cancel each other;
- ear training. A round of 10 questions of Name the progression with 8 right
  (the screen counts the round at its top, "3/10 answered · 2 correct"), or 20
  notes or more of Melodic Dictation with 80% right.

The screen then says so, with a way back to the step's page. The other steps
(listening, improvising, self-checks) are ticked with **Mark done**.

Steps marked done and ticked boxes are kept in the browser (or the phone app)
under `eartraining:lessons:progress`; the first step not done is suggested as
the next one. **Forget my progress** clears it; **Delete all my data** (main
menu) clears everything the app keeps.

## Songs

The lead sheets come from the shipped OpenEWLD set (published before 1931,
public domain in the US; Love Me or Leave Me, 1928, and Black and Tan Fantasy,
1927, among them), plus three study tunes written for the course
(`studio/scripts/build-lesson-songs.mjs`, built into
`studio/public/leadsheets/lessons.json` with `pnpm run lesson-songs`). **Study
Blues** (a riff on chord tones over a blues in F), **Minor Study Blues** (the
same idea over a minor blues in C minor) and **Modal Study** (AABA in D
Dorian, the bridge a half step up), and the refrain of **What Is This Thing
Called Love?** (1929). Its melody is written out from the first edition's score
([IMSLP](https://imslp.org/wiki/What_Is_this_Thing_Called_Love%3F_(Porter,_Cole))),
its chords are the jazz changes most charts give (Gø7, C7♭9, Fm6, Fm6, Dø7,
G7♯5, Cmaj7; the bridge Cm7, F7, B♭maj7, A♭7, Dø7, G7), which fit the first
edition's piano part.
Summertime (1935) and Blue Moon (1934) are in the OpenEWLD set for extra
practice.

## Substitution weeks

Units 1, 2, 3 and 5 end with a week on one chord substitution, once the unit's song is
learnt with its pattern and improvised over. The band plays the substitute
(drawn in blue on the sheet, `subs` in the step's link; see the players'
Substitutions menu, [studio/README.md](../studio/README.md)).

| Week | Substitution | Song | The change |
|---|---|---|---|
| 5 | Adding the ii before a long V7 | Avalon | 4 bars of C7 become 2 of G−7 and 2 of C7: a first ii-V, before Unit 3 |
| 12 | Secondary dominant on the ii | Study Blues | the turnaround F7 D7 G−7 C7 becomes F7 D7 G7 C7 (the G−7 of bar 9 stays: the melody holds a B♭ over it) |
| 19 | Tritone substitution | Honeysuckle Rose | C7 before F becomes G♭7 (the song already has A♭−7 D♭7 before G−7) |
| 32 | Passing diminished chord | I Got Rhythm | B♭ B♭6 C−7 becomes B♭ B°7 C−7 in the A sections |

Each week has the same steps. An exercise of guide tones over the new chords
(both hands, Exercises Sightreading; built from the substitution's progression,
see [LICKS.md](LICKS.md#exercises)), hearing the song with the substitute, playing it with
the song's pattern on the new chords, improvising over it, and ear training.
The order follows the teaching sources. The ii-V before its substitutions,
the tritone substitution after the ii-V-I (Mark Levine's *The Jazz Piano Book*
puts it in chapter 6, after the major modes and the ii-V-I), and secondary
dominants and passing diminished chords as embellishing chords (Open Music
Theory's chapters on applied chords and on embellishing diminished chords,
before its chapter on substitutions). A substitution is left out where it
would clash with a long melody note.

## Minor, altered and minor blues

Three units bring the minor side of jazz harmony, each after what it needs:

- **Unit 4, the minor ii-V-i** (after the ii-V-I, before What Is This Thing
  Called Love?, whose A sections are minor ii-V-i), over six weeks so that one
  thing changes at a time. The ø7 chord, then the harmonic minor scale, the
  minor ii-V-i's guide tones in six keys (all twelve in the last week), the
  Phrygian dominant (Mixolydian ♭9 ♭13) and Locrian ♮2 scales a week each, and
  minor ii-V-i licks from standards, around **Love Me or Leave Me** (Donaldson,
  1928), whose A sections are Bø7 E7 A−7 before turning to C major.
- **Unit 6, altered dominants** (after the rootless voicings of Unit 5). The
  band plays the Substitutions menu's **altered dominant** (`subs=altered`):
  each dominant going down a 5th takes its ♭9, and its ♭13 too before a minor
  chord, written G7♭9 or G7♭9♭13. The rootless voicings take those notes
  (Levine, chapter 8), and the right hand plays them in new exercises
  (ii-V7♭9-I and minor ii-V7♭9♭13-i in all keys), the half-whole and altered
  scales, and lines that resolve them by a half step, over What Is This Thing
  Called Love? and Love Me or Leave Me.
- **Unit 7, the minor blues.** A study tune written for the course, **Minor
  Study Blues** (C minor, i−7, iv−7, ♭VI7, V7♭9♭13, and the minor ii-V of the
  turnaround) with rootless voicings, then **Black and Tan Fantasy** (Ellington
  and Miley, 1927), a minor blues in B♭ minor followed by a strain in B♭ major,
  with a walking bass; new guide-tone exercises over the minor blues, and a
  recording to finish, compared with the blues recorded in Unit 2.

## Intros and endings

Intros and endings come back on eight songs rather than in one unit, so they
are practised again and again. Their step opens Lead Sheet Sightreading with the
song **framed** (`frame` in the step's link, `studio/src/lessons/introEndings.ts`):
bars added before the head and after it, their chords written and no melody, so
the intro and the ending have a fixed number of bars and the band plays them
with you (its piano muted, so your left hand is heard). The framed sheet exists
for that visit only. The catalog keeps the song as it is. A song starting with
a pickup bar (no chord) takes the intro's last chord in that bar. The step says
what an intro and an ending are for, and how to build this one:

| Week | Song | Intro | Ending |
|---|---|---|---|
| 4 | Avalon | the last 4 bars of the song (4 bars) | the last 4 bars again, the I as a 6th chord, held (4 bars) |
| 11 | Tin Roof Blues | a turnaround twice, I VI ii V (4 bars) | ♭II7 then I (2 bars) |
| 18 | Honeysuckle Rose | a vamp on the first ii-V (4 bars) | the "three times" tag: iii VI ii V twice, then I (5 bars) |
| 25 | Love Me or Leave Me | a vamp on the minor ii-V, aiming for the ♭9 (4 bars) | the iv minor to the I, twice (4 bars) |
| 29 | I Got Rhythm | I vi ii V, then a minor ii-V into the verse (4 bars) | ♭VI7, ♭II7, I (4 bars) |
| 36 | What Is This Thing Called Love? | a vamp on the first ii-V, with its ♭9 (4 bars) | the "three times" tag with altered dominants (5 bars) |
| 40 | Minor Study Blues | the last 4 bars of the blues (4 bars) | ♭VI7, V7, i−6 (4 bars) |
| 42 | Embraceable You | the last 2 bars and a turnaround (4 bars) | the iv minor to the I^7 (3 bars) |

The step's page has a card for the intro and one for the ending. Their chords
with Roman numerals (in the song's key, or the key chosen on the page), and one
way to play them written out on a staff, with what it shows (the guide tones of a
tag, a ♭9 falling a half step, a riff played twice...). `tests/theory.test.ts`
checks that each example follows the chords of its bars.

## Building a solo

Each unit's improvising brings one tool to build a solo, kept afterwards (after
Hal Crook's *How to Improvise*, one thing at a time, and Jamey Aebersold's
*How to Play Jazz and Improvise*, developing creativity):

| Unit | Tool |
|---|---|
| 1 | space: 2 bars played, 2 bars of rest; each phrase answers the one before (call and response) |
| 2 | rhythm first: two notes, only the rhythm changing; a riff repeated as the chords change |
| 3 | motifs: a 2-bar idea played again, then moved to fit the next ii-V-I |
| 4 | lines that land on the i: the ♭9 of the V falling to the 5th of the i |
| 5 | quoting the melody, then going your own way; approach notes |
| 6 | tension and release: an altered note on each dominant, resolved by a half step |
| 7 | a shape over 3 choruses: low and sparse, then higher and busier |
| 8 | one double-time phrase among long notes |
| 9 | a motif moved up a half step with the bridge, and back |

## Baroque improvisation (Unit 11)

Unit 11 leaves jazz for the first way keyboard improvisation was taught. The
**figuration prelude** of J. S. Bach's time, a chord progression with each chord
broken in one constant pattern. It is built on what the course has taught. Bach's
opener is a ii-V-I over a held tonic, his march is the jazz diatonic cycle, and
his cadences are the ii-V-I and the minor ii-V-i. **Part A** (weeks 51 to 55)
builds a whole prelude in one key; **Part B** (weeks 56 to 59) travels to the
neighbouring keys and adds two sequences; **Part C** (weeks 60 and 61) gives the
right hand two voices of its own, in 3rds and 6ths.

Every step plays a section of a prelude, written by the exercise builder's
**Baroque preludes** kind ([EXERCISES.md](EXERCISES.md#baroque-preludes)) and
played by the exercise's own band (straight, 60 BPM, a piano bass and a soft pulse, the Baroque style),
in one of four ways, each judged as it should be:

| Way | Kind of step | Check (Scoring) | What is judged |
|---|---|---|---|
| Block chords | hands together | Chords only, any rhythm | each chord complete, its bass as the lowest note |
| A written figuration read | hands together | Melody and chords, bass note only | the right hand note by note, the left hand's bass |
| One of Bach's pieces | the song (Lead Sheet Sightreading) | Melody and chords, bass note only | the right hand as Bach wrote it, the bass of each chord |
| A figuration of your own | improvise | Chords only, on each beat | each chord complete, its bass lowest, a key on every beat |
| Two voices of your own | improvise (Free Improvisation) | none | the chords alone (`exercise` in the link), every key written out and coloured by how it sits on the chord; a self-check |
| Heard | listen | Melody only | nothing: the band plays the figuration and the bass |

The **songs** of the unit are Bach's own pieces, written as lead sheets (the
right hand on the staff, the harmony in chord symbols, the left hand's bass
after the slash) and learnt part by part, each part on the week whose pattern
it uses:

| Week | Piece | Why there |
|---|---|---|
| 51 | Prelude in C major, BWV 846, bars 1 to 4 | the opener, in Bach's figure |
| 52 | Prelude in C minor, BWV 999, bars 1 to 16 | the opener over a pedal, in minor |
| 53 | BWV 846, bars 5 to 19 | a II-V-I to G, the falling bass, the ii-V-I home |
| 54 | BWV 846, bars 20 to 35 | the long dominant pedal and the ending over the tonic |
| 55 | BWV 846, whole | the plan of a whole prelude |
| 56 | Little Prelude in C major, BWV 939 | a journey to the dominant key and back |
| 57 | BWV 999, whole | the long way to G minor and a dominant pedal |
| 53, 54 | BWV 939, then BWV 846, at tempo | the journeys again, as pieces for an audience |
| 55, 56 | Minuet in G, BWV Anh. 114, bars 1 to 16, then whole | two voices of a real piece, and a journey to D |

They come from the Mutopia Project's LilyPond scores (`studio/scripts/bach-pieces.mjs`,
[DATA.md](DATA.md#lessons-tunes)). The whole pieces are songs of the catalogue
(Lead Sheet Sightreading); the parts open in Exercises Sightreading, where they
are listed under "Bach pieces in parts", and are not in the song catalogue. The
exercise steps that read a written figuration are hands-together steps.

When you play, the band's piano, bass and melody are muted (your two hands are
the piano). The order follows the teaching of the sources. A progression in
block chords before its figuration (C. P. E. Bach, after his father; Mortensen's
"Page One" first in block chords, then in all keys), a written model before your
own (the Clavier-Büchlein for Wilhelm Friedemann Bach), the figurations from the
easiest up (Gross, arpeggios, then a neighbour note), the parts before the whole,
and major before minor:

| Week | Section | Steps |
|---|---|---|
| 51 | the opener: C, D−7/C, G7/B, C, Bach's ii-V-I over a held C | block chords 4 times; hear it in Bach's figure; broken chords up and back (70 BPM); your own figuration; ear: ii-V-I and IV-V-I |
| 52 | the opener in A minor and over a pedal, in four keys | the minor opener (A−, Bø7/A, E7/G♯, A−); the opener over a pedal in C and G; the opener in C, G, D and A; the minor opener broken; your own figuration over a pedal in A minor; ear: the minor iv-V-i |
| 53 | the march in fifths: Cmaj7 Fmaj7 Bø7 E−7 A−7 D−7 G7 C | block chords in C and A minor; hear it in Bach's figure; Bach's figure (50 BPM); your own figuration in A minor; ear: vi-ii-V-I |
| 54 | the stretched cadence and the ending | D−7, C/G, G7sus, G7, C (a 4-3 suspension); C, C7, F/C, G7/C, C over a pedal; both in broken chords with a neighbour note; your own figuration in A minor, to a Picardy third; ear: the cadences |
| 55 | a whole prelude, 17 bars | block chords; Bach's figure at 60 BPM; your own prelude in A minor, a pattern for each part; a recording in G major; dictation |
| 56 | to a neighbouring key by its ii-V-I | the neighbouring keys (from C: G, F, A minor, E minor, D minor); C to G (A−7 D7 G, then the opener in G); A minor to C; C to F in broken chords; your own figuration from A minor to E minor; ear: II-V-I, the chord that leads to the dominant key |
| 57 | to a neighbouring key by the march | the march in the new key's chords to its V7, the new note as early as possible (Camus): A minor to E minor (D7 Gmaj7 Cmaj7 F♯ø7 B7) and to F (D−7 G−7 C7); hear the long way to D minor, once round the circle; C to A minor in Bach's figure; your own figuration from C to G by the march |
| 58 | two sequences | the falling bass (C G/B A− E−/G F C/E D−7 G7 C: Pachelbel, the Romanesca); the rising Monte (C C7/E F D7/F♯ G G7 C: the secondary dominants of Unit 2); the falling bass in A minor with a neighbour note; your own figuration on the Monte |
| 59 | a journey round the neighbouring keys | from C to G, A minor, F, D minor and home with the stretched cadence and the ending (37 bars) in block chords; Camus's journey from A minor (C, E minor, D minor, F) in broken chords; your own journey by the march, a pattern for each key; a recording from D minor |
| 60 | two voices: a 3rd, then a 6th | over D−, Eø7, A7, D− (Camus) and in C major, the 3rd on beat 1 turned into a 6th on beat 3; with passing notes; four notes to each chord on the march, the fourth aiming at the next chord (Wiedeburg, after Callahan); your own two voices in Free Improvisation |
| 61 | two voices travelling | to A minor and back (D−, Eø7, A7, D− as the iv of A minor, Bø7 E7 A−, then the march home: Camus's second video), a 3rd and a 6th, then four notes; your own two voices over it; your own prelude round the keys of C in chords and two voices; a recording |

Part B's paths are written by the app from the two keys (`pathChords` in
`exercises/builder/baroque.ts`). The new key's ii-V-I, or the march, whose roots
fall in fifths on the notes of the new key, each with its own 7th chord, until its
V7. Part C's read steps write the upper voice on the staff and judge it note by
note; the lower voice, a chord note, is drawn on the step's page and never counted
wrong. A descending passing note comes from the natural minor and a rising
approach from the melodic minor, as Bach writes them.

The step's page has the theory of what it plays, the section's chords with
their Roman numerals, what its figuration is, how to make up a figuration on the
improvising steps, and the plan of a prelude in four parts (begin over the
tonic, travel, hold the dominant, end over the tonic); Part B's cards explain
the neighbouring keys and the step's path, written from C major or C minor and
shown in the step's key. Under what to do, the picture of the step draws the
section itself from the same voice leading as the exercise, in its texture (two
bars to a line in eighth notes, one in sixteenths, so a phone shows them at a
readable size); Part C's draw both voices on one staff (the upper stems up). These pictures are
written straight in the key chosen on the page, with its key signature and each
note spelled as a note of its chord (the F♯ and D♯ of E minor), rather than moved
from C.

## Sources

- The order of Units 1 to 4, the drills and the step lists for the blues and
  song form. Keith B. Kelly, Eric Rasmussen and Adam Roberts,
  [A Guide to Exploring Jazz Improvisation, Book 1](https://open.maricopa.edu/exploringjazzimprovisationbook1/)
  (Maricopa Open Digital Press, 2023, CC BY 4.0), in our own words.
- ii-V-I and chord scales. [Open Music Theory](https://viva.pressbooks.pub/openmusictheory/part/jazz/)
  (CC BY-SA 4.0), ideas only.
- The order of the voicings (bass, shells, rootless, fourths). Jazz-piano
  method books (Jeremy Siskind, *Jazz Piano Fundamentals*), pacing only,
  nothing copied.
- The left-hand patterns. Jeremy Siskind, *Playing Solo Jazz Piano* (2022:
  bass notes with an open 5th, Type A shells), Mark Levine, *The Jazz Piano
  Book* (Sher Music, 1989: the rootless left-hand voicings of chapter 7, fourth
  chords) and Edward R. Winn, *How to Play Ragtime* (1913, public domain, bass
  note and chord); the patterns are written in our own notes, nothing copied.
- The minor ii-V-i and the altered dominants. Mark Levine, *The Jazz Piano
  Book* (chapter 8, altering notes in left-hand voicings; chapter 9, melodic
  minor and diminished scale harmony); Jeremy Siskind, *Jazz Piano
  Fundamentals*, Book 1 (its units on altered dominants), pacing only.
- The minor blues. Kerry Politzer, *Beginning Jazz Piano* (its minor blues
  module), pacing only.
- Building a solo. Hal Crook, *How to Improvise* (Advance Music, 1991), and
  Jamey Aebersold, *How to Play Jazz and Improvise* (Volume 1), ideas only.
- The substitutions. Mark Levine, *The Jazz Piano Book* (1989, chapter 6,
  tritone substitution) and *The Jazz Theory Book* (1995, reharmonisation);
  [Open Music Theory](https://viva.pressbooks.pub/openmusictheory/chapter/substitutions/),
  "Substitutions"; ideas only.
- The order of ideas. Inspired by Jazzify and imusic-school, ideas only.
- Rhythm Changes (Unit 5) and Units 8 and 9 are added for the course; Kelly
  and Rasmussen's Module 3 works on ii-V-I through "Solar", and their Module 4
  on What Is This Thing Called Love?
- The note colours of Free Improvisation follow
  [Impro-Visor](https://github.com/Impro-Visor/Impro-Visor) (GPL-2.0-or-later),
  ideas only.
- Unit 11, Baroque improvisation. John Mortensen, *The Pianist's Guide to
  Historic Improvisation* (Oxford University Press, 2020), chapter 2, the
  figuration prelude (its openers, sequences, cadences and endings, the "Page
  One" opener in all keys); Austin Gross, "The Improvisation of Figuration
  Preludes and the Enduring Value of Bach Family Pedagogy" (*Journal of Music
  Theory Pedagogy* 27, 2013: C. P. E. Bach's four-part plan, the graded
  figurations); Kellian Camus, *Improvise ton premier prélude, comme Bach*
  (booklets and videos, the opener in A minor, the march to the next key, the
  stretched cadence, the ending over a pedal, two voices in thirds and sixths);
  Michael Callahan, "Improvising Motives: Applications of Michael Wiedeburg's
  Pedagogy of Modular Diminutions" (*Integral* 24, 2010: the note aimed at);
  Robert Gjerdingen, *Music in the Galant Style* (Oxford University Press, 2007:
  the Romanesca and the Monte); Derek Remeš, *The Art of Preluding* (Leupold,
  2021), for further study; ideas only, the exercises written by the app.
