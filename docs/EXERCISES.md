# Exercises

There are seven exercises. The **Ear Training** menu has **Name the
progression** and **Melodic Dictation**. The **Sightreading** menu, for a MIDI
keyboard, has **Chord Sightreading** (you play the chords), **Lead Sheet
Sightreading** (you play the melody), **Exercises Sightreading** (short exercises
and licks) and **Lick Sightreading** (a lick over every chord of a chart). The
**Improvisation** menu has **Free Improvisation**. The **Lessons** tab ([LESSONS.md](LESSONS.md)) opens them set up for each step. All remember your settings in the browser (or in the phone
app).

- [The song list](#the-song-list)
- [Name the progression](#name-the-progression)
  - [A question](#a-question)
  - [Options](#options)
  - [Levels](#levels)
  - [The question bank](#the-question-bank)
- [Melodic Dictation](#melodic-dictation)
  - [An excerpt](#an-excerpt)
  - [Writing the notes](#writing-the-notes)
  - [Checking](#checking)
  - [Melodic Dictation options](#melodic-dictation-options)
- [Chord Sightreading](#chord-sightreading)
  - [Modes](#modes)
  - [The band](#the-band)
  - [Scoring](#scoring)
  - [Infinite progressions](#infinite-progressions)
  - [MIDI keyboards](#midi-keyboards)
- [Lead Sheet and Exercises Sightreading](#lead-sheet-and-exercises-sightreading)
  - [Songs and the band](#songs-and-the-band)
  - [The exercise builder](#the-exercise-builder)
    - [Technique](#technique)
    - [Baroque preludes](#baroque-preludes)
  - [How notes are judged](#how-notes-are-judged)
  - [The score](#the-score)
- [Lick Sightreading](#lick-sightreading)
  - [Chords and licks](#chords-and-licks)
  - [How the lick follows the chords](#how-the-lick-follows-the-chords)
- [Free Improvisation](#free-improvisation)

The game readers, the falling notes (the melody sightreaders) and the Runner
(Chord Sightreading), and the ear-training game Interval & Chord Invaders are
described in [GAME.md](GAME.md).

## The song list

Every screen with a song list has a library menu with all your lists and the
number of songs in each. The **App Playlist** holds every song shipped with the
app, and its search also looks through the ChoCo catalog (28,000+ chord charts).
**Favorites** holds the songs whose star you pressed in the list. **Recently
opened** holds the last 30 songs you opened. Your own playlists come after them.
Press + to make one. The list shown has a pencil to rename it and a trash to delete
it. The App Playlist can't be renamed, and deleting it only hides it. To put a
song in a playlist, drag it from the list onto the playlist in the menu, or open it
and use Edit Song > Manage playlists (on a phone, only the second way works).
On wide screens the menu is a column beside the songs, and its arrow reduces it to a
thin bar of icons at the side. On smaller ones it folds above them, behind a button
that names the list shown. A song opened from a Piano Practice
Companion link asks which playlist it goes into, as an import does. Exercises and licks are listed by **Categories** instead.
Below the Progressions filter, **Sort by** orders the list by title (or the playlist's order,
or by category), **easiest first** or **hardest first.** Each song shows its
difficulty, 1 to 100, before its composer, as "Lvl: 42" (hover for its level and what makes it
hard). The difficulty (`studio/src/music/difficulty.ts`, adapted from Pianor's
difficulty estimator, MIT) scores each bar from its melody (notes per second at the
chart's tempo, the places in the beat where notes start, notes held across the
beat, leaps, notes outside the key; a leap between two notes of the chord sounding, or a
leap made again in the bar, counts less) and its chords (chords per second, how far each
is from a plain triad. Sevenths, 9ths and 13ths, alterations, slash basses,
diminished and suspended chords, roots outside the key); the piece is the mean of
its bars, its hardest bar counting a little more, plus its tempo above 100 BPM, its
style (a ballad or straight pop/rock the easiest, then Baroque, blues, swing, bossa
nova, Latin), its key signature, its melody's range beyond an octave within four bars, its key
and meter changes, odd meters, how many different chords it has and its length. A
bar repeating the rhythm and the ups and downs of an earlier bar (a figure on a new
chord, as in Bach's preludes) counts far less, and a piece mostly made of one pattern
has its melody, rhythm, speed and range counted less as a whole, since the pattern is
learnt once. Bach's Prelude in C major scores about 30, below Yesterdays (36) and All
the Things You Are (50). The score is mapped to 1-100 (fitted on the shipped songs, a
twentieth under 10, half under 30, all but a twentieth under 52) in five levels of
twenty. Beginner, Elementary, Intermediate, Advanced, Expert. Licks and exercises are sorted inside
their category. The ChoCo chord charts found by the search are not scored until opened.

Under Sort by, **Search by** says what the search box looks for. The title
(with the composer, so "jobim wave" finds Wave), the composer, the style, or the
chords. A text search takes the words in any order and ignores accents and
apostrophes ("aint" finds Ain't). It forgives a small typo in longer words, and
the likeliest song comes first unless Sort by asks for another order. Only a
title search looks through the ChoCo catalog. When the box is empty and you click
in it, your last eight searches show up. A search is kept when you press Enter or
open a song it found.

A search by chords takes roman numerals (`ii V I`, `I vi ii V`, `bVII7 I`) or chord
symbols (`Dm7 G7 Cmaj7`), with spaces or dashes between them. It finds them in any
key. The chords you typed show as symbols under the box with the number of songs
found, and a word it can't read is crossed out. Before you type, it shows a few
examples to try. A plain major chord (`V`, `G`) also finds the dominant 7th, a 7
on a capital numeral wants a dominant, and a chord repeated in a row counts once.
It needs two chords or more. The Progressions filter and Sort by still apply to
what it finds.

Every list has a **Progressions** filter: the songs that contain **any of** the
checked progressions (the default) or **all of** them. The catalog finds its own
songs; the shipped lead sheets, imported playlists and saved songs are read in
the app with the same rules (`studio/src/library/progressionMatch.ts`, after
`find_progressions.py`). Each chord is a degree of the song's key (or of a key
it changes to) and a major or minor family, repeated chords count once, a chord
with an altered 5th, a sus chord or N.C. breaks a progression, and a 7 in the
progression (♭II7) wants a dominant 7th. The counts beside the progressions are
those of the songs listed. My tunes alone (songs being written) has no
progression filter.

## Name the progression

### A question

You hear one line of a real song and choose which catalog progression fills
the gap in its chart. The line has the bar before the progression, the bars it
occupies, and the bar after it:

```
| Am7 D7 | [   ?   ] | [   ?   ] | F7  E7 |
```

- Each new question **plays by itself** as soon as it appears (first question,
  *Next*, a new level). Browsers only allow sound after a first tap or click on
  the page. When the exercise is opened straight from a link, press *Play*
  once.
- The band plays every chord, including the hidden ones.
- The hidden chords are drawn as **one blank per bar**, so you see how many bars
  the gap takes, but not how many chords it holds.
- After you answer, the hidden chords and the song's title appear. Here the
  answer could be `ii V I` (`Gm7 C7 | Fmaj7`).

### Options

| Option | What it does |
|---|---|
| **Key** | the song's key, a random key for each question, or one fixed tonic. The mode (major or minor) is always the song's. |
| **Hear the key**: *Tonic* (K) | plays the tonic triad of the line's key |
| **Hear the key**: *Cadence* (C) | plays I-IV-V-I in major, i-iv-V-i in minor |
| **Hear an answer in the gap** | after answering, tap any choice to hear the line with that progression in the gap |
| **Display → Hide the key** | hides the key's name in the sheet, the readout and the key menu; the song plays in its own key, since a chosen key would give it away |
| **Display → Hide all chords** | leaves the chords around the gap empty too; the gap keeps its box so you know which passage to name |
| **Display → Minor written / Repeat sign** | C− or Cm, and % for a repeated bar, as in the player. Roman numerals are not offered: they would name the answer. |
| **Focus on mistakes** (On / Off) | asks more often the progressions you get wrong |
| **Master** slider and **Mixer** | the same Mixer as on every screen, with the melody muted at first since a progression has none |

Details:

- **Unknown mode.** A few relaxed questions (see below) are in a key whose mode
  is unknown. The key then shows "(major or minor)", *Tonic* plays the triad
  without its third, and two buttons offer the *Major cadence* (C) and the
  *Minor cadence* (M).
- **Answers in the gap.** A choice with as many chords as the real answer keeps
  the song's rhythm; others share the gap evenly on whole beats. Jazz and Latin
  styles play the choices with seventh chords, with major chords on II, III, V,
  VI and VII played as dominants (`II` becomes D7 in C).
- **Hide the key** restarts playback only if the key must change back to the
  song's key. Turning it off shows the key without restarting.
- **Focus on mistakes.** Results are kept per progression. How often it was
  right, and what it was taken for. With focus on, a progression is chosen with
  weight `0.5 + 2 × (1 − accuracy)`, where accuracy is
  `(right + 1) / (asked + 2)`. A new progression starts at 50 %; one you always
  miss is chosen up to five times as often as one you always get. The weight is
  then multiplied by the progression's acceptance (`game/recall.ts`, as in the
  games. [GAME.md](GAME.md#mistakes-to-work-on-recallts-mistakests-focusoptiontsx)):
  a tenth while it rests after three right answers in a row (a day, then 2 days,
  3 days, then a week each time), a third just after it was asked. **Reset results** forgets both.

### Levels

Progressions are ranked by the number of distinct songs they occur in (see the
[list](DATA.md#the-catalog-progressions)). Versions of one song in several
collections count once.

| Level | Progressions asked |
|---|---|
| 1 | ii V I, II V I |
| 2 | the same + IV V I |
| 3 | the same + I IV V |
| ... | one more each level |

- A round has **10 questions**; **8 right answers** pass the level. The chosen
  level and the levels passed are remembered.
- A question picks a progression of the level at random, then one of its songs,
  avoiding songs already asked in the round.
- The two eight-chord progressions (I V vi iii IV I IV V and I V IV IV I V I V,
  a handful of songs each) are not asked, but still count when checking that
  only one answer fits a gap. Progressions with fewer than five usable questions
  are left out of the levels.

### The question bank

`python build_exercises.py` writes `studio/public/exercises/name-progression.json`
from `data/common_progressions.json`. Run it after `python find_progressions.py`.
The file is static, so the exercise works without the server, as it must in
the phone apps.

For each progression it takes up to **150 songs**, better-known sources first
(iReal Pro, ChoCo's playlists, your playlists, then forum charts; then the Real
Book, the Rock Corpus, When in Rome...), shuffled with a fixed seed within a
source. For each song it keeps the first passage, in the preferred version,
that passes every rule:

| Rule | Example of a passage left out |
|---|---|
| a whole bar before and after it, and a gap of at most 4 bars | a ii-V-I in the very first bar of the song |
| no key change in the line, no N.C. among the hidden chords | a ii-V that modulates in the bar after |
| starts and ends on chord boundaries | a passage starting in the middle of a held chord |
| its chords are not also exactly another catalog progression, so only one answer fits | a gap where two of the choices would both be right |
| a key with a known mode | a song whose key stayed undecided (`C`) |

A progression left with fewer than 40 questions (the rare ones) then tries its
other songs with **relaxed** rules. The gap may be of any length and may start
or end inside a bar; the line still starts and ends on bar lines, holds at most
6 bars, takes the bar before and after only when they exist in the same key (so
a progression may open or close the song), and may be in a key of unknown
mode. This adds 35 questions to six progressions; they carry
`"relaxed": true` in the file.

## Melodic Dictation

### An excerpt

You hear a few bars of a song or a lick and write the notes that are hidden.

- An excerpt is **at most four bars** of one simple meter (2/4, 3/4, 4/4...),
  cut from a shipped or saved lead sheet, or from a lick or pattern of the lick
  database (its drills, such as scales, are left out). Its notes keep to the
  lick grid. No value shorter than a sixteenth, and eighth-note triplets
  ([LICKS.md](LICKS.md)).
- It never starts in the middle of a held note, and it does not cross a key
  change, a repeat sign or an ending.
- The **first and last notes are always shown.** The notes to write are one run
  in between; the other notes around it are shown too.
- Hidden notes are drawn as **slashes**, with their real stems, beams, ties and
  triplets. The rhythm is written, only the pitch is missing. The title stays
  hidden until you check.
- Each new excerpt **plays by itself** (after a first tap on the page, as
  browsers ask), with a count-in and the band, in the source's style.

### Writing the notes

As in a score editor:

| Action | How |
|---|---|
| Put a note | tap (or click) the staff above or below its slash, on the line or space you want; a grey note with its name shows where it goes |
| Move it | tap again elsewhere, or press and drag it up and down, then let go |
| Sharp, flat, natural | the ♯ ♭ ♮ buttons, or the + − = keys |
| Up or down a step | the ↑ ↓ buttons or keys (Ctrl ↑ ↓: an octave) |
| Choose the note | tap its slash, or the ← → buttons or keys |
| Type it | a letter A–G writes that note nearest to the note before, then moves on |
| Play it | a note played on a MIDI keyboard is written, then the next note is selected |
| Clear it | the *Clear* button, or Delete |

- A placed note takes the key signature's sharp or flat for its line, as on
  paper; accidentals then follow the usual rules (a natural sign where needed).
- Placed notes are **silent** by default, since hearing them would give the
  answer away; *Options → Sound of placed notes* plays each one as it is
  placed. A note played on a MIDI keyboard always sounds, as on any keyboard.
  *Play my notes* plays the excerpt with your notes (empty ones are left out).
- On a phone the staff does not scroll the page, so a drag always moves the
  note; scroll from the buttons under it.

### Checking

*Check* (or Enter) judges every hidden note. **Green** right, **orange** wrong,
**red** left empty. A note is right when its pitch, **with the octave**, is
the hidden note's; the spelling does not count (G♯ and A♭ are the same).

The sheet then shows the right notes with the chords, the song or lick, its
composer or source and the bars. *Show mine* shows your notes again, with the
same colours; *Play mine* plays them. The count of right notes this session is
kept under the result.

### Melodic Dictation options

| Option | What it does |
|---|---|
| **Options → Nb of notes to guess** | 1 to 12 notes in a row, or every note but the first and last (excerpts then have at most 16 notes). An excerpt is the shortest run of at least two bars with enough notes. |
| **Options → Alterations** | with or without alterations; *No alterations*: every note of the excerpt is in the key signature (in minor, that of the relative major, so a raised seventh counts as an alteration); *With alterations*: at least one note to guess is outside the key signature |
| **Options → Show the chords** (Off) | writes the chord symbols over the staff while you write; they are always shown once you check |
| **Options → Sound of placed notes** (Off) | plays each note on the piano as it is placed on the staff |
| **Hear the key**: *Tonic* (T) and *Cadence* (Y) | the tonic triad, and I-IV-V-I in major or i-iv-V-i in minor |
| **Key** | the source's key, a random key for each excerpt, or one fixed tonic. Placed notes move with a key change. |
| **Style**, **Tempo**, **Choruses** | the band's style, which sets the swing too, the tempo (excerpts start at most at 100), and how many times the excerpt plays. A new style, pattern or number of choruses lets a playing excerpt go on from where it is |
| **Mixer** | the same Mixer as on every screen, with your keyboard muted at first. Mute the bass, piano and drums to hear the melody alone. The count-in still plays. The Melody strip's name chooses the melody's instrument (saxophone, piano, violin, guitar, flute) |

## Chord Sightreading

Connect a MIDI keyboard, choose a song or an endless line, and play its chords
while bass and drums play along.

**Drills written for you.** The home screen's **Practice weak spots** (under To
work on) opens Chord Sightreading on a 12-bar drill played 3 times. Your most
common slip on chords (each bar the chord and the one that differs only where you
slip, D-7 then D7 for a major third played on minor 7 chords; shell voicings when
the third or seventh is left out), or a line written for your chord weak spots
(half-diminished chords, roots moving by a third...) at the tempo where you
should get about four chords in five right. A line over the sheet says what it is
for; the back link leads to the drills' menu.

**The form of the song.** Over every chord chart and lead sheet, under its title, a
box stands for each section in the order it is played, like `A A B A`. The section
playing is lit. A click on a box loops that section (the Practice loop); a second
click plays the whole song again. The sections come from the chart's rehearsal
marks (A, B...), checked against the music. An A that comes back changed (a second
ending, a new last bar) is A′. A chart without marks is cut into blocks of 8 bars
(else 16, else 4), after an intro, where the most blocks come back; a song where no
block comes back (a 12-bar blues) has no boxes. **Practice > Section**, beside Choose
bars, offers the same sections, each once. An A that comes back the same is learned
once.

### Modes

| Mode | What it plays |
|---|---|
| **Pick a song** | any chart: search the catalog (with versions) or your saved playlists, with the progression filter for both; **Import** iReal Pro charts or a PPC .json export, saved for the Chord Player and Lick Sightreading too |
| **Random song** | a random song of the catalog, if you like one containing a chosen progression |
| **Infinite progressions** | an endless line of short catalog progressions (see below) |

- Moving between *Pick a song* and *Random song* keeps the current song selected
  and playing.
- Pressing *Pick a song* again (or *Songs*) opens or closes the song list, like
  the *Songs* button of the player.
- While an infinite line plays, *Pick a song* and *Random song* only open their
  menu. The line goes on until you choose a song (*Infinite progressions*
  closes the menu again). The moment between pressing *New infinite line* and
  the band's first note (longer on a slow device) counts as playing too
  (`src/exercises/useStarting.ts`), so the line is not left while it starts. Starting an infinite line stops a song, since it
  replaces the chart.
- From one chunk of an infinite line to the next, the band does not stop. The
  next chunk is loaded ahead on a second synthesizer and starts exactly on the
  bar line, while the last notes of the chunk before ring out. Lick
  Sightreading does the same.
- While a song plays, a chart taller than the screen scrolls by itself to keep
  the playing bar near the middle, as in the player (Display → Sheet
  auto-scroller On/Off).

### The band

You play the chords. The band plays bass, piano and drums, with its piano muted at first in the
Mixer. There is no melody, so a lead sheet chosen here plays its chords only. Your keys sound
through the app's acoustic piano only if you turn on the Keyboard strip.

| Control | Choices |
|---|---|
| Style | the drum groove: Swing, Bossa Nova, Latin, Ballad, Blues, Straight Pop/Rock; a new style or piano pattern goes on from where the band is (in infinite mode too), and the chords already played keep their colours |
| Piano pattern | as in the players. Turn the piano on in the Mixer to hear it |
| Key | the song's key, a random key (chosen when a song loads), or any key |
| Tempo, choruses, Practice | as in the player (loop, keys, speed up); choosing keys or a speed-up while the band plays goes on from where it is, with the choruses needed to go round the keys, and the chords already played keep their colours; a new loop starts over |
| Substitutions | as in the players (not in infinite mode): the band plays the chosen chord substitutions, the sheet shows them in blue, and the chords to play are the substitutes |
| Mixer | the same Mixer as on every screen, with the piano, the melody and your keyboard muted at first |

In other meters the bass follows the drums. A bar of 5/4, 6/4 or 7/4 is played in
groups of beats (3 + 2, 3 + 3, 4 + 3), the bass starting again on each
group, and a bar of 6/8, 9/8 or 12/8 gets the compound bass, its eighths straight.

### Scoring

Each chord must be played while it sounds. It turns **green** as soon as the
notes you hold make it, and **red** if its time runs out first. The band keeps
playing whatever you play. The rules, for `C7` (C E G B♭):

| You hold | Counts? | Why |
|---|---|---|
| C E G B♭ | yes | all the chord tones |
| E G B♭ C (any inversion), or with C doubled an octave up | yes | inversions and octave doublings are accepted |
| C E B♭ | yes | the perfect fifth of a four-note chord may be left out |
| C E G | no | the written seventh is required |
| C E G B♭ D | no | D is not written in `C7`: a foreign note |
| C E G B♭ D, for `C9` | yes | the ninth is written, so it belongs to the chord |

More rules:

- An **altered fifth** is required. For `Ch7` (C E♭ G♭ B♭) or `C7#5`, the fifth
  cannot be left out.
- **Written color tones** are allowed. For `C13`, the 13th may be played.
- A **slash bass** must be the lowest note. For `C/E`, E must be at the bottom.
- Missed chords are remembered (by root and major or minor family) for **Focus
  on mistakes**, so a missed `Dm9` also brings back `Dm`.
- Without a MIDI keyboard you can still listen; nothing is counted as missed.

**Voicing** (above the chart) turns the screen into a voicing drill. Each chord
must then be voiced as asked (`matchesVoicing` in
`studio/src/exercises/sightReading.ts`), here for `C7`:

| Voicing | What counts | C7 |
|---|---|---|
| Any voicing (default) | the rules above | |
| Shells | root at the bottom, 3rd and 7th (a triad's 6th), nothing else | C E B♭, C B♭ E |
| Two hands | a shell under the 9th and 5th | C B♭ E, then D G |
| Rootless | 3rd, 7th and 9th (5th or 13th allowed), no root | E A B♭ D, B♭ D E A |
| Quartal | three or more notes a perfect 4th apart, all from the chord's scale | over `D-7`: E A D G |

### Infinite progressions

An endless line of short progressions (two to four chords) from the catalog. It
starts in a random key, then each new progression follows the last chord in one
of three ways:

| Transition | Example |
|---|---|
| the last chord becomes the first chord of the next progression, in a key where it fits | ...`Dm7 G7 C`, then `C D G` (IV V I in G, starting on the same C) |
| the last chord becomes the tonic of the next progression, which starts on another chord | ...`Dm7 G7 C`, then `F G C` (IV V I in C) |
| a major last chord is heard as V: it resolves to I, then the next progression starts on another chord | ...`Em C D`, D heard as V of G: `G`, then `Am D G` (ii V I in G) |

The line scrolls to the left on large screens, and upwards on phones.

Chord substitutions come into the line at random, as part of it. A backdoor
ii-V, a turnaround or secondary dominant, a passing diminished chord, a tritone
substitution (whole chords only, so two chords stay in each bar). A substitute
is written in blue, and it is the chord to play. The same goes for the
infinite lines of Lick Sightreading and Free Improvisation.

- **7th chords** slider (0 to 100 %). How often a progression that has a
  seventh-chord version is played in that version (`SEVENTH_VARIANTS` in
  `studio/src/exercises/sightReading.ts`). At 100 %, ii V I is always
  `ii-7 V7 I^7`; at 0 %, always `ii V I` in triads. The progressions with a
  seventh version. So ii-7 V7 I^7, vi-7 ii-7 V7 I^7, II7 V7 I, I^7 vi-7 IV^7 V7,
  V7 in I IV V, IV V I, I V vi IV, vi IV I V and IV V I vi, i-7 bVII bVI^7 V7,
  iv-7 V7 i-7, I III7 IV iv-6 and bVI^7 bVII7 I.
- **Focus on mistakes** chooses more often the progressions in keys that
  contain chords you missed. Each pattern weighs 1 plus, for each of its chords,
  the chord's focus weight less 1 (`chordFocusBoosts`, `game/recall.ts`). Above 0
  for a chord missed, below 0 for a chord resting after three right answers in a
  row or played just now, so the same chord does not come back again and again.
  Every chord played right or missed is remembered, by its sounding root and
  family (C7♭9 counts as C major); the line shows how many are to work on and how
  many rest.
- **Scrolling.** The line scrolls by itself, so the Display menu does not offer
  the sheet auto-scroller in this mode.
- **No pause.** The line is built in long chunks. While one plays, the next is
  prepared, and it starts on the synthesizer's clock 60 ms before the current
  one ends.

### Wait mode

**Practice > Wait for me**, on the four sightreading screens (on an endless line, where
the Practice menu has nothing else, it is the menu's only setting). The band stops at
each note or chord when it is due, and goes on once it is played on the MIDI keyboard,
as in PianoBooster. While it waits, the score line says "Waiting for you"; a wrong key
leaves it waiting, and nothing is missed. A melody note must be played right; a chord
must be played in the voicing asked (Chord Sightreading), or, broken, its notes must all
be there (its rhythm is then judged as the band goes on). Without a MIDI keyboard the
band never waits. The setting is the same for every screen and kept on the device
(`src/exercises/waitMode.ts`; the judges' `waitingFor`, the player's `hold` and `goOn`).

### Read ahead

**Practice > Read ahead** (Off by default; 1 beat, 2 beats, The bar or 2 bars), on Chord,
Lead Sheet, Licks and Exercises Sightreading. As the music plays, a card covers
what it has reached on the staff line playing, up to the end of the beat, of the
next beat, of the bar or of the next bar, so your eyes have to stay ahead of your hands, as in
Étude's read-ahead drill. The lead sheets draw a card over the line, chord symbols
included, from its start to just before the first note not covered (reaching into
the next bar, or the start of the next line, with 2 beats near a bar line, and
with 2 bars the whole next bar); the
chord chart hides the chords of its row up to the same point. The setting is the
same for every screen and kept on the device (`src/exercises/readAhead.ts`). It is
not offered on the endless line of chord cards, which scroll past anyway.

### Recordings

**Rec** (Recordings), the first of the bottom bar's buttons (before Chords, Scoring or Practice) on the Chord and Lead Sheet Players, on Chord, Lead Sheet,
Exercises and Lick Sightreading and in Free Improvisation (not on an endless line of
progressions). **Start recording** closes the menu and starts the band from its beginning
(or from the loop) with a take recording; the button's circle turns red and the time shows. **Pause**,
Stop, the end of the song, a start from the beginning, leaving the screen or **Stop recording**
(the band goes on) keeps the take, named after the song and numbered ("Avalon, take 3").

What a take keeps (`studio/src/audio/takeRecorder.ts`). The band's MIDI exactly as it played
(a new style or piano pattern while playing starts a new segment), its speed (the tempo,
Speed up, Adapt the tempo), the mixer as it was, and each key of the MIDI keyboard with how
hard it was struck, timed against the band as it was heard (with the Sync), as the keys are
judged. In wait mode the keys played while the band waits fall where it stands.

Each take is listed, newest first, with its length and date:

- **Listen** makes it into an MP3 (once a visit) and plays it; while it plays, **Pause** and
  **From the start**.
- The **pencil** renames it, the **bin** deletes it (after asking).
- The **download** icon offers **MIDI** (the band and, on a track of their own, your keys, at
  the tempo they were played; the parts muted in the mixer left out), **MP3** and **WAV** (the
  band with the mixer of the take, your keys on the app's piano at the normal level, even if
  Play MIDI keys sound through the app was off).

There is no limit on the number of takes. They are kept in the browser's database (a few
kilobytes a minute), included in **Back up my data** and erased by **Delete all my data**.
The app asks the browser to keep its data even when the device runs short of room
(`navigator.storage.persist`), and the menu warns when less than 200 MB is left or 90% of the
room the browser gives is used. The players also take a MIDI keyboard for this (the MIDI
keyboard menu of the top bar).

### Mistakes per bar and adaptive tempo

**Display > Mistakes per bar** (on by default), in Chord, Lead Sheet, Exercises and
Lick Sightreading (over a song, not on an infinite line). A strip over the sheet, one cell per written bar, turns red where you miss,
stronger the more you missed there during the play-through (every chorus counts). Chord
Sightreading counts the chords missed; Lead Sheet Sightreading counts what **Scoring**
checks. The melody notes missed or played wrong, the chords missed, or both. **Loop the
hardest bars** sets the Practice loop to the stretch of up to 4 bars with the most
mistakes. The strip stays at the top while the sheet scrolls.

**Practice > Adapt the tempo**, below Speed up on the screens that judge a MIDI keyboard
(not on an endless line). At the end of each chorus the tempo goes up 5% when you
played 92% of it right or more, and down 5% under 70% (2 bpm at least; a chorus with
fewer than 4 chords and notes judged changes nothing). Add a chorus or two so there is
a next chorus to play at the new tempo.

### MIDI keyboards

| Where | MIDI support |
|---|---|
| Chrome, Edge, Opera (desktop) | yes (Web MIDI) |
| Firefox (desktop) | yes, after allowing the site |
| Safari | no |
| Android and iOS apps | yes, USB and Bluetooth, through the app's own plugin ([mobile apps](MOBILE.md)) |

In a browser, Web MIDI needs a secure page (`localhost` or HTTPS); the
*Connect MIDI keyboard* button asks for access to the devices.

### Edit Song and Pattern Creator

Chord Sightreading, Lead Sheet Sightreading and Free Improvisation have **Pattern Creator** and
**Edit Song** in the top bar (in More on phones) while a song is on the stand. Each opens the
song in a player (the Lead Sheet Player for a lead sheet, the Chord Player otherwise), in its
Pattern Creator or its editor. A button there, **← Chord Sightreading** (or the screen it came
from), goes back with the song as edited (or saved as a new song) and, from the Pattern
Creator, the style once it is saved. The styles saved in the Pattern Creator are in every
screen's Style menu.

## Lead Sheet and Exercises Sightreading

Connect a MIDI keyboard, choose a lead sheet (Lead Sheet Sightreading) or an
exercise (Exercises Sightreading), and play its melody while the band plays
the chords. The two screens are one screen in two modes and work the same. The sheet is the one of the Lead Sheet Player. The
playing note is highlighted and the sheet scrolls by itself (Display → Sheet
auto-scroller On/Off).

### Songs and the band

| Control | Choices |
|---|---|
| Mode | **Pick a song** or **Random song** (Lead Sheet Sightreading: a random lead sheet, if you like one holding a chosen progression, offered when at least one lead sheet holds it, with how many), **Pick an exercise** or **Random exercise** (Exercises Sightreading) |
| Songs | Lead Sheet Sightreading: the 1,479 shipped lead sheets (OpenEWLD and Nottingham) and every saved tune with a melody. **Import** MuseScore MusicXML files or a PPC .json export: they are saved for the Lead Sheet Player too |
| Exercises | Exercises Sightreading: six example exercises (one per category), your own presets, and the 175 licks of the [lick database](LICKS.md). **Build exercise** opens the [exercise builder](#the-exercise-builder) |
| Style, piano pattern | as in the players |
| Key | the song's key, a random key, or any key; the sheet is redrawn in that key |
| Tempo, choruses, Practice | as in the players (loop, keys, speed up); keys and speed-up apply without starting over, as in Chord Sightreading |
| Substitutions | as in the players: the band plays the chosen substitutes (in blue on the sheet; with Check > Both, the left hand plays them), never under a melody note of a beat or more it clashes with |
| Mixer | the same strips on every screen (bass, piano, melody, drums and Keyboard). Each screen mutes at first what it doesn't need. Here the melody is muted when the melody is scored, the piano when the chords are, and the Keyboard too since your keyboard makes its own sound. A change of Scoring sets those parts again. A part you turn on or off yourself stays that way on this screen. The **Melody** button opens the menu of its instruments, the one playing ticked. The levels, the master volume and the Sync are the same on every screen. There is no metronome strip |

**The MIDI keyboard menu.** Once a keyboard is connected (or being looked
for), the top bar's button shows its name and opens a menu. **Delay check**
(opens the Mixer, where the check measures the whole delay, the app's sound
reaching you, through the speakers or Bluetooth headphones, plus your MIDI keys
reaching the app; the Sync is set to make up for both),
**Play MIDI keys sound through the app** (turn it on if the keyboard has no
speaker or is muted. It is the Mixer's Keyboard strip, kept for each screen. It
starts on in the Chord Player, the Lead Sheet Player and Name the progression,
and off where your keys are judged) and **Disconnect** (the keyboard is
ignored until Connect is pressed again).

**Display > Next chorus preview** (on by default, in every player and
sight-reader, for chord charts and lead sheets) shows the next chorus's first bar
faded after the last bar, as below; Free Improvisation shows its chords only.
Each mode keeps its own Display settings.

The sheet is drawn for reading time at a glance. The bars of each staff line
have the same width, whatever their number of notes (abcjs spaces notes by
their count; `studio/src/ui/evenBars.ts` stretches or narrows each bar after
drawing, a crowded bar keeping at least 70% of its width). While another
chorus follows (several choruses, no Practice loop), the first bar of the next
chorus is written faded after the last bar, in its key (with Practice > Keys, the
new key signature shows). You see where the music goes before the sheet goes
back up. It is not judged.

**Play from the beginning** starts the judging again. The colours of the notes
played before are cleared, and the clock of the song being replaced cannot mark
the new play-through's notes missed while the new one loads.

The notes you play sound through an acoustic piano (the Salamander Grand Piano) when
**Play MIDI keys sound through the app** is on in the MIDI keyboard menu. Swing and Blues play
eighth-note "ands" late, and the notes are expected where the band swings them.
A beat written in sixteenths is not swung. Its four sixteenths stay even in
every style (moving only its "and" would make them uneven).

### The exercise builder

Exercises Sightreading writes its exercises from a few settings
(`studio/src/exercises/builder/`, the kinds in [LICKS.md](LICKS.md#exercises)).
**Build exercise**, above the list, opens the builder on the exercise on the stand (or on
major triads, when the stand is empty):

| Setting | Choices |
|---|---|
| Kind | Arpeggios, Scales, Lines through a progression, Approach notes, Intervals, Rhythm, Baroque preludes, Technique ([below](#technique)) |
| The kind's settings | the chord and its notes, the note to start on, the direction; the scale and its pattern, one or two octaves; the progression and the line; the chord and the approach; the interval and the order; the rhythm figure; a prelude's section, mode and right hand ([below](#baroque-preludes)); and for most kinds the rhythm (quarter notes, eighth notes, triplets) |
| Key | the key it starts in |
| Then | stay in the key, or move up a half step, a whole step, a minor 3rd, a fourth (the cycle of fourths) or a fifth; arpeggios can also go through the diatonic chords of the key. A move that comes back to its first key before twelve (whole steps after 6 keys, minor 3rds after 4) goes on a half step higher, so twelve keys are always all twelve (in minor 3rds: C E♭ F♯ A, D♭ E G B♭, D F A♭ B). An exercise in one key is written in it, with its key signature |
| Keys | how many keys it goes through: 2, 3, 4, 6 or all 12 |

The keys it goes through are listed under the settings ("Played in: C, F,
B♭..."). An interval exercise has no chords, so its settings say what they do
there. **First note** (the lower note of the first pair), **Next pairs start**
(on the same note, or a half step, a fourth... higher each time) and
**Pairs** (how many). A scale pattern shows its notes in scale degrees. 1-2-3-5
plays 1 2 3 5, then 2 3 4 6, then 3 4 5 7... from every note of the scale.

Each change writes the exercise again on the stand, titled from its settings
("Dominant 7th chords in fourths: 1-3-5-7 up"). A setting that does not fit
the others is set to one that does (a triad has no 7th to start on).

**Presets.** Give the exercise a name (or keep the title) and **Save as a new
preset**. It is listed under its category with the examples, and kept in the
browser. On one of your presets, **Save changes** saves its new settings or its
new name, and **Delete preset** deletes it (after asking). The six examples can
be deleted too. They are only hidden, and **Restore all default songs** (main
menu) brings them back.

A [lesson step](LESSONS.md) that plays an exercise builds it from the settings
in its link. Its settings are locked (the builder shows them greyed out), as
the step asks for this exercise.

#### Technique

The pianist's standard rudiments, for one hand at a time, in any key and through the
keys, with no fingers written (`studio/src/exercises/builder/technique.ts`,
adapted from Étude's technique exercises, MIT No Attribution; Étude's I-IV-I-V-I
cadence is left out). They are played straight at a steady tempo (quarters 100 BPM,
eighths 92, dotted and snapped 80, triplets 72, sixteenths 66) over the Baroque
band's quiet held tonic chord (none under the chromatic scale and Hanon), and listed
under **Technique**; the example plays the major scales round the circle of fifths.

| Setting | Choices |
|---|---|
| Exercise | Five-finger pattern (1-2-3-4-5-4-3-2, twice), Scale (up to the top note and back), Arpeggio (the root-position triad), Broken chords through the inversions (1 3 5 3, 3 5 8 5, 5 8 10 8, 8 10 12 10, and back), Chromatic scale, Hanon No. 1 (up from each step of the major scale, 1 3 4 5 6 5 4 3, then down), Trills between neighbouring fingers (1-2, 2-3, 3-4, 4-5, a bar each) |
| Scale | Major, Natural minor, Harmonic minor, Melodic minor (rising with its 6th and 7th raised, falling natural); the other exercises offer Major and Minor |
| Hand | Right hand (from the tonic nearest middle C, from A♭ up an octave lower) or Left hand (an octave lower; two octaves from C2 to B2), written in the treble or bass clef by its range |
| Range | One or two octaves (scale, arpeggio, chromatic scale, Hanon) |
| Rhythm | Quarter notes, Eighth notes, Eighth-note triplets, Sixteenth notes, Dotted (long-short), Snap (short-long) |

In minor keys the raised 6th and 7th are spelled on their own letters
(B♯ in C♯ minor, F𝄪 in G♯ minor), as in every minor-key lead sheet.

#### Baroque preludes

The kind of Unit 11 of the Lessons ([LESSONS.md](LESSONS.md#baroque-improvisation-unit-11)),
in `studio/src/exercises/builder/baroque.ts`. A section of a figuration prelude in
the style of J. S. Bach, a chord a bar, played straight and slowly (60 BPM) by a
band of its own (a piano bass held for each half bar, a soft hi-hat on each beat,
held chords). **Baroque**, also a style of every menu. Its piano patterns are
Held chords (the band's own comping), **Basso continuo** (a chord in the right
hand with each beat, as the thoroughbass treatises of Gasparini and Heinichen
teach the keyboard player) and **Arpeggio (Bach's figure)** (an eighth's rest,
then the triad broken upwards in sixteenths, as in the Prelude in C major). Both
are written for each meter rather than fitted from 4/4. In 3/4 the continuo
strikes three chords and the figure runs through the whole bar (as in the
Prelude BWV 999), in 5/4 it starts again after three beats, in 6/8 the chord
falls on each dotted quarter and the figure starts on each one.

| Setting | Choices |
|---|---|
| Section | Opener (C, D−7/C, G7/B, C: the opening of Bach's Prelude in C major, a ii-V-I over the tonic), Opener over a pedal (C, D−7/C, G7/C, C), March in fifths (Cmaj7 Fmaj7 Bø7 E−7 A−7 D−7 G7 C, the diatonic cycle), Stretched cadence (D−7, C/G, G7sus, G7, C), Ending over a pedal (C, C7, F/C, G7/C, C), Cadence and ending, Whole prelude (the opener, four links of the march, the cadence and the ending: 17 bars), Falling bass (C G/B A− E−/G F C/E D−7 G7 C), Rising sequence (the Monte: C C7/E F D7/F♯ G G7 C), ii-V-I (C D−7 G7 C), Trip to the dominant key and back (the tonic heard as IV of the new key, then the march home), Path to a neighbouring key (the opener, the path, the opener in the new key), Journey round the neighbouring keys (from C: G, A minor, F, D minor, then the cadence and the ending at home; from C minor: E♭, G minor, F minor, A♭) |
| To | for a path: the dominant key, the subdominant key, the relative key, the relative of the dominant, the relative of the subdominant |
| Path | for a path or a journey: by a ii-V-I (the new key's ii-V-I), or by the march in fifths (the roots fall in fifths on the notes of the new key, each with its own 7th chord, until its V7; from the new key's 5th degree, once round the circle) |
| Mode | Major or Minor; in minor the same plan with the minor chords (A−, Bø7/A, E7/G♯, A−), its leading note raised, and the last chord major (a Picardy third) |
| Right hand | Block chords (the staff writes the top voice, a whole note a bar), Broken chords up and back (low, middle, top, middle in eighth notes), Bach's figure (an eighth rest, then the three voices up twice in sixteenths, each half bar), Broken chords with a neighbour note (low, middle, top, the note a step above the top, top, middle, low, middle); or two voices, the staff writing the upper one: a 3rd turned into a 6th (two notes of the chord a 3rd apart on beat 1, the same notes as a 6th on beat 3), with passing notes (the scale's note between the 3rd's two notes), four notes to the next chord (and a note a step from the next chord's first note) |

The builder lists the section's chords under the settings ("Chords in C minor:
C−7 F−7 B♭7..."). The chords are spelled in the key (G♯, not A♭, in A minor). The
right hand plays three voices over the bass, worked out from chord to chord:
each chord gets every note it needs (root, 3rd and 7th, the bass of a slash chord
in the bass), a seventh chord takes its 5th or doubles its root, whichever lets
the voices move least, and the top voice stays near where it began, so the hand
keeps one shape (Bach's opener comes out as he wrote it, the top voice E, F, F,
E). The last bar rolls the chord and holds it. The neighbour note is the step
above in the key, or the chord's own note when the chord brings one (B♭ over C7),
never an augmented 2nd. In two voices, each chord's 3rd is the pair of its notes
nearest where the upper voice was (a step away rather than the same note), the
upper note between G4 and C6, so the 6th stays above the bass; a passing note
going down comes from the natural minor, a note approaching from below from the
melodic minor. A whole prelude in one key is written in its key
signature (A minor, no sharps or flats); one going through keys is written in C,
each key spelled by its chords.

### How notes are judged

The reading settings are in the **Scoring** button, next to Practice and Mixer:
in the bottom bar on very wide screens, and in its **Settings** panel on screens
up to 1,759 px wide (most laptops, tablets and phones), so the sheet keeps the page.

**Check** says what is judged:

| Check | What you play | What is judged |
|---|---|---|
| Melody only (default) | the melody | the melody's notes, as below |
| Chords only | the chord symbols | each chord, in any voicing, inversion or rhythm |
| Melody and chords | the melody with the right hand, the chords with the left | both, each with its own score |
| Melody, hands together | the melody with both hands, an octave apart | each note, once per hand |

A chord counts once every required note of it has been played during the time
it sounds, held together or one after the other (a broken chord, a comping
rhythm, a walking bass). The rules of [Chord Sightreading](#scoring) (the 5th of
a four-note chord may be left out; for a slash chord the bass must be the
lowest note), except that other notes are left out rather than refused, so a
melody or passing notes played with it don't spoil it. The chord symbol turns
**green** when the chord is played, **red** when its time runs out first.
With Melody and chords, each key is given to a hand ([below](#which-hand-played-a-key)):
a key of the left hand that is not the melody note due goes to the chords and is not
a wrong melody note, nor is a chord note the right hand adds under the melody note it
holds. A key of the right hand that is not the melody note due is a wrong note, even
when it belongs to the chord.

#### Which hand played a key

`studio/src/exercises/handSplit.ts`, used by the melody screens and Free Improvisation.
As in PianoBooster, a split point divides the keyboard (there it is middle C unless
set); here it follows the music, and what each hand is doing decides first:

1. The melody note due (the melody screens) is the right hand's, wherever it is.
2. A hand spans a 10th at most from the keys it holds. A key out of one hand's reach
   is the other's. A key above every key the right hand holds is the melody's new top;
   below every key the left hand holds, the new bass.
3. Otherwise the evidence is weighed. Below the split point the left hand, above it
   the right, more surely the further away; the hand whose last note (the last bass
   note, the last melody note) is nearest; the chord's bass note low down is the left
   hand's; a note of the chord a 3rd, 7th or 10th above the bass (the left hand's lowest
   key held, or its last note) leans to the left hand's voicing, strongly while the left
   hand holds the bass (a chord or colour note under the melody does not, the right hand
   plays those too); a key above the melody note due leans right.

The split point starts at middle C (Free Improvisation) or just under the written
melody (its lowest notes, at middle C at most), and after each key moves a fifth of
the way towards the middle between the last bass and melody notes, never past either
hand, between G2 and C5.

**Left hand** (shown when chords are checked) says what each chord wants from
the left hand. The stages of learning a song's left hand
(`LEFT_HAND_STAGES` in `studio/src/exercises/sightReading.ts`). A key struck up
to the timing window before a chord counts for that chord.

| Left hand | A chord counts when |
|---|---|
| Bass note only | its bass (the root, or the note after the slash) is played |
| Whole chord, any rhythm (default) | every required note is played, as above |
| Whole chord on each beat | every required note is played, with a key near each of its beats |
| The piano pattern's rhythm | its bass is among the notes, with a key near each attack of the band's piano (its pattern, or its comping) |

**Melody, hands together** asks for each note twice. The written note and the
same note an octave below (with Any octave, any two octaves of it), for scales
and arpeggios with both hands. Each hand's note counts in the score.

For the melody, every written note gets a window around its start (`TIMING_WINDOWS` in
`studio/src/exercises/melodyReading.ts`):

| Timing | Window, each side |
|---|---|
| Easy | 0.4 beat |
| Normal (default) | 1/4 beat |
| Strict | 1/8 beat |

- A window never reaches past half the gap to the next or previous note, so
  fast runs stay fair. A key always belongs to the nearest note.
- A key with the right pitch inside the window makes the note **right**
  (green).
- A key with a wrong pitch marks the note **wrong** (orange), but it can still
  be put right by the right key before the window ends.
- A note not played when its window ends is **missed** (red).
- A key pressed where no note is due is an **extra key**.
- **Any octave** (on by default). A note played in another octave than written
  still counts. Turn it off and only the written octave counts.
- Repeats, endings and choruses are followed. Each pass through a bar is judged
  again, and the colours show the last pass.
- Without a MIDI keyboard you can still listen; nothing is counted.

### The score

The line under the settings shows, for the play-through so far, the notes right,
wrong notes, missed notes, extra keys, the percentage of judged notes played
right, and the average timing of the right notes in milliseconds (early or
late); when chords are checked, the chords played and missed and their
percentage. The bar readout adds what was right out of what was judged. It starts again with each play, and whenever the sheet changes (key,
choruses, a Practice loop). What leaves the sheet as it is goes on from where
the band is and keeps the score. A new style or piano pattern (the notes still
to come are judged where the new style swings them), Timing and Any octave
(the notes still to come are judged the new way), Check and Left hand (what is
still to come is judged as now checked).
Practice > Keys and the speed-up go on from where the band is and keep the
score. The notes still to come are judged in their new keys.

MIDI keyboards work as for Chord Sightreading ([MIDI keyboards](#midi-keyboards)).

## Lick Sightreading

Choose where the chords come from and a lick. The lick is written over every
chord, as a lead sheet, and you play it on a MIDI keyboard with the band. Notes
are judged and scored as in [Lead Sheet Sightreading](#how-notes-are-judged), with
the same Check, Timing and Any octave settings (the Scoring button). The
lick picker sits above the sheet, with the lick's source and chord on the line
below it. **Practice weak spots** (home screen) opens it on a 12-bar drill played 3
times. The lick and line that suit your melody weak spots (triplets, leaps...), or
that write most often the note you play wrong (B for B♭).

### Chords and licks

| Control | Choices |
|---|---|
| Chords | **Pick a song** (chord charts: search the ChoCo catalog, or your own saved chord charts; **Import** iReal Pro charts or a PPC .json export, saved for the Chord Player and Chord Sightreading too; lead sheets are not offered), **Random song** (a catalog song, if you like one containing a chosen progression), **Infinite progressions** (an endless line of catalog progressions in 7th-chord versions, as in [Chord Sightreading](#infinite-progressions), in chunks of 12 progressions that follow one another without a break (the band never plays an ending between them); the score goes on across chunks. Each new sheet starts at the top with a bar of rest while the band plays, so there is time to look back up before the lick starts again) |
| Licks | check boxes, like the Progressions filter: the playlists of one-chord licks of the [lick database](LICKS.md) (133) to offer, vocabulary and licks from standards over a major, minor, dominant or diminished chord; none checked offers them all. Kept on this device |
| Lick | one lick of the checked playlists, listed by playlist; **Random lick** picks any of them (licks of two bars over one chord, such as *Blue third*, cross the song's chord changes and follow them) |
| Rest between licks | Off: the lick starts again on the bar line after it ends. On: a rest as long as the lick comes first |
| Style, piano pattern, key, tempo, choruses, Practice, Substitutions, Mixer | as in Lead Sheet Sightreading (no key choice, Practice or Substitutions in infinite mode: the key changes with the progressions). With Substitutions, the lick stays as written over the written chords, and a substitute is left out under a lick note of a beat or more it clashes with. A new style or piano pattern goes on from where the band is, in infinite mode too, and the lick's eighths then swing as the new style does |

The first lick starts on the first full bar. Notes over N.C. are left out.

### How the lick follows the chords

The lick is read as a **shape** relative to its own chord
(`src/exercises/lickReading.ts`):

1. Each chord has seven **slots**, the root, 9th, 3rd, 11th, 5th, 13th, 7th, as its
   scale alters them (`chordSlots`). Slots 1, 3, 5 and 7 are always the chord
   tones.

   | Chord | Slots (semitones above the root) |
   |---|---|
   | major, 6th, major 7th | 0 2 4 5 7 9 11 (#11 with a written #11) |
   | minor, minor 7th | 0 2 3 5 7 9 10 (Dorian) |
   | minor 6th, minor-major 7th | 0 2 3 5 7 9 11 (melodic minor) |
   | dominant 7th | 0 2 4 5 7 9 10 (Mixolydian; #11 and b13 when written) |
   | dominant with b9 | 0 1 4 5 7 8 10 (Phrygian dominant) |
   | altered dominant (alt, #5, #9) | 0 1 4 6 8 8 10 (b9, #11, #5 = b13) |
   | half-diminished | 0 1 3 5 6 8 10 (Locrian) |
   | diminished 7th | 0 2 3 5 6 8 9 (whole-half) |
   | augmented | 0 2 4 6 8 9 11 |
   | sus | 0 2 5 5 7 9 10 |

2. Each note of the lick becomes a slot of its chord in some octave, plus a
   chromatic step when it lies between two slots (counted from the slot above:
   a chromatic note is most often an approach from below).
3. Each note is then written on the chord **sounding at its start**, with that
   chord's slots. "The Lick" (C D Eb F D Bb C over C-7) reads C D E F D B C over
   C^7, and over D-7 G7 it starts D E F G on D-7 and goes on A F G on G7 when
   the chord changes in the middle of the lick.
4. When the chord changes, the new chord's root is taken in the octave that
   puts the next note closest to the note before, so the line stays smooth; a
   new lick starts around middle C. Notes are kept between C3 and E6.
5. A note held over a chord change keeps its pitch.

Over its own chord a lick comes back unchanged (the tests check every
one-chord lick of the database).

A V going to the next chord takes that chord's scale, as in Free Improvisation:
over a V (a major triad or a 7th, nothing altered) going up a 4th to a minor
chord, the lick's 9th and 13th are flat (G7 to Cm, A♭ and E♭); going to a major
chord, its 7th is flat, even over a triad (G to C, F).

## Free Improvisation

The band plays a chord chart (**Pick a song**, the shipped lead sheets, whose
melody is left out, the ChoCo catalog or your own charts; **Random song**; or
**Infinite progressions**, as in Chord Sightreading) and you improvise on a MIDI
keyboard. Nothing is right or wrong. Every key is written out on the chart as
you play (`writeLine` in `studio/src/exercises/improvisation.ts`), and the page
starts again at each chorus (each sheet of an infinite line).

**Practice** works as on the other screens over a song. Loop some bars (Choose
bars, then tap the first and the last on the sheet, or a section), go round the
keys from chorus to chorus (the notes are written in each chorus's key) and speed
up each chorus. On an infinite line there is no loop and no keys (each
progression brings its own key). Only Speed up, a little faster at each new
sheet. Wait mode, Read ahead and Adapt the tempo are for the screens that judge
what you play, so they are not offered here.

- Keys are written on a grid. Sixteenths in a straight style, eighths in a swung
  one (the swung "and" is written as an eighth). A bar played twice in a chorus
  shows its last pass.
- Only the melody is written. The keys of the left hand (the bass and the chords,
  told apart as [above](#which-hand-played-a-key), the split point starting at middle
  C) are not, and of the right hand's keys struck together only the highest. A note lasts
  until its key goes up or the next note starts; a held key grows with the band.
- Notes are written in the key of the song, so they are spelled with its
  sharps or flats.
- Every bar of a staff line keeps the same width while notes are written into
  it (a crowded bar is narrowed rather than widened), so the sheet does not
  move as you play; only the notes inside a bar are spaced again. Melodic
  Dictation's sheet does the same as you write notes.

Each note is coloured after the note coloration of Impro-Visor, on the chord
sounding where it starts, and the line under the sheet counts each kind (with
its share) (`studio/src/exercises/toneColors.ts`):

| Colour | Kind | Over C7, in the key of F |
|---|---|---|
| black | chord tone | C E G B♭ |
| green | colour tone: another note of the chord's scale, except the 11th over a major 3rd (it clashes with it), or a note of the key's major pentatonic, minor pentatonic or blues scale (a minor key: its minor pentatonic and blues scale) | D A, and F A♭ B... |
| blue | approach tone: a short outside note followed by a key a half step away on a chord or colour tone; it turns blue when that key is played | D♭ then C |
| red | outside: none of these; a note of a beat or more on a strong beat (1 or 3 in 4/4) stays red even when it resolves | D♭ held on beat 1 |

The chord's scale (`chordScale`) is read from its symbol, with two corrections
from the chord after it:

| Chord | Scale |
|---|---|
| major | major (Lydian with ♯11) |
| dominant 7th | Mixolydian (the written alterations choose: ♭9 Phrygian dominant, ♯11 Lydian dominant, ♭13 Mixolydian ♭13, alt or ♯5 or ♯9 altered) |
| a V (major triad or dominant 7th, nothing altered) going up a 4th to a minor chord | Mixolydian ♭9 ♭13 (G7 to Cm: G A♭ B C D E♭ F) |
| a V going up a 4th to a major chord, even a triad | Mixolydian (G to C: F natural) |
| minor 7th | Dorian |
| minor 6th, minor-major 7th | melodic minor |
| half-diminished | Locrian ♮2 |
| diminished | the full diminished scale, 8 notes (whole step, half step) |
| sus | Mixolydian |
| augmented | Lydian augmented |

The key of each bar is the chart's, changed where the chart marks a key change
(`barKeyCentres`). A lesson song's scale map also lists the passages where the
song moves to another key without the chart marking it (Tea for Two going up a
major 3rd, the D Dorian of the Modal Study), so the key's scales follow the song. On an
infinite line, each bar takes the key of the progression playing at its
downbeat (`lineKeys`).

A tap on a bar, or the **Chords** button of the bottom bar, opens the **chord
helper** (with **Follow the chord playing**). Its chords on a keyboard with the
scales to improvise with, best first (the chord's scale where it is, also for a
bar left blank, where the chord carries on; its pentatonic; the key's scales,
with the lesson map's key passages; other good choices), as in the players
(`studio/src/exercises/scaleSuggestions.ts`). The **Substitutions** button (songs,
not an infinite line) has the band play chord substitutions, as in the players:
the sheet and the chord helper show them, with the substitutes' own scales
(Lydian dominant over a tritone substitution), and a change goes on from where
the band is, the page kept. For a lesson song, the song's
**scale ideas** for the part being played (**Show all** lists every part) sit
under the sheet, from its scale map (`studio/src/lessons/scaleMaps.ts`,
[LESSONS.md](LESSONS.md#scales)).

**Lesson scales only** (under the colour counts, kept on the device, on by
default) appears where the step suggests notes. A lesson song with a scale map,
or the chords of a lesson's exercise (Unit 11's two voices). With it on, a note
that is not a chord tone is green only when it is one of the suggested notes
over the chord sounding, and red otherwise (it can still turn blue as an
approach tone); off, the general colours above apply. The suggested notes
(`studio/src/exercises/suggestedNotes.ts`) are the scales of the map's ideas
for the part being played that apply to the chord. An idea for the whole part
applies to every chord, one naming chords ("over the {7}7 bars") to the chords
on those roots, one "going to" a chord only when that chord follows; a scale's
name is read from the idea ("{0} major pentatonic, or {0} blues scale", chord
tones listed, "Mixolydian of each" dominant). Where no idea applies, the general
colours apply. An exercise suggests the scale of the key in force (harmonic minor
in a minor key).

Keys in the count-in are not written. Opened from a lesson, the band's piano
starts muted so your left hand is heard.
