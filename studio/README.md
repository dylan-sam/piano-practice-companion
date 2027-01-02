# The app (Studio)

The web app of the project, and the base of the Android and iOS apps. It is a
modified version of [OpenStand](https://github.com/canbmaj7/openstand),
revision `9d49d2ae3b49e3960c099754814f987e2192955b`, integrated on 2026-11-03.
OpenStand's copyright notices and its [AGPL-3.0-or-later license](LICENSE) are
kept.

**Changed from OpenStand:** song search in the ChoCo catalog and chart
conversion, the project's seven styles and their piano patterns, the two
exercises, the Display menu, Android and iOS apps, a link to the source code,
and lead sheets (a melody over the chords, drawn with abcjs), and the removal of
OpenStand's example songs, telemetry and submission action.

**Taken from later OpenStand versions** (checked against its history up to #239,
2026-12-23; re-written in this code, which has moved far from OpenStand's). Random
keys (#124), the export ideas (#1, #70, #122, #126), the sheet sizes (#80), the chords
played as written (#199, C-b6, C^7#11, C^13, C-11, C7b5, C7susb9, and no natural 13 on
a 7b9 or 7#9 unless written; C11 is a 9sus4 chord), the drummer's head on the
hi-hat, the walking bass that breathes and
the recorded double bass and drums (#200, #239), and the drawing four times a beat
(#229, with the highlighter under the writing and the level meter moving rather than
resizing, #239). See [The band](#the-band) and [Drawing while playing](#drawing-while-playing).

- [Screens](#screens)
- [Styles and piano patterns](#styles-and-piano-patterns)
- [Charts on screen](#charts-on-screen)
- [Lead sheets](#lead-sheets)
- [The Display menu](#the-display-menu)
- [Tunes and playlists](#tunes-and-playlists)
- [The band](#the-band)
- [Drawing while playing](#drawing-while-playing)
- [Playback without clicks](#playback-without-clicks)
- [Building and running](#building-and-running)
- [Code map](#code-map)
- [Licenses](#licenses)

## Screens

| Screen | Address | Code |
|---|---|---|
| Main menu (the home screen), and the menus of its areas | `/`, `/play-along`, `/ear-training`, `/sightreading`, `/improvisation`, `/games` | `src/Home.tsx` (`Menu`, texts in `MENUS`): today's lesson (`src/lessons/TodayLesson.tsx`, loaded after the screen is drawn), the statistics (`src/PracticeStats.tsx`, worked out in `src/library/practiceStats.ts` from the practice log `src/library/practiceLog.ts`: time and answers per day by area, a screen opened from a lesson step counting under Lessons, Free Improvisation counting each chorus's notes inside the harmony; the chords missed in Chord Sightreading, the answers of Name the progression, and the mistakes of Survival and Invaders, `src/game/mistakes.ts`), the tiles (icons in `src/ui/Icon.tsx`), Appearance (`src/ui/Appearance.tsx`) |
| Chord Player (Studio) | `/play-along/chords` | `src/App.tsx` (`mode="chords"`) |
| Lead Sheet Player | `/play-along/lead-sheets` | `src/App.tsx` (`mode="lead"`) |
| Name the progression | `/ear-training/name-the-progression` | `src/exercises/NameProgression.tsx`, questions in `public/exercises/name-progression.json` |
| Melodic Dictation | `/ear-training/melodic-dictation` | `src/exercises/MelodicDictation.tsx`, excerpts and answers in `src/exercises/melodicDictation.ts`; notes are written on the staff with `src/ui/useStaffInput.ts` (places on the staff in `src/music/staff.ts`) |
| Chord Sightreading | `/sightreading/chords` | `src/exercises/ChordSightreading.tsx`, voicing drills in `matchesVoicing` (`src/exercises/sightReading.ts`) |
| Lead Sheet Sightreading | `/sightreading/lead-sheets` | `src/exercises/MelodySightreading.tsx` (`kind="lead-sheets"`), note judging in `src/exercises/melodyReading.ts` |
| Exercises Sightreading | `/sightreading/exercises` | `src/exercises/MelodySightreading.tsx` (`kind="exercises"`); the exercise builder in `src/exercises/builder/` (`exerciseBuilder.ts` settings, titles and charts, `exerciseMusic.ts` chord tones and lines, `baroque.ts` the Baroque prelude sections, the paths to neighbouring keys, their voice leading, figurations, two voices and grand-staff pictures, `lickCharts.ts` charts from notes, `ExerciseBuilder.tsx` its panel, `exercisePresets.ts` the examples and the person's presets, `eartraining:exercise-presets`) |
| Lick Sightreading | `/sightreading/licks` | `src/exercises/LickSightreading.tsx`, the lick over the chords in `src/exercises/lickReading.ts`; the melody screens share `useMelodyJudging.ts` and `ReadingControls.tsx` (the Scoring button of the bottom bar); the left-hand stages are `ChordJudge` options (`src/exercises/sightReading.ts`), text helpers in `readingText.ts` |
| Free Improvisation | `/improvisation/free` | `src/exercises/FreeImprovisation.tsx`, the keys written out in `src/exercises/improvisation.ts`, coloured by `toneColors.ts`; Practice (`ui/Practice.tsx`, `endless` on an infinite line: Speed up only); a lesson step's `exercise` (a Baroque prelude) is played as chords alone |
| Lessons, a step's page | `/lessons`, `/lessons/step?id=` | `src/lessons/`: the program (`program.ts`), a step's page (`LessonStepPage.tsx`: its theory cards in `theory.ts` drawn by `TheoryPictures.tsx` in the step's key or the key chosen, texts included, or as Roman numerals with `theoryMusic.ts`, then what to do as a list with the pictures of what to play from `stepPictures.ts` and `songExcerpt.ts`, heard with `listen.ts`, the engraver shared in `src/ui/abcjsLoad.ts`; chord symbols in the texts written for reading by `src/music/chordText.ts`), the links that set screens up (`lessonLink.ts`, `useLessonSong.ts`, `useLessonOverride.ts`), the intros and endings added to a song for a step (`introEndings.ts`), targets that tick a step (`useLessonGoal.ts`), progress (`useLessonProgress.ts`), the songs' scale maps (`scaleMaps.ts`, shown by `ScaleMap.tsx`), the screen (`Lessons.tsx`) |
| Survival | `/games/survival` | `src/game/survival/` (`survival.ts` the rules, `SurvivalGame.tsx` the screen, `survivalArt.ts`); [docs/GAME.md](../docs/GAME.md#survival-survival) |
| Interval & Chord Invaders | `/ear-training/invaders` | `src/game/invaders/` (`invaders.ts` the rules, `InvadersGame.tsx` the screen) |
| Runner, falling notes | `/sightreading/chords?reader=runner`, `/sightreading/lead-sheets?reader=falling` | Chord and Lead Sheet Sightreading with a game reader: `src/game/runner/RunnerView.tsx`, `src/game/falling/` (`FallingView.tsx`, `useFallingReader.ts`), the Sync and its Delay check under them in `src/game/GameSync.tsx`; opened from the Games menu, the reader is on for that visit only (`readerFromAddress` in `src/ui/display.ts`) |
| My studio, achievements | `/studio-room`, `/achievements` | `src/game/StudioRoom.tsx` (the shop in `shop.ts`, the room drawn by `roomLayout.ts`), `src/game/AchievementsPage.tsx` |

**Themes** (`src/ui/theme.ts`, kept under `eartraining:appearance`). The root
carries the theme in `data-style` (`jazz`, the default, `watercolour`, `cartoon`
or `sober`) and the mode in `data-mode` (`light` or `dark`). `index.css` holds
Sober (the root's variables in dark mode, `:root[data-mode='light']`).
`src/themes.css` holds the other three themes, their palettes, fonts, shapes
and decorations (the album-cover tiles, the watercolour stains and paper grain, in dark mode opaque
gouache stains in bright colours, in the tiles' corners and, sized by `--stain` to fit the
empty margins of the home screen and the menus, at the page's edges (never over anything),
the cartoon outlines and mascot). It is written by `scripts/build-themes-css.py`
(`python3 scripts/build-themes-css.py`, then commit both), which also draws the
stains, grain and mascot as SVGs. The palettes' seven colours are also in `BUILT_IN`, for
the swatches of the Appearance panel. Colours the person changes are kept per
theme and mode (`jazz-dark`, `watercolour-light`, ...). They are set inline on the root, with
the other shades worked out from them (`customVariables`, the secondary text,
lines and controls mixed from the text and the sheet; the text on the accent
black or white by its luminance); with nothing changed, nothing is set inline.
The settings from before the themes (`eartraining:theme`) are read once:
custom colours become Sober's, the rest Jazz in the same mode. The theme is
applied before the first drawing (`main.tsx`, which also imports the themes'
fonts from `@fontsource`). New styles use the theme's `--accent`,
`--accent-2`, `--on-accent`, `--display` (titles) and `--card-radius`; a new
card or control is added to the `CARDS` or `CONTROLS` lists of the script so
every theme draws it.

**Practice log** (`src/library/practiceLog.ts`). Seconds and answers judged by
day and area (play along, sightreading, ear training, improvisation).
`usePracticeClock` (in `Root.tsx`) counts PRACTICE_TICK seconds at a time while
a practice screen is in view and in use clicks and keys are seen there, MIDI
notes (`useMidiKeyboard`, on the app's one MIDI connection `midiConnection.ts`) and the band playing (`usePlayer`) call
`markActivity`. Answers are counted by `countAnswer` (Name the progression, Melodic Dictation,
and each chord or note judged on the reading screens), and written every tick.

The back button and a screen's title go up one level (`parentRoute` in
`src/router.ts`). A screen to its area's menu, an area's menu to the main menu.
Import works the same on every screen that offers it (`src/library/importTunes.ts`,
`src/ui/ImportDialog.tsx`). An import is read first (iReal Pro links, a MusicXML
lead sheet, Piano Practice Companion links or a list of them, or a PPC .json export), then saved into
the playlists chosen for its lists (`src/ui/PlaylistTarget.tsx`,
`src/library/playlistChoice.ts`). Charts are saved in the one library of saved
tunes, so a chart imported in a sightreader is in the matching player too.

**Playlists** (`src/library/playlists.ts`, IndexedDB table `playlists` of
`src/library/db.ts`, version 2, which turned the old playlist names of the
saved songs into playlists). The default App Playlist is every
shipped lead sheet (not the licks and exercises) and the ChoCo catalog; the
person's playlists are lists of song ids, a song in several, a ChoCo chart
kept on the device once added. A saved song left in no playlist goes to
"Without playlist". Deleting a saved song erases it; deleting a shipped or ChoCo
song, or the whole default playlist, only hides it (`eartraining:hidden-songs`),
so the lessons and exercises keep their songs; Restore all default songs (`src/ui/RecoverAppSongs.tsx`,
main menu) brings them back, with the example exercises deleted (hidden as `exercise:<id>`). The song list (`src/ui/Library.tsx`, the number listed in its search box) shows
one list, shared by every screen (`useShownPlaylist`). The library menu
(`src/ui/LibraryMenu.tsx`) chooses it. It lists the App Playlist, Favorites (a
playlist with its own id, `FAVORITES_ID`, filled by the star of each row,
`toggleFavorite`), Recently opened (`src/library/recents.ts`,
`eartraining:recent-songs`, the last 30 ids) and the person's playlists, each
with its number of songs. The menu makes playlists (+), renames the one shown
(`renamePlaylist`) and deletes it. A row dragged onto Favorites or a playlist adds
the song (`dropSongs`, data type `application/x-eartraining-songs`). From 1760 px
wide the menu is a column of its own and the tune list grows to 460 px.
Its arrow reduces it to a bar of icons (`eartraining:library-menu-reduced`).
Narrower, it folds behind a button (`eartraining:library-menu-open`). The search
(`src/ui/SongSearch.tsx`) has Search by (`src/library/searchBy.ts`, title with
the composer, composer, style or chords, kept as `eartraining:search-by`). Text
searches are forgiving (`src/library/textSearch.ts`, words in any order, accents
and apostrophes ignored, one typo from 4 letters and two from 8, ranked). Chords
are read by `src/library/chordSearch.ts` and found in any key. The last eight
searches are kept (`eartraining:recent-searches`, `src/library/recents.ts`). A song's
playlists are also ticked in Edit Song's Manage playlists
(`src/ui/ManagePlaylists.tsx`, `src/ui/PlaylistPanel.tsx`). The licks and
exercises list their categories instead.
Export (`src/ui/ExportMenu.tsx`, files made in `src/library/songExport.ts`) has
**Export song as...** (a Piano Practice Companion link or an iReal Pro link, copied;
a PPC .json file; a MusicXML score) and **Export playlist as...** (a playlist, the
App Playlist included. A .txt list of PPC links or of iReal Pro links, a PPC .json
file written with `serializeStudioPlaylists`, a .zip of MusicXML scores). MusicXML is
written by `src/formats/musicxmlWrite.ts` (melody, chord symbols, key, meters, repeats,
endings, marks, tempo; the shipped lead sheets read back unchanged, `tests/musicxmlWrite.test.ts`).
Every export is checked against the official MusicXML 4.0 schema (`tests/musicxmlValid.test.ts`,
the schema in `tests/musicxml-schema`, read with `xmllint-wasm`). That covers the shipped songs,
the lesson songs, the Bach parts, the licks, the lesson exercises and a chart with every marking,
zip archives by `src/formats/zip.ts` (stored, no compression; it also reads .mxl files).
Several one-song iReal Pro links imported together go into one playlist, "iReal Pro links".
A new song is saved into a playlist chosen in `src/ui/SaveToPlaylist.tsx`, and so is a song opened
from a Piano Practice Companion link (`receiveShared` in `src/App.tsx`, saved with `saveImport` as a
link import; "Shared with me" is the name first suggested).

Routes live in `src/router.ts` and `src/Root.tsx`. The exercises are described
in [docs/EXERCISES.md](../docs/EXERCISES.md).

## Styles and piano patterns

Each style has its drums, its bass and a menu of piano patterns. Choosing a
pattern replaces the style's own piano comping.

| Style | Default piano | Other piano patterns |
|---|---|---|
| Swing | Swing chord comping | walking bass, stride bass, light stride, ragtime bass, root and open 5th, Type A shells, Charleston: chords, shells, Type A shells, rootless voicings; fourth chords from the 9th |
| Blues | simple boogie | boogie walking bass, boogie walking with chord shells, left-hand shuffle, New Orleans bass, ragtime bass, Type A shells, Charleston: rootless voicings |
| Bossa Nova | Bossa chord comp 1 | bossa bass, Bossa chord comp 2, blocked chords, rootless voicings held, fourth chords from the 9th |
| Latin | Latin montuno (2-3 clave) | Latin chord comping, tango bass, bossa bass |
| Straight Pop/Rock | pop and rock bass | Straight Pop/Rock chord comping, root and open 5th, broken chords |
| Ballad | ascending arpeggio | Ballad chord comping, root and open 5th, broken chords, broken chord with tenths, rolled chords, Type A shells, rootless voicings held, quartal pad, fourth chords from the 9th |

- Every menu lists its patterns in one order (`MENU_ORDER` in
  `left_hand_patterns.py`). Bass lines, then broken and held chords, shells, the
  Charleston rhythm's patterns together, and the jazz voicings last.

- The defaults are the same in the player and in Name the progression
  (`defaultPatternForStyle` in `src/engine/pianoPatterns.ts`).
- Blues has no "chord comping" entry; its patterns are all left-hand figures.
- Baroque (the band of Unit 11's preludes and Bach pieces) offers Held chords (its comping),
  Basso continuo and Arpeggio (Bach's figure), written for each meter (`baroqueSteps`).
- **Walking bass** patterns replace the style's bass line; their chord shells,
  when they have some, play on the piano. Swing chord comping uses the scored
  walking bass.
- Blues and Straight Pop/Rock piano patterns leave out the style's separate
  bass line; the blues walking patterns bring their own bass notes.
- With a Pattern Creator style, the "chord comping" entry plays the comping rhythm
  drawn in the lab.

The patterns, their sources and how they follow the chords:
[PATTERN_AUDIT.md](../PATTERN_AUDIT.md). Their data is built by
`left_hand_patterns.py` into `data/left_hand_patterns.json`.

## Charts on screen

| Situation | How it is drawn | Code |
|---|---|---|
| chords of a bar | share the bar by their beats; a long symbol may take room from a short one | `src/ui/Chart.tsx` |
| chords too wide for their bar | drawn smaller, all by the same factor, down to 45 % (10 % for a bar of more than six chords) | `src/ui/fitChords.ts` |
| chords sharing beats in tuplets (three in four beats, five in a bar) | a bracket with the count over them, as in printed music: up to 7 notes, at most two a beat | `tuplets` in `src/music/chart.ts` |
| a time signature at the start of a line (the first bar, or a change starting a line) | in the margin before the bar line, so the chords keep their room | `src/ui/Chart.tsx` |
| a time signature change inside a line | at the start of its bar | `src/ui/Chart.tsx` |
| a style that swings its eighths (swing above 0.5) | the swing marking (two eighths = a triplet quarter and eighth) under the style at the top left, on chord charts and lead sheets | `SwingMark` in `src/ui/Chart.tsx` |
| upright phones | 2 bars per row instead of 4 | `src/ui/useNarrowScreen.ts`, [mobile](../docs/MOBILE.md) |
| playing a chart taller than the screen (player and sightreader) | once the highlight reaches the middle of the visible area, the sheet scrolls so it stays there: the reading point moves down the row as the highlight runs along it, so the speed follows the tempo and the beats in a row. Scrolling by hand (wheel, swipe, arrow keys) pauses it for 3 seconds | `src/ui/useAutoScroll.ts` |

Charts from the catalog arrive in iReal Pro chord notation, written by
`chord_notation.py` ([chord notation](../docs/CHORD_NOTATION.md)).

## Lead sheets

The two players are one screen (`src/App.tsx`) in two modes, sharing the saved
tunes:

| | Chord Player | Lead Sheet Player |
|---|---|---|
| tunes | the catalog, the shipped lead sheets and every saved tune | the 1,479 shipped lead sheets and saved tunes with a melody (no catalog search, no New; the licks and exercises are in Exercises Sightreading) |
| a lead sheet | drawn as a chord chart, played without its melody | drawn on a staff, played with its melody |
| Mixer | the melody muted at first | nothing muted at first |
| Import | iReal Pro, PPC links and PPC .json exports | MusicXML, PPC links and PPC .json exports |
| last tune opened | remembered | remembered separately |
| no tune to play | (the catalog is always there) | a page explaining how to import lead sheets |

The editor of either player shows the chords only and keeps the melody as it
is. The melody is stored with the chart:

```json
"melody": {
  "notes": [{ "bar": 0, "at": 0.5, "beats": 1.5, "pitch": 70 }],
  "program": 65,
  "source": "Weimar Jazz Database, melid 1"
}
```

| Field | Meaning |
|---|---|
| `bar` | the written bar (index in `bars`), so the note follows repeats, endings, loops and choruses |
| `at` | start in quarter notes from the start of the bar (0.5 is the "and" of beat 1) |
| `beats` | length in quarter notes; it may run past the bar line (the note is drawn tied) |
| `pitch` | MIDI note number in the written key (60 is middle C) |
| `program` | the General MIDI instrument (default 65, alto sax) |

How it is drawn and played:

| What | How | Code |
|---|---|---|
| engraving | the chart is written as ABC notation and drawn by [abcjs](https://github.com/paulrosen/abcjs) (MIT), loaded the first time a lead sheet opens | `src/music/abc.ts`, `src/ui/LeadSheet.tsx` |
| rhythm | each beat is written in sixteenths, or in triplet eighths when a note starts on a third of it; notes are cut and tied at bar lines, chord changes and odd beat crossings (a note crosses a beat only from an eighth to an eighth) | `melodyToAbc` |
| key and spelling | the key signature of the key on the stand; chromatic notes take sharps in sharp keys and flats in flat keys (in C, flats except F#); an accidental lasts for the bar | `spellPitch` |
| chord roots | spelled as on the chord chart: notes of the key's scale follow its signature, other roots take flats in sharp keys and C (Bb7 in C, not A#7) | `chordText`, `spellRoot` |
| clef | bass clef when the middle note of the melody is below A3 | `melodyToAbc` |
| layout | 4 bars a line (2 on upright phones); a rehearsal mark starts a line and is drawn boxed in the margin, as on the chord chart; a pickup bar stays on the first line | `melodyToAbc`, `sectionMarks` |
| chords | above the staff, in the Display menu's notation (C−7 or Cm7, Roman numerals) | `chordText` |
| playing | the bar being played gets the yellow highlighter and the note being played is coloured; the sheet scrolls like a chart (auto-scroller in the Display menu) | `src/ui/LeadSheet.tsx`, `src/ui/useAutoScroll.ts` |
| loops | Practice > Choose bars: click a bar (or its chords) on the staff; Practice > Section, or a box of the form strip | `src/ui/LeadSheet.tsx`, `src/ui/FormStrip.tsx` |
| sound | channel 3, panned slightly right, with the style's swing (eighth-note "ands" move later, counted from each bar's start as the band's are, so a pickup of half a beat does not shift the bars after it; a beat written in sixteenths stays straight, so its sixteenths stay even; compound bars, 6/8, 9/8 and 12/8, stay straight, as the band plays them, and a sheet all in compound bars shows no swing marking); its own strip in the Mixer. The band's grooves follow the same rule (a Pattern Creator groove with sixteenths) | `src/engine/melody.ts` (`straightBeats`), `src/engine/events.ts` (`swingPlacer`), `src/engine/arrange.ts` |

Charts with a melody are imported as MusicXML (**Import > MusicXML**,
`src/formats/musicxml.ts`) or as a PPC .json export. From a MusicXML file:

| MusicXML | Chart |
|---|---|
| first part, first voice (the top note of a chord); ties joined, grace notes left out | the melody |
| `<harmony>` (root, kind, alterations, bass), or a short text above the staff that reads as a chord | chord symbols: `dominant` + flat 9 is `C7b9`, `half-diminished` is `Bh7`; a kind's `text` that spells the whole suffix (`m7b5`, `maj7#11`, as Export writes it) comes first when there are no alterations. A 7th added to a triad (`<degree>` 7, counted from a dominant as MusicXML defines it: the minor 7th, raised the major 7th) makes it a seventh chord, as MuseScore writes them: `suspended-fourth` + 7 is `C7sus` (+ 9 is `C9sus`), + 7 raised is `C^7sus`, `minor` + 7 raised is `C-^7` (`WITH_SEVENTH`) |
| `<key>`, `<time>`, `<sound tempo>` | key and mode, meter and its changes, tempo |
| repeats, endings, double and final bar lines, segno, coda, `<rehearsal>`, D.C./D.S. texts | the chart's marks |
| a first bar shorter than its meter (a pickup) | a whole bar with its notes at the end |

Compressed `.mxl` files are unpacked in the browser. ABC tunes are read by
`src/formats/abcImport.ts` (with abcjs's parser), so far for the shipped
Nottingham tunes only. A bar shorter than its meter (a pickup) is a `partial`
bar. `time` is its length and the meter goes on unchanged (`barMeters` in
`src/music/chart.ts`). The shipped lead sheets and how they were checked:
[docs/DATA.md](../docs/DATA.md#lead-sheets-shipped-with-the-app). To test with real solos, `weimar_playlist.py` turns the Weimar Jazz
Database into a PPC .json export in `weimar/` (not shipped, not in git) to import ([the data](../docs/DATA.md#testing-lead-sheets-with-the-weimar-jazz-database)).

## The Display menu

In the two players and Chord Sightreading (`src/ui/DisplayMenu.tsx`,
settings in `src/ui/display.ts`, kept in the browser):

| Setting | Example |
|---|---|
| **Sheet size** A− / A+ (70% to 175%, 100% by default) | the title and the bars of a chord chart are zoomed (CSS `zoom` on `.sheet > .rows` and `.sheet-head`, the paper keeps its margins; chords still shrink to fit their bar); a lead sheet is engraved with a narrower or wider layout width, so its music is drawn larger or smaller |
| **Roman numerals** On / Off | in C: `Dm7 G7 Cmaj7` is drawn `II-7 V7 I^7`; `Db7` is `bII7` |
| **Minor written** C− or Cm | `C-7` or `Cm7` |
| **Repeat sign** | a bar repeating the bar before (same chords, same lengths) is drawn `%` |
| **Sheet auto-scroller** On / Off (On by default) | while playing, a sheet taller than the screen scrolls to keep the highlighted bar near the middle |

Roman numerals follow the key changes of catalog charts from the beat where
they happen; the band still plays in the chosen key. Name the progression has
the minor and repeat options in its own Display menu, without Roman numerals
(they would give the answer away) or the auto-scroller (its line always fits),
plus *Hide the key* and *Hide all chords*.

## Tunes and playlists

**Search order.** The tune list shows saved tunes first. The selected
playlist, then the other saved playlists, then the catalog's results.

**Your tunes** are kept in the browser's IndexedDB. The list is loaded when a player
opens; a song saved or imported before it has finished loading stays in the list (the
loaded songs are merged with it, not put in its place):

| Action | Where | What it does |
|---|---|---|
| New, Edit | Studio | write or change a chart; a new song is saved into a playlist chosen then (Edit > Delete song deletes a song for good) |
| New, Playlists, Import | Studio's tune list (above the Progressions filter and the search box) | Playlists makes, shows, renames and deletes playlists; songs are put in playlists with Edit Song > Manage playlists |
| Edit Song → Manage playlists, Save, Save new song, Delete song | the editor | the song's playlists (no edits yet); the edits saved in place (one's own song) or as a new song into a playlist chosen, then edited on; the song deleted for good (an app song only hidden) |
| Restore all default songs | main menu, beside Delete all my data | the App Playlist's songs deleted (hidden), the App Playlist itself, and the example exercises deleted, come back |
| Back up my data, Restore a backup | main menu, beside Delete all my data | everything the app keeps on the device in one .json file (`src/library/backup.ts`: the app's keys and the song library, tagged with the app's name and a version, checked before anything changes); a restore asks first, replaces the library in one transaction, then the page loads again without writing the app's keys before (`freezeAppStorage`) |
| Delete all my data | main menu | asks for a short confirmation, then clears everything the app keeps on the device: the app's keys in the browser storage and the song library (`src/library/resetData.ts`); until the page loads again it writes none of the app's keys, so nothing it still holds in memory comes back |
| Import → iReal Pro (MusicXML on the lead sheet screens) | Studio's tune list | reads iReal Pro links or playlist files, then saves them into the playlists chosen |
| Import → PPC link export | Studio's tune list | reads one or more Piano Practice Companion links (pasted, or a .txt list from Export), then saves them into a playlist |
| Import → PPC .json export | Studio's tune list | reads a .json file made by Export; its playlist names are suggested for new playlists |
| Export → MIDI file, WAV audio, MP3 audio | Studio's top bar | the band's track as it plays now (see below) |
| Export → Export song as... | Studio's top bar | the song shown as a Piano Practice Companion link (copied; opens it in this app, nothing is uploaded), a PPC .json file, an iReal Pro link (copied) or a MusicXML score |
| Export → Export playlist as... | Studio's top bar | a playlist (the App Playlist too) as a .txt list of PPC links, a PPC .json file, a .txt list of iReal Pro links or a .zip of MusicXML scores |

Export a file before clearing the browser's storage, or the tunes are lost.

The **Mixer** (part volumes, mutes, master volume, the melody's instrument, kept
in the browser) is shared by the player and the exercises (`src/audio/useMixer.ts`).
The Melody strip's name is a menu of the melody's instrument (`src/audio/melodyInstrument.ts`,
`eartraining:melody-instrument`). Saxophone (GM 65, the default), piano (0), violin
(40), guitar (26, jazz guitar) or flute (73). The arrangement writes that program on
the melody track (so the audio and MIDI exports have it, whatever program a chart
gives its melody), and the player locks it on channel 3 (`Player.setProgram`, the
channel's preset lock), so a change is heard at once, through loops and seeks.
The double bass (Acoustic Bass, program 32) and the drum kit (GS kits 0 Standard and 32
Jazz. Kick, snare, cross-stick, hi-hat closed, pedal and open, toms, ride, ride bell,
crash) are recordings. Meatbass by Karoryfer Samples and Virtuosity Drums by Versilian
Studios and Karoryfer Samples, both public domain (CC0), put in by
`scripts/add-recorded-band.mjs` (adapted from OpenStand's `recorded-sounds.mjs`, #200 and
#239; the addresses of the 366 files are in `scripts/recorded-band.txt`). The bass has
every third semitone in three dynamics, the middle one in two takes; the drums mix
their close, overhead and room microphones, in up to five dynamics with alternating
takes; the other keys of the kits stay GeneralUser GS's. Each drum is brought to the
loudness of the one it replaces (measured through the synthesizer, three passes), so
the Mixer's balance does not move; the bass is kept 3 dB below the old one's measured
level (`BASS_LEVEL`), as its fuller sound covered the piano at the same level; the loudest strokes are rounded off just below full
scale rather than cut. About 1.7 MB more (8.4 MB in all).
Violin and flute were added to the sound bank from GeneralUser GS
(`scripts/add-melody-instruments.mjs`, Ogg Vorbis samples, about 370 KB). The piano
(program 0, the band's piano, the melody's piano and the MIDI keyboard's sound) is the
Salamander Grand Piano, a Yamaha C5 recorded by Alexander Holm (CC BY 3.0), put in by
`scripts/add-salamander-piano.mjs` from the 30 notes of the Tone.js set (A0 to C8, every
minor third; mono, 32 kHz, 9 seconds with a fade, Ogg Vorbis, about 1.7 MB), raised to the
loudness of the old piano so the Mixer's balance does not move. The bank's address carries
its version (`?v=5`) so a browser fetches the new one. Its parts:

| Part | Channel | Notes |
|---|---|---|
| Bass, Piano (or Guitar), Melody, Drums | 0, 1, 3, 9 | channel 2 is the live MIDI keyboard's piano |

**Sync** (a number box, -300 to +300 ms, kept in the browser; a number out of range is brought back into it) is added to the output
latency the browser reports (`player.ts` `heardPosition`). With Bluetooth
headphones the band is heard later than it is played, so the highlight, the
scale shown and the judging of your notes wait for it. **Delay check**, under
Sync, measures it. The band's output plays ten clicks (`Player.playClicks`, which
gives the moment the device reports each is heard), you play a key on each (a
MIDI key of any connected keyboard, even on a screen that has not connected it, the Tap button or Space), and the middle lateness of the keys after
the first two clicks becomes the Sync (`src/audio/delayCheck.ts`, `src/ui/DelayCheck.tsx`).

**The room.** Each track's reverb send (`src/engine/arrange.ts`). The piano 80,
the melody 75, the bass 30, the drums 12, so the piano and the melody ring while
the count-in and the ride stay crisp. The swing ride is accented on 2 and 4
(velocity 94, with the hi-hat), its skip notes soft (44). In other simple meters the swing ride plays
groups of 2, 3 or 4 beats, each accented on its second beat (`DrumPart.fit`,
`SWING_FIT` in `src/styles/index.ts`, built from `longGroups`). 3/4 is 1 2 3 with the accent on 2, 5/4 is 3 + 2,
6/4 is 3 + 3, 7/4 is 4 + 3; 6/8, 9/8 and 12/8 keep their own patterns (`src/styles/compound.ts`).
The chord and bass patterns follow the same groups when a chord lasts longer than 4 beats
(`longGroups` in `src/engine/meter.ts`). The one-bar pattern starts again on each group, so a
6/4 Ballad bar plays the root on beats 1 and 4. The swing walking bass walks only in simple
bars; compound bars play the compound bass, whose eighths stay straight (`bassEventsForStyle`
in `src/engine/arrange.ts`).

**Practice > Wait for me** (`src/exercises/waitMode.ts`, the sightreading screens). The
band stops at each note or chord due until it is played on the MIDI keyboard. The player
holds (`Player.hold`, the sequencer paused, its notes released, still counted as playing so
the keys are judged) and goes on (`goOn`); the judges say what is due (`MelodyJudge` and
`ChordJudge` `waitingFor`), checked on every frame and after each key
([docs/EXERCISES.md](../docs/EXERCISES.md#wait-mode)).

**Practice > Read ahead** (`src/exercises/readAhead.ts`, kept on the device, off by default):
`readAheadEnd` says how far the cover reaches (the end of the beat, of the next beat, the
bar line, or the end of the next bar); `LeadSheet` draws `.read-cover` cards from the bar boxes and anchors it already
measures (`readAheadCovers`, the playing line's bars before the playing one, the playing bar up
to the anchor of that time, the next bar when the cover reaches into it), and `Chart` hides the
chords of the playing row that start before it (`.chord-read-covered`)
([docs/EXERCISES.md](../docs/EXERCISES.md#read-ahead)).

**What is missed and got right** (`src/game/recall.ts`, key `eartraining:recall`). Every chord
(Chord Sightreading and `useMelodyJudging`, by `mistakeKey`), melody note (by pitch), progression
of Name the progression and item of the games, with its misses, right answers, weight, streak
and rest (three right answers in a row rest a missed item for 1, then 2, then 3 days,
then 7 days each time). The focus selects mistakes by weight (`focusPick`, `TEMPERATURE`) and accepts them less
while they rest or were just answered (`acceptance`); the endless chord line weighs its patterns
with `chordFocusBoosts`, Name the progression multiplies its weights by `acceptanceOf`. The home
screen's To work on and skill chart (`src/SkillChart.tsx`, `skillsNow` in
`src/library/practiceStats.ts`, the best kept under `eartraining:skills`) read it
([docs/GAME.md](../docs/GAME.md#mistakes-to-work-on-recallts-mistakests-focusoptiontsx)).

**What makes chords and notes hard** (`src/game/skills.ts`, key `eartraining:skill-model`; after
OddKeys' `mind.ts`, GPL-3.0, written again for jazz chords and melodies). A small model, one layer
deep (online logistic regression), learns from every chord and melody note judged on a MIDI
keyboard (Chord Sightreading, `useMelodyJudging`) which traits go worse than the rest:
- **for a chord.** Its kind (`chordKind`, half-diminished, altered dominant...), a black-key root,
  2 beats or less, written 9/11/13, how the root moved from the chord before (up a fourth, a step,
  a third or tritone), the voicing asked for, and the tempo (an amount, log2(BPM/120));
- **for a note.** The interval from the note before (step, third, fourth to sixth, wider), a black
  key, a triplet or off the beat, an eighth or shorter, above or below the staff, and the tempo.

Each area (`c:` chords, `n:` notes) has its own bias. Before each one the model guesses the chance
of a right answer, then moves every weight by the error, big corrections first and small ones
later. A trait seen 12 times whose weight falls under -0.4 is a weak spot until it rises above
-0.15 (so one good bar does not hide it); seen 25 times with a weight over 0.45, a strong one.
A chord missed with keys held for it (`ChordJudge.triedFor`, the most held at once; broken, all
its notes) is compared with its notes (`chordSlips`). A major third on a minor chord or the
reverse, the third or the seventh left out, the wrong seventh, a plain fifth for an altered one,
or a foreign note; each slip is counted by chord kind against its chances, both fading by 5% at
each chance. A melody note played wrong records the note played for it (`MelodyJudge` keeps it
as `played`); pairs that come back (twice, half the errors on that note) are mix-ups. The home
screen's To work on shows, once 40 chords or notes are judged, the three weakest spots, the two
slips made most (at least twice, in a third of the chances), the two patterns seen most (below),
the notes played for others, and what goes well.

**Why notes go wrong** (`misreading`, `frequentPatterns`; the idea after Reprise's mistake
patterns, Alireza-RS/reprise, not its code). The screens tell where each note is written
(`useMelodyJudging`'s `staffOf`, `staffAt`, the key of its chorus as a key signature). A note
played wrong is set beside its written note spelled in that key (`spellPitch`). The letter played
without the key signature's flat or sharp (`key-flat`, `key-sharp`) or without the accidental
written before it (`accidental`), another note of the key one staff step or a third away
(`step-up`, `step-down`, `third-up`, `third-down`, the nearest way round when any octave counts),
or the same note an octave off (`octave`, only when the octave counts). The key signature and
accidental patterns count against the notes that have one, the staff ones against the notes
played wrong; all fade by 4% each chance (`patterns`). Notes played right give their timing
(`observeTiming`, outside wait mode; `timing`, fading). 40 ms ahead or behind on average, over 30
notes, is `rush` or `drag`. A long note (1.5 beats or more) let go before 60% of its length counts
as `short` (`observeHold`, from the key's release). A pattern is said once it explains a quarter of
its chances (a third for the staff ones), twice at least (`patternWords`).

**The form of a song** (`src/music/form.ts`, `songForm`). Its sections in the order they are
played (`playbackOrder`), each bar compared by its chords and melody (`barPrints`). With rehearsal
marks, a part starts at each marked bar played; one that comes back with the same letter but not
alike gets a prime (A′; a block alike in its first three quarters is "close"). Without marks, the
played bars are cut into blocks of 8 (else 16, else 4) after an intro of 0 to 7 bars, each block
read forward on the page (a jump back starts a new one). The cut where the most blocks come back,
with at most 4 different sections, wins; none, no form. `practiceSections` lists each section once
for Practice > Section (`src/ui/Practice.tsx`), leaving out one whose bars lie apart. The strip
under a sheet's title (`src/ui/FormStrip.tsx`, drawn by `SheetHead` in `Chart.tsx`, for chord
charts and lead sheets) lights the part playing (the next one holding the bar played, so an A
written once and repeated lights its two boxes in turn) and loops a part on a click (`onSection`
of `Chart`, `LeadSheet` and `ReadingSheet`; `showForm={false}` on endless lines).

**Practice weak spots** (`src/game/drills.ts`, the menu `ROUTES.weakSpots` in `src/Home.tsx`, the
button under To work on) drills of 12 bars (`DRILL_BARS`) played 3 times (`DRILL_CHORUSES`), in
their own key, so the same changes come back. Each menu entry is written from the model when the
menu opens, and waits (greyed, saying why) until it knows enough (40 chords or notes judged):
- **Your most common mistake** (`topMistake`, the slip, the mix-up or the pattern seen more often). A slip
  (`slipDrill`) opens Chord Sightreading on the twelve roots around the cycle of fourths, each bar
  the chord and the one that differs only where the slip is (D-7 then D7 for a major third played
  on minor 7 chords, Bh7 then B-7 for a plain fifth), or each chord in shell voicings when the third
  or seventh is left out. A mix-up opens Lick Sightreading on the lick and line that write the
  note played wrong most often; a pattern, on the lick and line that show it most (`patternFit`):
  for a key signature left out, lines in one key with many flats or sharps (`jazzLine` with a
  key, the chart written in it), else lines with many accidentals, leaps, notes off the staff or
  notes on the beat, 20 BPM slower, with a line of advice (`PATTERN_ADVICE`). Long notes let go too
  early open Exercises Sightreading on a guide-tone line, one note held per chord
  (`PATTERN_EXERCISE`, by the address's `exercise` and `song`).
- **Chord Sightreading's weak spots** (`chordDrill`). 40 candidate lines, half joined from the
  catalog's progressions (as the endless lines are), half from jazz cells (`CELLS`, ii-V-I in
  major and minor, altered, turnarounds, tritone and backdoor substitutes, passing diminished,
  sus); the model scores each (as OddKeys' `compose.ts`). About 80% right expected (`TARGET`), with
  as many chords of the weak spots as can be, and the voicing of a weak voicing spot.
- **Melody lines' weak spots** (`melodyDrill`). 40 licks of the lick database over such lines,
  scored the same way from their notes.

The tempo is the one at which the model expects about 80% right (`tempoFor`, once it has seen the
tempo's part 30 times; 90 BPM before). The screens read `drill=mistake|chords|melody` from the
address (`lessonLink.ts`), write the drill once their progressions (and licks) are loaded, open
it as a song for this visit (`drillTune`) with its tempo, voicing and 3 times through, and show
what it is for over it (`src/exercises/DrillNote.tsx`); their back link leads to the menu.

**Difficulty** (`src/music/difficulty.ts`, `difficultyOf`, cached per chart). Each song's 1-100
score, shown in the song lists, which **Sort by** orders easiest or hardest first
(`src/library/sortTunes.ts`) ([docs/EXERCISES.md](../docs/EXERCISES.md#the-song-list)).

**Technique** (`src/exercises/builder/technique.ts`, the exercise builder's `technique` kind):
rudiments for one hand, written as a melody (no fingers). `spellPitch` takes the minor key's tonic, so the raised 6th
and 7th are spelled on their own letters (B♯ in C♯ minor).

**Recordings** (`src/audio/takeRecorder.ts`, `useRecordings.ts`, `recordingExport.ts`,
`src/library/recordings.ts`, `src/ui/Recordings.tsx`). The screen's `TakeRecorder` is fixed on
its player (`Player.recorder`), which tells it of each song started (`begin`), arrangement taken
over (`segment`), speed (`rate`), key (`keyNoteOn`, `liveNoteOff`, at `heardPosition`) and stop
(`end`, Stop, Pause, the song's end, a fresh start). A take is kept in IndexedDB (`db.recordings`,
version 3) and in backups (its MIDI as base64). `takeMidi` merges the band's segments
(`src/engine/midiReader.ts` reads them back, `writeRawMidi` writes the file) with the keys on
the live piano's channel and the real tempo; WAV and MP3 go through `renderAudio`
([docs/EXERCISES.md](../docs/EXERCISES.md#recordings)). The players take a MIDI keyboard for it.

**Edit Song and Pattern Creator on the sightreaders** (`src/exercises/SongTools.tsx`). A player
opened with `?tune=<id>&open=edit|lab&back=<path>` (router.ts `playerFor`) opens the song in its
editor or Pattern Creator; its back button (`goBack`) returns with `?tune=` and `?style=`
(`screenWith`), which `useSongSource` and `useBand` take. `getStyle` finds the styles saved from
the Pattern Creator (`findSavedStyles`, `src/library/myStyles.ts`), and the Style menus list them.

**Which hand played a key** (`src/exercises/handSplit.ts`, `HandSplit`). `useMelodyJudging` and
Free Improvisation give each key to a hand (`press`, `release`). The melody note due, the keys
each hand holds (a 10th at most), a split point that follows the music (from middle C, or under
the written melody. `forMelody`), where each hand last played, and the chord. Left-hand keys are
not judged as melody, and Free Improvisation writes only the right hand's (`PlayedKey.hand`)
([docs/EXERCISES.md](../docs/EXERCISES.md#which-hand-played-a-key)).

**Mistakes per bar** (`src/exercises/barMistakes.ts`, `src/ui/MistakeStrip.tsx`, Display >
Mistakes per bar). Chord Sightreading and `useMelodyJudging` (Lead Sheet, Exercises and Lick Sightreading) count each chord or note settled as
missed or wrong against its written bar; `hardestStretch` picks the loop of up to 4 bars. **Practice
> Adapt the tempo** (`src/exercises/useAdaptiveTempo.ts`, `PracticeSettings.adaptive`). At each new
chorus, the answers of the chorus just played set the tempo (`adaptedBpm`), applied live like the
tempo slider. The screen stays on while a practice screen is in use (`src/library/wakeLock.ts`,
Screen Wake Lock in the browser, the `Midi` plugin's `keepAwake` / `allowSleep` in the native app,
from `Root.tsx`).

**The sheet** (`src/ui/LeadSheet.tsx`). After abcjs draws it, `src/ui/evenBars.ts` gives the bars
of each staff line the same width (each symbol moves with its bar, beams, ties, slurs and brackets
stretch with it; a crowded bar keeps at least 70% of its width; with `fixedBars`, Free Improvisation and Melodic Dictation, where notes are written while playing, at least 25%, so the bar lines do not move). The sight-readers pass `preview`
(`nextChorusPreview` in `src/engine/keyOrder.ts`) while another chorus follows. `melodyToAbc`
writes that chorus's first bar after the last one, in its key, and the sheet draws it faded
(`.lead-preview`), with no drawn events, so it is never judged. `useMelodyJudging`'s `begin` holds
the judging until `go()` (called once the new song plays), so the clock of the song replaced by
Play from the beginning cannot mark the new notes missed. A chord symbol keeps the chart's own
spelling in the written key (F♯°7 in C minor).

`useMixer(playerRef, readiness, { mode, muted, mutedAtFirst })` gives every screen the same five
strips (`STRIPS`, bass, piano, melody, drums and Keyboard). The levels are shared
(`eartraining:mixer-levels`, with the master volume, the Sync and the melody's instrument). `muted`
lists what the screen mutes at first (`readingMutes` on a reading screen, from its Scoring). A mute
changed by hand is kept for the mode (`eartraining:mutes:<mode>`) until the screen's default for
that part changes. A lesson's `mutedAtFirst` lasts for the visit. A MIDI keyboard connected or not
changes nothing. There is no metronome track any more (no Click strip). The count-in plays on a
drum channel of its own (`COUNT_IN_CHANNEL`, made a rhythm part with a GS message), at the drums'
level, so muting the drums leaves it. The keys of a MIDI keyboard sound on the app's piano only when
the Keyboard strip is on. The MIDI keyboard menu's "Play MIDI keys sound through the app" is the same
switch (`MidiButton` in `src/exercises/ReadingControls.tsx`). `src/audio/keyboardSound.ts` keeps its
volume for the app and its on or off for each screen (`useKeyboardMode`, the games too), and
`Player.keyNoteOn` reads it. The menu's Delay check opens the Mixer with
`openPopover('mixer')` (`src/ui/openPopover.ts`) (the Settings sheet opens with it on a narrow screen, `openFor`), and
Disconnect calls `disconnectMidi` (`src/audio/midiConnection.ts`, messages ignored until Connect,
the app's plugin stopped); the app's own notes (`hear.ts`, a note
placed in Melodic Dictation) still use `liveNoteOn`. `LeadSheet` draws a new engraving in a layout
effect once abcjs is loaded and puts the notes' colours on at once (`paintNotes`), so a sheet
redrawn for a note written or judged never shows its notes uncoloured for a frame. `useDisplayMode(mode)` gives each
screen its own Display settings (`openstand.display:<mode>`), and Display > Next chorus preview
(`nextChorus`) gates the `preview` of `LeadSheet` and `Chart` (a faded `.bar-preview` bar for the
chord charts).

**The Baroque band** (`src/styles/index.ts`) is a style of every menu; its piano patterns
(`left_hand_patterns.py`, `basso_continuo`, `bach_figure`) are written for each meter by
`baroqueSteps` in `src/engine/pianoPatterns.ts` instead of being fitted from 4/4. The continuo's
chord on each beat (each dotted quarter in 6/8), Bach's figure broken in sixteenths after an
eighth's rest in each group of beats (`figureGroups`, 2+2 in 4/4, the whole bar in 3/4, 3+2 in 5/4,
each pulse in 6/8). The parts of the Bach pieces are `public/leadsheets/bach-parts.json`, loaded
with the licks (Exercises Sightreading only, `isBachPart`).

**Free Improvisation, Lesson scales only** (`src/exercises/suggestedNotes.ts`). The notes a
lesson song's scale map suggests over the chord sounding (or the key's scale for a lesson's
exercise) are passed to `writeLine` as `suggest`; a note that is not a chord tone is then green
only when suggested (kept in `eartraining:impro-check`).

**Practice > Keys** (`src/music/practice.ts` `KEY_STEPS`, `src/engine/keyOrder.ts`):
a step each chorus (a fourth or a fifth, a half step up or down, a whole step,
a minor or a major third), or random keys (from OpenStand #124). The twelve
keys in a shuffled order, the written key first, each once in twelve choruses
and never the same key twice in a row. The order comes from a seed chosen when
random keys are picked (Mulberry32), so the band, the key on the stand, the
melody and the sightreaders' expected notes agree (`chorusKeyOffset`).
Choosing random keys makes at least twelve choruses.

**The chord helper** (Chord Player, Lead Sheet Player, Free Improvisation;
`src/ui/ChordHelper.tsx`, `useChordHelper.ts`; idea, keyboard drawing and
Follow from OpenStand's chord helper, keyboard only). A tap on a chord (a bar
of a lead sheet), or the bottom bar's **Chords** button (beside Practice; in the
Settings panel below 1760 px), shows the bar's chords as the band plays them (`chordsOfBar`, in the
chorus playing, its key with Practice > Keys; a bar with no chord written shows
the chord it holds), each on two octaves of keys with its tones marked and the
chosen scale dotted, and **Hear** (the chord, or the scale up an octave, on the
live piano channel. `src/audio/hear.ts`). The scales (`src/exercises/scaleSuggestions.ts`), each once, best first:

| Group | Scales |
|---|---|
| For this chord | its scale where it is (`chordScale`, as Free Improvisation colours: a V to minor gets Mixolydian b9 b13, a V to major Mixolydian, a dominant going down a half step or up a step to I (a tritone substitution, a backdoor ♭VII7: `stepDominant`) Lydian dominant, a minor 7th Dorian...), then its pentatonic (major over a major or unaltered dominant chord, minor over a minor 7th) |
| From the key | the key's major pentatonic (major keys), minor pentatonic and blues scale |
| Also good | kept from OpenStand after checking them: Lydian (major chords), bebop dominant (dominants), altered and half-whole (a V), Lydian dominant (a dominant that does not go down a 5th), half-whole first for a 7b9 with a 13th, Aeolian (minor chords), Phrygian (only over the key's iii; OpenStand offers it over every minor chord, wrong over a ii), Locrian (half-diminished), whole tone (augmented, 7#5) |

**Follow the chord playing** (on by default, kept in the browser) shows the
chord sounding, chord after chord, while the band plays or is paused; tapping
a chord while the band is on one turns it off. Only the chord's own scales
show until **Show more scales** (the key's and the other good ones). Escape,
× or the Chords button closes it.

**Substitutions** (every screen with a band and a song, Chord Player, Lead
Sheet Player, Lead Sheet, Exercises, Lick and Chord Sightreading, Free
Improvisation; not an infinite line; the bottom bar's button beside Practice;
`src/music/substitutions.ts`, `src/ui/Substitutions.tsx`). The band plays
chord substitutions instead of the written chords, drawn in blue
(`--sub-color`; `.chord-sub` on a chart, `text.lead-chord-sub` on a lead sheet,
`useSubstitutedChart`), in the chord helper too, which says which chord is
written there (`Slot.written`, `chordsOfBar`).
`substituteChart(chart, settings, chorus)` gives the chart a chorus plays;
`buildTimeline` calls it for each chorus (`PracticeOptions.subs`), so the MIDI,
WAV and MP3 downloads play them too. The sheet shows the chorus playing.

| Substitution | Roman numerals | Example in C | Where |
|---|---|---|---|
| Add the ii before a long V7 | V7 → ii−7 V7 | G7 (a bar or more) → D−7 G7, half each | a V7 going down a 5th, not after its ii; over blank bars the ii takes half of them |
| Passing diminished chord | I ii−7 → I ♯I°7 ii−7, ii−7 iii−7 → ii−7 ♯ii°7 iii−7 (and I vi−7 ii−7 → I ♯I°7 ii−7) | C D−7 → C C♯°7 D−7, C A−7 D−7 → C C♯°7 D−7 | a minor chord a whole step above a chord, from any degree (I to ii, ii to iii, V to vi), not a major or dominant one: in place of a short chord (2 beats or less) between the two that is not a major chord (the vi or VI7 of I vi ii V, a repeated chord: B♭ B♭6 C−7 → B♭ B°7 C−7), or on the last 2 beats (1 of 2 or 3) of the chord a whole step under |
| Backdoor ii-V | ii−7 V7 I → iv−7 ♭VII7 I | D−7 G7 C → F−7 B♭7 C | a ii-V to a major chord |
| Turnaround with dominants | vi−7 ii−7 → VI7 ii−7 | A−7 D−7 → A7 D−7 | a minor chord going down a 5th to a minor chord |
| Secondary dominant on the ii | ii−7 V7 I → II7 V7 I | D−7 G7 C → D7 G7 C | a ii-V whose V goes down a 5th (not the backdoor's iv−7 ♭VII7) |
| Tritone substitution | V7 I → ♭II7 I | G7 C → D♭7 C | any dominant 7th going down a 5th, to any chord (a V7, a secondary dominant, I7 to IV7 in a blues); not one going elsewhere |
| Altered dominant | V7 I → V7♭9 I, V7 i−7 → V7♭9♭13 i−7 | G7 C → G7♭9 C, G7 C−7 → G7♭9♭13 C−7 | a dominant 7th going down a 5th with no alteration written: the ♭9, and the ♭13 before a minor chord (written so, not "alt"); the rootless voicings and the chord helper (half-whole and altered scales) follow |

Roman numerals count from the chord a chord leads to, so each works in any key
area. The ticked ones are applied one after another from the top of the menu
(`settings.ids`, in the menu's order `settings.order`, `substitutionOrder`),
each on the chart the ones before it made (a chord keeps in `written` the symbol
first written there). The order matters, and the menu's rows are dragged by
their handles (`useDragReorder`, mouse, pen or finger, or the arrow keys on a
handle) to change it. Turnaround, then Secondary dominant, then Tritone
substitution turn C A−7 D−7 G7 into C A7 D−7 G7, C A7 D7 G7, then
C E♭7 A♭7 D♭7; with the secondary dominant above the turnaround, the A−7
stays, as the D7 after it is no longer minor. The default order lets them build
on each other (the list above). The menu shows each one's Roman numerals and,
under the list, a short note on the order and the clash rule.

**Infinite lines** (Chord and Lick Sightreading, Free Improvisation) have no
Substitutions menu. Substitutions are part of the line instead
(`withSubstitutions` in `src/exercises/sightReading.ts`). Each substitution is
used on about half of the sheets, in a random order, at about one place in two
where it fits (`substituteChart(..., { piece: true })`, whole chords only, so
no ii added and no chord split, two chords to a bar; the sheet's first and
last chords as written, as the line goes on to the next sheet). A substituted
step keeps its chord in `written`. Blue on the sheet and on Chord
Sightreading's scrolling cards, and the chord to play is the substitute. **When.** Every chorus, from a
chosen chorus (2 to 12), every other chorus (the 2nd, 4th...), or here and
there at random (each spot about one time in two; a seed kept in the settings
so the sheet and the band agree, a new one each time Random is chosen). On a
lead sheet, a substitute is left out where a melody note at least a beat long
would clash with it (a note outside its chord tones and tensions). Substitutions
change the sheet but not the song's length. The band goes on at once.
A lesson step's link can set them (`subs=addII`, always on).

The whole bottom bar (its buttons 16 px apart, so a sightreading screen's four
fit beside its controls on one line) needs about 1760 px. Below that (`COMPACT_TRANSPORT_QUERY`
in `src/ui/useNarrowScreen.ts`), its controls, Chords, Practice and Mixer move
into the **Settings** panel, as on phones and tablets. Every panel (`src/ui/Popover.tsx`) closes on a
click outside it, not on a press, so a swipe that scrolls never closes one; one inside another's panel
(Practice, Substitutions, Mixer in Settings) stays open when that panel is clicked elsewhere. The Mixer there has one row per part with
horizontal faders (a vertical fader takes a vertical swipe for itself on a touchscreen, so the
panel could not be scrolled from it). Chords there closes the
panel (`data-closes-settings`), so the helper shows. On the full bar the helper's bottom is on the
bottom of the other panels (Practice, Substitutions, Mixer). The browser tests run in a
1760 px wide window, the full desktop bar. A lesson song's **scale ideas** sit under the sheet of
Free Improvisation (`SongScaleIdeas`).

**Start from a chord** (Chord Player and Lead Sheet Player). While the band is
stopped or paused, the chord helper's **Start the band from here** makes the
chord the start point. `chordStartBeat` (`src/engine/timeline.ts`) finds where it is first
played (outside the loop, no start point), and `usePausedAt().holdAt` keeps it
like a pause, with a mark (`.chord-start`). Play then goes on from there
(20 ms early, so its first notes sound) without a count-in; the
play-from-the-beginning button, a new loop, and **Start from the beginning
again** in the helper forget it.

## The band

How the band plays, after OpenStand's later work (#239), written again for this code. The
piano comps as it did before (`src/engine/comp.ts`, a rhythm per chord from the style). Its
comping in phrases and its pianist line (#201, #239) were taken in for 1.3.7 and taken out
again, as their touch sounded worse than the old comping.

- **The drummer** (`src/styles/headDrums.ts`). With more than one chorus, a swing
  drummer (Swing, Jazz Waltz) plays the first chorus on the hi-hat (open on 1 and 3,
  closed on 2 and 4) and moves to the ride for the solos.
- **The walking bass breathes** (`breathe` in `src/engine/bass.ts`). The band's own
  walking line (Swing, without a piano pattern) swells and falls over a few bars, no
  two notes alike, an off-beat now and then half swallowed, notes of slightly
  different lengths, and now and then the last beat of a chord kicks into the next
  one with a quiet repeat on its "and". Its notes stay as written; a piano pattern the
  player studies (walking bass, boogie) is played exactly. A jazz pattern bass (the
  Jazz Waltz) varies its touch.

**Jazz Waltz** (`src/styles/jazzWaltz.ts`). Drums and bass from OpenStand's
jazz-waltz.ts (ride on 1, 2 and the "and" of 2, hi-hat pedal on 2 and 3, a
feathered kick, an occasional snare comment; a bass mixing a held root, root
and 5th, and three walking quarters with a half-step approach), checked and
kept unchanged. Its chord comping picks one figure a bar from Wynton Kelly's
comping on "Someday My Prince Will Come" (Miles Davis, 1961, after a published
transcription). The dotted-quarter cell (1 and the "and" of 2), the two
off-beats, beat 2 held, beats 1 and 3, a chord held on 1, a chord laid in on
the "and" of 1. Its piano pattern **Waltz: bass on 1, chords on 2 and 3** plays
rootless voicings on 2 and 3 while the bass holds each chord's root
(`WALTZ_DOWNBEAT_BASS`). Every song in 3/4 starts as a Jazz Waltz
(`styleForChart`; iReal Pro's swing and waltz styles in 3/4 map to it), unless a
lesson step asks for another style.

**The crash catch** (`src/ui/CrashScreen.tsx`, around every screen in
`Root.tsx`). An error while drawing a screen, or a screen's code that cannot be
downloaded (offline after an update), shows *Something went wrong* with
**Reload** and **Main menu** instead of a blank page; the error goes to the
console.

**Downloading the band** (Export menu, `src/engine/exportTrack.ts`,
`src/audio/exportAudio.ts`; ideas from OpenStand #1, #70, #122, #126):

| Step | What happens |
|---|---|
| arrangement | `arrange` with the settings of the moment (style, piano pattern, choruses, loop, keys); the tracks of muted parts are left out |
| MIDI file | written at the song's real tempo, a tempo change at each chorus with Practice's speed-up (`rampedBpm`), and time signatures where the meter changes (6/8 written in eighths). The app itself plays its files at 120 bpm and sets the speed |
| audio | the MIDI file is rendered at 44.1 kHz by SpessaSynth's core synthesizer in a worker (`synthWorker.ts`; on the page where workers are missing), with the mixer's channel volumes locked like the player's, then passed through the same master gain and limiter as the live band (`mastering.ts` `outputStage`) on an `OfflineAudioContext` |
| WAV | 16-bit stereo (about 10 MB a minute) |
| MP3 | 192 kbps, encoded by LAME in JavaScript (`@breezystack/lamejs`, LGPL-3.0, loaded only for this) |

SpessaSynth's two packages are pinned (`spessasynth_core` 4.4.4,
`spessasynth_lib` 4.4.2). The live player's audio worklet comes with the
library, and a newer core on the page could not read the songs the worklet
sends back (errors when a song loads).

**First screen.** Every screen is its own download (`React.lazy` in
`src/Root.tsx`), and the audio engine is loaded after a screen is drawn
(`usePlayer`), so the menu shows without waiting for the band, the
engraver or the exercises (the first download went from 1.2 MB to 0.34 MB of
script).

## Drawing while playing

The Chord Player and the Lead Sheet Player follow the band four times a beat, not on
every frame (from OpenStand #229; `src/ui/followSteps.ts`). The position is kept only when
it moves on a step of a beat (`sameMoment`), so the screen is drawn again 8 times a second
at 120 BPM instead of 60. The highlighter heads for the end of the step and the browser
moves it there (`src/ui/Highlight.tsx`, a CSS transition of the step's length, at the
band's tempo; a new bar starts from its left edge; on a lead sheet the highlight's width
glides the same way). It lies under the writing of the bar (`.bar { isolation: isolate }`,
`z-index: -1`) instead of being blended with it (`mix-blend-mode`), which a phone would
have to work out again at every step; and the Mixer's level meter moves (`transform`)
instead of changing size, so nothing around it is laid out again (#239). The exercises
keep following every frame (their playheads and judging need it); a chart without a tempo
(`bpm` left out) draws its highlighter where it is, as before.

## Playback without clicks

Loading a song makes SpessaSynth reset its synthesizer, which cuts the notes
still ringing and the reverb. `src/audio/player.ts` therefore keeps a second
synthesizer (made in the background after the warm-up):

- a change while the band plays (style, pattern, choruses, the
  band on or off...) loads the new arrangement on the second synthesizer, which
  takes over at the band's position while the first lets its notes fade
  (`play(midi, fromSeconds)`);
- an endless exercise loads its next chunk there ahead of time (`queue`) and
  starts it on the bar line (`startQueued`).

**Pause** works the same way. Each screen keeps where the band was paused
(`usePausedAt` in `src/audio/usePlayer.ts`), and Play arranges the band again
with the current settings and goes on from there (`play(midi, fromSeconds)`),
the notes and chords before it judged already; an endless line goes on with the
sheet on the stand, then the next ones. The button beside Play (`onRestart` of
`Transport`) starts from the beginning; a new song, or a change made while
paused that would start the song again while playing (a new loop; in the
sightreaders and Free Improvisation a new key too), also starts over. A new
number of choruses goes on from where the band is, as a new style does.

Only a real start (a new song, key or loop, or Play) loads on the playing
synthesizer, from the beginning.

Every request (Play, Stop, a new arrangement going on) is numbered (`generation` in
`player.ts`). A song whose loading finishes after a newer request is dropped. So a line still
loading when Stop is pressed does not start afterwards, and a new arrangement of the previous
question (its old style, its old chords) cannot swap in over the next question, as it could in
Name the progression (`tests/playerGeneration.test.ts`).

## Building and running

From this folder:

```sh
pnpm install
pnpm run build     # type check, build into dist/, and write dist/source.zip
pnpm test          # tests (vitest)
pnpm run lint      # code checks (oxlint)
pnpm run dev       # live-reload server while working on the app
```

Then start `python server.py` from the project root and open
<http://127.0.0.1:8765/>. The server serves `dist/` and the song search.

| Command | Does |
|---|---|
| `pnpm run native` | phone catalog, build, copy into the Android and iOS projects |
| `pnpm run sync` | build and copy, with the phone catalog already present |
| `pnpm run android`, `pnpm run ios` | open the native project in Android Studio or Xcode |
| `pnpm run catalog` | rebuild the phone catalog only (`build_mobile_catalog.py`) |
| `pnpm run leadsheets` | rebuild the shipped lead sheets (`public/leadsheets/catalog.json`) |
| `pnpm run licks` | rebuild the licks and exercises (`public/licks/`, [docs/LICKS.md](../docs/LICKS.md)) |

See [docs/MOBILE.md](../docs/MOBILE.md) for the phone apps.

The build writes `dist/source.zip`, the editable source code and the licenses as one
download; the app itself links the GitHub repository from the home page's footer, as the
AGPL asks. The database is not
in it; it is rebuilt with the project's scripts ([the data](../docs/DATA.md)).

## Code map

Windows and macOS ignore letter case in file names. Where a component and a
module of the same folder differ only in case (say `ui/Tone.tsx` and
`ui/tone.ts`), the component is imported with its extension
(`'./ui/Tone.tsx'`); otherwise the build on Windows opens the `.ts` file.
`tests/fileCasing.test.ts` checks it.

| Folder | Holds |
|---|---|
| `src/engine/` | arranges a chart into MIDI: bass (`bass.ts`), piano (`comp.ts`, `pianoPatterns.ts`), drums (`drums.ts`), melody (`melody.ts`: `melodyOccurrences` lists every note as the band plays it, which the melody sightreaders also judge), timeline and count-in (`timeline.ts`) |
| `src/styles/` | the seven styles (the Jazz Waltz in `jazzWaltz.ts`), compound meters (`compound.ts`) and the Pattern Creator (`lab.ts`) |
| `src/audio/` | the synthesizer (SpessaSynth, `player.ts`; for 3 s after a start its position never runs ahead of the time gone by, `START_GUARD_MS`, since the sequencer can still read where the song before stopped), playback (`usePlayer.ts`), mixer, MIDI input (`midiConnection.ts`: one connection for the whole app, kept from screen to screen, keyboards plugged in later found, each screen subscribed to the notes; with no keyboard, Connect looks for one for `SEARCH_MS`, shows Keyboard not found for `NOT_FOUND_MS`, then Connect again; `useMidiKeyboard` a screen's keyboard on it; `nativeMidi.ts`) |
| `src/music/` | chords (`chords.ts`), charts and tuplets (`chart.ts`), melodies (`melody.ts`) and their ABC notation (`abc.ts`), places on the staff (`staff.ts`), the `lick` record of licks and exercises and their rhythm rule (`licks.ts`), Roman numerals (`roman.ts`), practice settings (`practice.ts`), chart editing (`edit.ts`) |
| `src/formats/` | iReal Pro import (`ireal.ts`) and export (`irealWrite.ts`), MusicXML import (`musicxml.ts`) and export (`musicxmlWrite.ts`), zip archives (`zip.ts`), share links (`share.ts`) |
| `src/library/` | the catalog (`catalog.ts`), saved tunes (`db.ts`), playlists (`playlists.ts`, `playlistChoice.ts`, export files in `playlistExport.ts` and `songExport.ts`), imports (`importTunes.ts`), saved styles, browser storage (`storage.ts`, and a screen's settings kept there: `useStoredSettings.ts`) |
| `src/ui/` | screens and controls: chart, lead sheet (`LeadSheet.tsx`, measured by `engraving.ts`, notes written on it by `useStaffInput.ts`), transport, mixer, menus, editor, Pattern Creator, loop picking (`useLoopPicking.ts`), keyboard shortcuts (`useWindowKeys.ts`), check-box filters (`CheckFilter.tsx`: Progressions, Playlists, Licks) |
| `src/exercises/` | Name the progression, Melodic Dictation (`MelodicDictation.tsx`, `melodicDictation.ts`), Chord Sightreading, Lead Sheet and Exercises Sightreading (`MelodySightreading.tsx`, `melodyReading.ts`: `arrangeMelody`), Lick Sightreading (`LickSightreading.tsx`, `lickReading.ts`), Free Improvisation (`FreeImprovisation.tsx`, `improvisation.ts`, `toneColors.ts`). Shared by the exercises: the key menu, Tonic and Cadence, status messages, MIDI notes held, source buttons and random song picker (`ExerciseControls.tsx`), and the catalog's progressions found in the lead sheets for a random lead sheet holding one (`useLeadSheetProgressions.ts`); by the sightreaders: where the music comes from, with the song list, Import and the catalog (`useSongSource.ts`, laid out by `SongWorkspace.tsx`), the band's settings (`useBand.ts`), the hand-over of endless lines (`useEndlessLine.ts`); by the melody screens: judging (`useMelodyJudging.ts`) and the Scoring button, sheet and score line (`ReadingControls.tsx`) |
| `src/lessons/` | The Lessons tab: its 61-week program (Unit 11, Baroque preludes, on the exercise builder's `prelude` kind), each step's page (the theory with staves and progressions in the step's key, what to do as a list with the first bars to play, why, references), the links that open a screen set up for a step, the targets that tick a step, progress kept on the device, the lesson songs' scale maps |
| `src/game/` | the game ([docs/GAME.md](../docs/GAME.md)): what it keeps (`gameState.ts`), the checks after practice (`gameCheck.ts`), missions (`missions.ts`), the streak and its freezes (`streak.ts`), achievements (`achievements.ts`), the shop and the room (`shop.ts`, `roomLayout.ts`), pixel art (`pixels.ts` the palette and sprites, `PixelArt.tsx`, `badgeArt.ts`, `roomArt.ts`, `uiArt.ts`), its look (`game.css`) and screens (`GameHome.tsx`, `GameToasts.tsx`, `StudioRoom.tsx`, `AchievementsPage.tsx`); the falling notes (`falling/`: `fallingNotes.ts` what falls and the grades, `FallingView.tsx` the canvas, `useFallingReader.ts` for a sightreader), Interval & Chord Invaders (`invaders/`: `invaders.ts` the rules, `InvadersGame.tsx` the screen, `invadersArt.ts`), the Runner (`runner/`: `RunnerView.tsx`, `runnerArt.ts`), Survival (`survival/`: `survival.ts` the rules, `SurvivalGame.tsx` the screen, `survivalArt.ts`), the sound effects (`sounds.ts`), the readers' Sync (`GameSync.tsx`), and the games' mistakes with their Focus option (`mistakes.ts`, `FocusOption.tsx`) |
| `scripts/` | builds the shipped lead sheets (`leadSheetCatalog.ts`, `pnpm run leadsheets`) and the licks (`lickCatalog.ts`, `lickExercises.ts` the vocabulary, `lickMining.ts`, `lickCuration.ts`, `pnpm run licks`; the chart helpers are in `src/exercises/builder/`) |
| `tests/` | the app's unit tests (`pnpm test`) |
| `e2e/` | the browser tests (Playwright, `pnpm run test:e2e`): every screen at three sizes, settings that must not restart the song, endless lines, Melodic Dictation, Export |
| `android/`, `ios/` | the native projects |

## Licenses

- The app. [AGPL-3.0-or-later](LICENSE), as OpenStand.
- [abcjs](https://github.com/paulrosen/abcjs), which draws lead sheets. MIT,
  Paul Rosen and Gregory Dyke.
- The GeneralUser GS sound bank. Its own terms, in
  `public/soundfonts/GeneralUser-GS-LICENSE.txt`.
- The double bass and the drums. Meatbass by Karoryfer Samples and Virtuosity Drums by
  Versilian Studios and Karoryfer Samples, public domain (CC0 1.0).
- The piano. Salamander Grand Piano by Alexander Holm, CC BY 3.0
  (https://creativecommons.org/licenses/by/3.0/), samples from the Tone.js audio set; how they
  were changed is in `public/soundfonts/Salamander-LICENSE.txt`.
- The Petaluma fonts. SIL Open Font License, `src/assets/fonts/Petaluma-OFL.txt`.
- The Press Start 2P font (the game's titles and counters). SIL Open Font License, `src/assets/fonts/PressStart2P-OFL.txt`.
- The themes' fonts, from the `@fontsource` packages (each with its license file). Bebas Neue
  and Oswald (Jazz), Caveat and Nunito (Watercolour), Fredoka (Cartoon), all SIL Open Font License.
- The song catalog in `public/catalog/` and `public/exercises/`. CC BY 4.0
  ([data license](../data/LICENSE.md)).
- The licks and exercises. `public/licks/licks.json` CC BY 4.0 ([docs/LICKS.md](../docs/LICKS.md)).
