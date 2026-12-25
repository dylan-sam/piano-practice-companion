# Piano Practice Companion

I wanted one place to practise jazz harmony at the piano with real songs, so I built
this. You can play along with a band on **38,307 chord charts**, train your ear on
chord progressions, sight-read chords and melodies on a MIDI keyboard, improvise,
and play a few retro games that train the same things. There's also a 61-week
jazz piano program that ends with improvising preludes in the style of Bach. It
runs in a desktop browser, and as an Android app.

The charts come from [ChoCo](https://github.com/smashub/choco), a big open chord
corpus that I checked and corrected (more in [the data](#the-data)). The player
started as [OpenStand](https://github.com/canbmaj7/openstand).

**[▶ Try it in your browser](https://dylan-sam.github.io/piano-practice-companion/)**
(no install) · **[Download the Android app](https://github.com/dylan-sam/piano-practice-companion/releases/latest)**

![The Chord Player](docs/images/player.png)

<img src="docs/images/phone.png" alt="The Chord Player on a phone" width="260">

- [What you can do](#what-you-can-do)
- [The data](#the-data)
- [Getting started](#getting-started)
- [Android and iOS apps](#android-and-ios-apps)
- [Publishing the web demo and releases](#publishing-the-web-demo-and-releases)
- [Project layout](#project-layout)
- [Documentation](#documentation)
- [License](#license)
- [Credits](#credits)

## What you can do

The home screen shows today's lesson, the practice areas and your statistics. The
part I use most is **To work on**. It learns from what you play and tells you what
trips you up. That can be half-diminished chords, triplets, a major third played on
minor chords, or the reason behind it, like forgetting the flats of the key
signature or reading a line as the space above it. **Practice weak spots** then
writes a short drill for exactly that.

You can pick the look under **Appearance**. There are four themes, each with a
light and a dark mode, and you can change their colours. Jazz (the default) looks
like an old record sleeve, Watercolour like a sketchbook, Cartoon like stickers,
and Sober is the plain look the app started with.

![The four themes, light mode above and dark mode below: Jazz, Watercolour, Cartoon and Sober](docs/images/themes.png)

| Area | Screens |
|---|---|
| **Play along** | [Chord Player](#chord-player), [Lead Sheet Player](#lead-sheet-player) |
| **Ear Training** | [Name the progression](#name-the-progression), [Melodic Dictation](#melodic-dictation) |
| **Sightreading** (MIDI keyboard) | [Chord Sightreading](#chord-sightreading), [Lead Sheet Sightreading](#lead-sheet-and-exercises-sightreading), [Exercises Sightreading](#lead-sheet-and-exercises-sightreading), [Lick Sightreading](#lick-sightreading) |
| **Improvisation** (MIDI keyboard) | [Free Improvisation](#free-improvisation) |
| **Lessons** | [a 61-week jazz piano program](#lessons) |
| **Games** (MIDI keyboard) | [Survival](#survival), [Runner](#runner), [Falling notes](#falling-notes), [Interval & Chord Invaders](#interval--chord-invaders), with [coins, missions, a streak, achievements and a studio room](#coins-missions-and-your-studio) |

<img src="docs/images/home.png" alt="The home screen" width="640">

Every screen and setting is described in [docs/EXERCISES.md](docs/EXERCISES.md),
and the code side in [studio/README.md](studio/README.md#screens).

### Chord Player

A band (bass, piano and drums) plays any of the 38,307 charts, or one of your own,
and you play along.

- Find a song by its title, or by a progression it uses (a ii-V-I, a I-V-vi-IV...).
- Pick one of eight styles (swing, jazz waltz, bossa nova, latin, baroque, ballad,
  blues, pop/rock) and one of 31 piano patterns, or make your own groove in the
  **Pattern Creator**. Change the key, the tempo and the number of choruses.
- Loop a few bars or a section of the song, go round all the keys, or speed up a
  little each chorus. The boxes over the sheet (A A B A) show the song's form, and
  a click on one loops that section.
- Tap a chord to see it on a keyboard, with the scales that go with it.
- The band can play chord substitutions (tritone subs, passing diminished
  chords...), drawn in blue on the sheet.
- Record yourself over the band and keep the takes as MIDI, MP3 or WAV.
- Write your own charts, or import iReal Pro playlists and MusicXML lead sheets.

<img src="docs/images/playlists.png" alt="The song list and its playlists" width="640">

### Lead Sheet Player

![The Lead Sheet Player](docs/images/lead-sheet.png)

Same band, but with the melody written on a staff and played by a saxophone (or
piano, violin, guitar, flute). It comes with **1,479 lead sheets** that are free to
share. That's 498 public domain songs from OpenEWLD and 981 Nottingham folk tunes
(see [docs/DATA.md](docs/DATA.md#lead-sheets-shipped-with-the-app)). You can add
more from MusicXML, from MuseScore for example.

### Name the progression

![Name the progression](docs/images/name-progression.png)

You hear a few bars of a real song with a gap in the chart, and you pick the
progression that fills it. Each level adds the next most common progression in the
catalog. Get 8 out of 10 right and you move up.

### Melodic Dictation

![Melodic Dictation](docs/images/melodic-dictation.png)

You hear a few bars and write the hidden notes, on the staff or with a MIDI
keyboard. The rhythm is already written, so you only look for the pitches.

### Chord Sightreading

![Chord Sightreading](docs/images/sightreading.png)

Play the chords of a chart on a MIDI keyboard (USB or Bluetooth) while the band
plays. It works on a song, a random song or an endless line of progressions. You
can also make it a voicing drill (shells, two hands, rootless, quartal).

### Lead Sheet and Exercises Sightreading

![Exercises Sightreading with the exercise builder](docs/images/exercise-builder.png)

Read a melody and play it with the band. Each note turns green, orange or red, and
you see your timing. With **Wait for me** the band stops until you play the right
note, which helps a lot at the start. **Read ahead** hides the music as it's played,
so your eyes have to stay ahead of your hands.

Exercises Sightreading has short exercises and licks. You can build your own
(arpeggios, scales, guide-tone lines, approach notes, intervals, Baroque preludes,
technique like Hanon or five-finger patterns) in any key, and save them. It also
has **175 licks**, some taken from the standards and some written for the app
([docs/LICKS.md](docs/LICKS.md)).

### Lick Sightreading

![Lick Sightreading](docs/images/lick-sightreading.png)

Pick a lick and some chords (a song, a random song or an endless line). The lick
is moved onto every chord, and you play it with the band.

### Free Improvisation

![Free Improvisation](docs/images/free-improvisation.png)

Improvise with the band over a song or an endless line. Every note you play is
written on the sheet in a colour that says whether it's a chord tone, a colour
tone, an approach note or outside the harmony.

### Lessons

![The Lessons tab](docs/images/lessons.png)

A jazz piano program of 61 weeks, 20 to 30 minutes a day. It goes from a first song
through the blues, the ii-V-I, minor keys, song form, altered dominants, ballads,
bossa and modal playing, and ends with improvised preludes in the style of Bach,
with his own pieces as the songs. Each day mixes hands together, a song learnt in
stages, improvising and ear training. Each step explains the idea first, then
opens the right screen already set up. Nothing is locked, so you can skip around
([docs/LESSONS.md](docs/LESSONS.md)).

<img src="docs/images/lesson-step.png" alt="A lesson step's page" width="640">

### Games

![The Games menu](docs/images/games.png)

The **Games** menu turns the same practice into retro arcade games, played on a
MIDI keyboard ([docs/GAME.md](docs/GAME.md)).

#### Survival

![Survival](docs/images/survival.png)

Enemies come at you from every side, and each one carries what kills it. A bat
needs a chord, a ghost a scale and a slime an interval. Play it and it falls. The
four circles are weapons that fire when you play a chord of their kind (major,
minor, dominant, diminished). Chords that move round the cycle of fifths make
combos. Last ten minutes to win.

#### Runner

![The Runner in Chord Sightreading](docs/images/runner.png)

Chord Sightreading as a game. The runner goes through the song with the band, and
every chord is a crate you break by playing it before the runner gets there.

#### Falling notes

![Falling notes in Lead Sheet Sightreading](docs/images/falling-notes.png)

The melody falls onto a keyboard and you play each note as it lands. Good timing
gets a Perfect.

#### Interval & Chord Invaders

![Interval & Chord Invaders](docs/images/invaders.png)

Ear training as Space Invaders. One invader at a time plays an interval or a chord,
and you name it (with the buttons or the keyboard) to shoot it down. A wrong
answer costs a shield and shows you the right one.

#### Coins, missions and your studio

<img src="docs/images/game-home.png" alt="Coins, the daily gift and the three daily missions on the home screen" width="640">

Practising earns coins. There's a daily gift, three daily missions and a bonus for
days in a row. The streak is forgiving, since one minute counts and a streak freeze
covers a missed day.

<img src="docs/images/studio-room.png" alt="A pixel-art studio room with a grand piano and a band" width="640">

The coins buy things for your own pixel-art studio, like a bigger room, a grand
piano, band members, furniture and pets.

<img src="docs/images/achievements.png" alt="The achievements page" width="640">

There are 35 achievements for real milestones, each with a pixel-art medal. Nothing
costs real money, and you can hide any of this under Appearance.

## The data

The catalog is a SQLite database (`data/progressions.sqlite`) of 38,307 songs
with their keys, time signatures and 2.5 million chords, each chord stored at
its bar and beat with its length. It is built from:

| Source | Songs |
|---|---|
| [ChoCo v1.0.0](https://github.com/smashub/choco/releases/tag/v1.0.0): Wikifonia, Band-in-a-Box (BiaB), Real Book, Nottingham, When in Rome, Rock Corpus, Jazz Corpus, Schubert Winterreise | 15,141 |
| ChoCo's iReal Pro playlists, read from their original `irealb://` links | 2,064 |
| iReal Pro forum charts collected by ChoCo, curated | 23,223 |
| Duplicate and near-identical versions removed | −2,121 |

**How I curated it.** I only kept chord charts that have a key. That leaves out
ChoCo's audio-based annotations, the collections it licenses for non-commercial
use only, and songs with no key. Exact duplicates, and versions that differ by
two chords or fewer, are kept once. A forum chart stays only if it brings a new
song (or it's a popular version posted in several threads). Practice exercises,
placeholders and charts shorter than four bars are gone.

### How the database stores a song

Every song is one row of the `tracks` table and a list of **events** (chords,
keys, time signatures), each stored at its bar and beat with its length, in one
chord notation for every source ([docs/CHORD_NOTATION.md](docs/CHORD_NOTATION.md)).
Roman numerals aren't stored, they're worked out from the chords and the key. The
full layout is in [docs/DATA.md](docs/DATA.md#database-layout).

### What was fixed

ChoCo converts each collection from its original format, and some of those
conversions have errors. I checked each collection against its source. The fixes
happen **while ChoCo's files are read** (`import_choco.py`, `ireal_playlist.py`).
Nothing is edited by hand, so a rebuild always gives the same result. Here are
the main ones.

| Problem in ChoCo | Songs | Fix |
|---|---|---|
| Chords on "beat 0" of a bar (Band-in-a-Box) | 2,295 | read as the last beat of the bar before |
| Chord lengths counted in dotted quarters in 6/8 and 12/8 (Wikifonia, Nottingham, When in Rome, Winterreise) | 752 | each collection read with its own way of counting |
| iReal Pro bars shared equally between their chords, and damaged chord symbols (`7alt` became `7at`) | 25,287 | charts read again from their original `irealb://` links, cell by cell |
| Time signatures taken from another song (Real Book) | 142 | 4/4, except the twelve real waltzes |
| Major or minor missing or wrong (Band-in-a-Box, Rock Corpus, Real Book, Wikifonia) | many | taken from another version of the song, or decided by the chords |
| Grace chords of zero length, broken repeat signs | 474 + 273 | dropped, or the chart left out |

Every fix, with examples and numbers, is in [docs/DATA.md](docs/DATA.md#corrections-to-choco).

## Getting started

### Requirements

- **Python 3.10** or newer, standard library only (the data and the server).
- **Node.js 22** or newer and **pnpm** (`npm install -g pnpm`) (the app).
- For Chord Sightreading in a desktop browser, a browser with Web MIDI:
  Chrome, Edge or Opera (Firefox asks for a permission; Safari has none).
- About 1 GB of disk space for the ChoCo download and the database.

How to install Node.js and pnpm is explained in [Android: build it yourself](#android-build-it-yourself).

On Windows, if PowerShell refuses to run `pnpm` ("running scripts is
disabled"), run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or
type `pnpm.cmd` instead of `pnpm`.

### 1. Download ChoCo

The database is built from the ChoCo release, too large for this repository.
Download [`v1.0.0.zip`](https://github.com/smashub/choco/releases/download/v1.0.0/v1.0.0.zip)
(187 MB) and save it at the project root as **`choco-v1.0.0.zip`**. The two
other ChoCo files, `choco-ireal-raw-5fe168f.zip` (ChoCo's raw iReal Pro charts)
and `choco-nottingham-bass-5fe168f.zip` (corrected Nottingham basses), are in
the repository.

### 2. Build the data

From the project root:

```sh
python build_database.py        # data/progressions.sqlite (about 2 minutes)
python find_progressions.py     # data/common_progressions.json: the songs of each catalog progression
python build_exercises.py       # studio/public/exercises/: questions of Name the progression
python build_mobile_catalog.py  # studio/public/catalog/: the catalog bundled in the phone apps
```

The files the app reads (`studio/public/exercises/`, `studio/public/catalog/`)
are in the repository, so the phone apps can be built without this step. The
desktop server needs the database.

### 3. Build and run the app

```sh
cd studio
pnpm install
pnpm run build
cd ..
python server.py                # or double-click start.bat on Windows
```

If the window says that Windows has reserved port 8765, restart the computer, or
follow the commands it prints to keep the port free for good. Windows tools such as
Hyper-V, WSL and Docker reserve ports when the computer starts. If an old server window
still holds the port, `server.py` stops it by itself.

The app opens at <http://127.0.0.1:8765/>. While changing the app, run
`pnpm run dev` in `studio/` for live reload, with `server.py` running for the
song search.

### Tests

```sh
python -m unittest discover     # the data pipeline, from the project root
cd studio
pnpm test                       # the app (vitest)
pnpm run lint
npx playwright install chromium # once, for the browser tests (set PLAYWRIGHT_BROWSERS_PATH to a writable folder if needed)
pnpm run test:e2e               # the browser tests (Playwright) on the built app
```

The browser tests (`studio/e2e/`) open every screen on a computer and on
phones; GitHub runs all the tests on every push (`.github/workflows/tests.yml`).

### Adding your own iReal Pro playlists

Put iReal Pro playlist files (`.txt` or `.html` with `irealb://` links, as
iReal Pro exports them) in `data/ireal-playlists/` and build the data again
(step 2). Their songs join the catalog as "iReal Pro playlists". The app can
also import playlists itself (**Import** in the Chord Player); those
are kept in your browser only.

## Android and iOS apps

The phone apps are the same app in a native shell made with
[Capacitor](https://capacitorjs.com) 8, with the song catalog bundled (no
server needed) and native MIDI input over USB and Bluetooth.

### Android: install the ready-made APK

The quickest way to get the app on an Android phone (Android 7.0 or newer),
with nothing to build:

1. On the phone, open the
   [latest release](https://github.com/dylan-sam/piano-practice-companion/releases/latest)
   and tap `piano-practice-companion-debug.apk` (22 MB) under **Assets**. The
   same file is also in the repository, at
   [`releases/piano-practice-companion-debug.apk`](releases/piano-practice-companion-debug.apk)
   (open the link, then **Download raw file**).
2. Open the downloaded file. Android asks to allow installing apps from your
   browser or file manager. Allow it for that app, then tap **Install**.
3. The app appears as **Piano Practice Companion** among your apps.

This APK is a test build of the latest version, signed with a development key
rather than a Play Store key, so Android may warn that the app is from an
unknown developer. To update it, install the newer APK over the old one; if
Android refuses because the signature differs, uninstall the old app first
(you lose your saved tunes and settings then, so export your playlists first).

### Android: build it yourself

**Tools to install first** (once):

1. **Node.js 22 or newer** from [nodejs.org](https://nodejs.org) (take the LTS
   version). Node.js runs the JavaScript tools that build the app. Check it in a
   new terminal with `node --version`.
2. **pnpm**, the package manager this project uses (it downloads the
   libraries the app is built with, at the versions of `studio/pnpm-lock.yaml`).
   Install it with npm:

   ```sh
   npm install -g pnpm
   pnpm --version
   ```

   (`corepack enable pnpm` works too.) On Windows, if PowerShell answers that
   running scripts is disabled, run
   `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or type
   `pnpm.cmd` instead of `pnpm`.
3. **Python 3.10 or newer** from [python.org](https://www.python.org)
   (on Windows, tick "Add python.exe to PATH" in the installer). The build
   uses it to pack the app's source code.
4. **[Android Studio](https://developer.android.com/studio) 2025.2.1 or
   newer.** It includes the Java the build needs (JDK 21) and downloads the
   Android SDK. On its first start, accept the standard setup, and install
   the SDK platform 36 when it asks. Uninstall older Android Studio versions,
   or Gradle may find their old Java.

**Build the app**, from `studio/`:

```sh
pnpm install
pnpm run native     # rebuilds the phone catalog and the app, and copies them into android/ and ios/
pnpm run android    # opens the project in Android Studio
```

Without the database (step 2 skipped), run `pnpm run sync` instead of
`pnpm run native`. It uses the catalog already in `studio/public/catalog/`.

In Android Studio, wait for the Gradle sync to finish, then choose
**Build → Build Bundle(s) / APK(s) → Build APK(s)**. The APK is written to
`studio/android/app/build/outputs/apk/debug/app-debug.apk`. Copy it to your
phone and open it (allow installing apps from that source), or connect the
phone with USB debugging on and press **Run**. A Play Store release needs a
signed bundle (**Build → Generate Signed Bundle / APK**).

Run `pnpm run native` (or `pnpm run sync`) again after every change to the app
or the data, before building. Command-line builds and common errors (Java
version, `JAVA_HOME`, PowerShell) are covered in [docs/MOBILE.md](docs/MOBILE.md#building).

### iOS (not tested yet)

The Xcode project is in `studio/ios` but has never been built. You need a Mac
with **Xcode 26** or newer and its command line tools
(`xcode-select --install`), and an Apple account to sign the app. The app
targets iOS 15 and later and uses Swift Package Manager (no CocoaPods). From
`studio/`:

```sh
pnpm install
pnpm run native
pnpm run ios        # opens the project in Xcode
```

In Xcode, choose your team under **Signing & Capabilities**, pick a device or a
simulator, and press **Run**. The first build is also the first compile of the
MIDI plugin (`ios/App/App/MidiPlugin.swift`), so expect to fix small errors.
Publishing on the App Store raises a license question (see [License](#license)).

How the bundled catalog, native MIDI and phone layouts work is in
[docs/MOBILE.md](docs/MOBILE.md).

## Publishing the web demo and releases

Two GitHub Actions workflows publish the app (`.github/workflows/`):

| Workflow | Runs when | Does |
|---|---|---|
| `pages.yml` (Web demo) | every push to `master`, or by hand (Actions → Web demo → Run workflow) | builds the app with the song catalog bundled (`VITE_BUNDLED_CATALOG=1`, no server needed) for the folder `/piano-practice-companion/`, and publishes it on GitHub Pages |
| `tests.yml` (Tests) | every push and pull request | checks the app's types and lint, runs the unit tests, then the browser tests on the app built as for the web demo |
| `release.yml` (Release) | a version tag is pushed (`v1.0.0`, `v1.1.0`...) | creates a GitHub release with `releases/piano-practice-companion-debug.apk` attached, and the notes of `releases/<tag>.md` (or a list of the commits when there is no such file) |

The web demo needs GitHub Pages turned on once: **Settings → Pages → Build and
deployment → Source: GitHub Actions**. To publish a new release, rebuild the APK,
copy it to `releases/piano-practice-companion-debug.apk`, write its notes in
`releases/v1.1.0.md`, commit, then:

```sh
git tag v1.1.0
git push origin master v1.1.0
```

The app can be served from any folder. `BASE_PATH=/my-folder/ pnpm run build`
builds it for `https://example.org/my-folder/` (add `VITE_BUNDLED_CATALOG=1`
when there is no `server.py` behind it).

## Project layout

```
build_database.py        builds data/progressions.sqlite from the sources in data/sources.json
import_choco.py          reads the ChoCo release and corrects its errors
ireal_playlist.py        reads irealb:// charts (repeats, cells) and curates the forum charts
track_store.py           writes songs to the database; settles key modes (key_modes.py)
song_dedupe.py           removes duplicate and near-identical versions
chord_notation.py        the chord, key and Roman numeral notation used everywhere
score_timing.py          bar and beat positions in every meter
common_progressions.py   the catalog progressions; find_progressions.py finds them in the songs
build_exercises.py       questions of Name the progression
build_mobile_catalog.py  the catalog bundled in the phone apps
build_nottingham_fix.py  rebuilds the Nottingham correction file from the ChoCo repository
weimar_playlist.py       turns Weimar Jazz Database solos into lead sheets in weimar/ (test files, not shipped, not in git)
left_hand_patterns.py    the piano patterns (data/left_hand_patterns.json)
server.py                serves the app and the song search on http://127.0.0.1:8765/
score_search.py          song search, versions and their order
studio_bridge.py         turns a song of the database into an app chart
tests/                   Python tests
data/                    sources list, licenses; the database and catalogs once built
weimar/                  Weimar Jazz Database solos and licks for testing (made locally, not in git)
docs/                    documentation and screenshots
studio/                  the app (React, TypeScript, Vite) and its Android and iOS projects
  src/engine/            arranges a chart into MIDI: bass, piano, drums, melody
  src/audio/             synthesizer (SpessaSynth), mixer, MIDI input
  src/music/             chords, charts, melodies and their ABC notation, Roman numerals, practice
  src/exercises/         the practice screens; the exercise builder in src/exercises/builder/
  src/lessons/           the Lessons tab: the program, the step pages and their theory
  src/game/              the games (Survival, Runner, falling notes, Invaders), coins, missions,
                         streak, achievements and the pixel-art studio room
  scripts/               builds the shipped lead sheets, the licks (docs/LICKS.md) and the app icons
  src/ui/                screens and controls
  src/formats/           iReal Pro and MusicXML import and export, share links
  tests/                 app tests
```

## Documentation

- [docs/DATA.md](docs/DATA.md) has the sources, the database layout and every correction.
- [docs/CHORD_NOTATION.md](docs/CHORD_NOTATION.md) explains how chords are written and read.
- [docs/EXERCISES.md](docs/EXERCISES.md) describes every practice screen in detail.
- [docs/LESSONS.md](docs/LESSONS.md) is about the Lessons tab and its program.
- [docs/GAME.md](docs/GAME.md) is about the games, coins, missions and the studio room.
- [docs/LICKS.md](docs/LICKS.md) explains where the licks come from.
- [docs/MOBILE.md](docs/MOBILE.md) covers the Android and iOS apps.
- [studio/README.md](studio/README.md) is the app's code, its styles and piano patterns.
- [PATTERN_AUDIT.md](PATTERN_AUDIT.md) lists the piano patterns and their sources.
- [AGENTS.md](AGENTS.md) has the coding conventions.

## License

**Code: [GNU AGPL-3.0-or-later](LICENSE).** The app is a modified version of
OpenStand, which is under the AGPL, so the app and the rest of this project's
code are too. You may use, change and share it, also commercially, as long as
everyone who uses your version, including over a network, can get its source
code under the same license. That's why the home page's footer links the GitHub repository
([dylan-sam/piano-practice-companion](https://github.com/dylan-sam/piano-practice-companion)),
which also holds the licences and the credits (ChoCo, OpenStand, the Salamander
Grand Piano).

**Data: [CC BY 4.0](data/LICENSE.md).** The database and the catalogs built
from it (`data/`, `studio/public/catalog/`, `studio/public/exercises/`) are
adapted from ChoCo, which is under CC BY 4.0. You may share and adapt them,
also commercially, if you credit ChoCo (see [Credits](#credits)). The ChoCo
collections licensed for non-commercial use only (CASD, JAAH, Mozart Piano
Sonatas) are not included. The iReal Pro forum charts were contributed by forum
users and are distributed by ChoCo. The catalog holds chord symbols, titles,
composers and keys only. No melodies, lyrics or recordings.

**Licks** ([docs/LICKS.md](docs/LICKS.md#rights-and-credits)). The vocabulary
licks in `studio/public/licks/licks.json` are CC BY 4.0, and the licks from the
standards are public domain. The licks mined from the Weimar Jazz Database (ODbL
1.0) aren't shipped. They're only built in the `weimar/` folder of your own copy,
which git ignores.

**Libraries, sound bank and fonts** keep their own licenses. That's abcjs (MIT), GeneralUser GS
(`studio/public/soundfonts/GeneralUser-GS-LICENSE.txt`, free to use, also
commercially), the Salamander Grand Piano (CC BY 3.0, Alexander Holm,
`studio/public/soundfonts/Salamander-LICENSE.txt`), the recorded double bass
(Meatbass by Karoryfer Samples) and drum kit (Virtuosity Drums by Versilian
Studios and Karoryfer Samples), both public domain (CC0), Petaluma
(`studio/src/assets/fonts/Petaluma-OFL.txt`), Press Start 2P
(`studio/src/assets/fonts/PressStart2P-OFL.txt`, the game's font), IBM Plex,
and the themes' fonts (Bebas Neue, Oswald, Caveat, Nunito, Fredoka), all under the
SIL Open Font License. The game's pixel art is drawn for
this project in the Sweetie 16 palette by GrafxKid (free to use).

Apple's App Store terms are generally seen as incompatible with the AGPL, so
publishing the iOS app there would need the OpenStand authors to agree. Google Play has no such restriction. This is not legal advice.

## Credits

- **Data.** J. de Berardinis, A. Meroño-Peñuela, A. Poltronieri and V. Presutti,
  "ChoCo: a Chord Corpus and a Data Transformation Workflow for Musical Harmony
  Knowledge Graphs", *Scientific Data* 10, 641 (2023).
  [Dataset](https://github.com/smashub/choco), [license](data/CHOCO_LICENSE.md).
  ChoCo gathers collections by their own authors, among them Wikifonia, the
  Band-in-a-Box Internet Corpus, the Real Book, the Nottingham Music Database,
  When in Rome, the Rock Corpus, the Jazz Corpus, Schubert Winterreise and
  iReal Pro charts.
- **Player.** [OpenStand](https://github.com/canbmaj7/openstand)
  (AGPL-3.0-or-later), revision `9d49d2a`, modified for this project, with
  later OpenStand work taken in up to #239 (December 2026), like the band's comping
  in phrases, its pianist, drummer and walking bass, the recorded bass and
  drums, the chords played as written, and the drawing four times a beat
  (see [studio/README.md](studio/README.md)).
- **Synthesizer.** [SpessaSynth](https://github.com/spessasus/SpessaSynth);
  sound bank GeneralUser GS by S. Christian Collins; piano: Salamander Grand Piano
  by Alexander Holm (CC BY 3.0), samples as prepared by [Tone.js](https://github.com/Tonejs/audio);
  double bass: [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass) by Karoryfer
  Samples (CC0); drums: [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums)
  by Versilian Studios and Karoryfer Samples (CC0).
- **What makes chords and notes hard** (`studio/src/game/skills.ts`) follows OddKeys'
  model of the player ([jasperdevs/odd-keys](https://github.com/jasperdevs/odd-keys),
  GPL-3.0), written again for jazz chords and melodies. The reasons behind repeated
  mistakes (a key signature left out, a line read as a space...) follow the idea of
  [Reprise](https://github.com/Alireza-RS/reprise)'s mistake patterns, with no code taken.
- **Code adapted from other projects.** The technique exercises from
  [Étude](https://github.com/knervous/Etude) (`src/practice/technique.ts`, MIT No
  Attribution), with its read-ahead drill as Practice > Read ahead; the difficulty
  estimator from [Pianor](https://github.com/inq-OS/pianor)
  (`src/core/difficulty/estimator.ts`, MIT, Copyright (c) 2026 Pianor contributors), its
  bar-by-bar scoring and weights reworked for lead sheets, and its skill radar as
  the skill chart.
- **Music engraving.** [abcjs](https://github.com/paulrosen/abcjs) by Paul Rosen
  and Gregory Dyke (MIT), which draws the lead sheets.
- **Lead sheets.** [OpenEWLD](https://github.com/00sapo/OpenEWLD) by
  F. Simonetta (public domain Wikifonia scores; Discogs data CC0), and the
  Nottingham Music Database by E. Foxley, revised by J. Allwright, as kept by
  ChoCo (CC BY 4.0).
- **Test melodies and test licks** (not shipped). The Weimar Jazz Database (ODbL 1.0),
  M. Pfleiderer, K. Frieler, J. Abesser, W.-G. Zaddach and B. Burkhart (eds.),
  *Inside the Jazzomat: New Perspectives for Jazz Research*, Schott Campus
  (2017). [Jazzomat Research Project](https://jazzomat.hfm-weimar.de/). The
  common patterns follow the Dig That Lick project (K. Frieler, F. Hoeger,
  M. Pfleiderer and S. Dixon, ISMIR 2018).
- **Exercises and lessons.** The triad, interval and rhythm drills and the
  order of the Lessons tab follow K. B. Kelly and E. Rasmussen, *A Guide to
  Exploring Jazz Improvisation - Book 1* (Maricopa Open Digital Press, 2023,
  CC BY 4.0). The lesson songs' left-hand patterns follow J. Siskind, *Playing
  Solo Jazz Piano* (2022), M. Levine, *The Jazz Piano Book* (Sher Music, 1989)
  and E. R. Winn, *How to Play Ragtime* (1913), in our own notes. Unit 11's
  Baroque preludes follow J. Mortensen, *The Pianist's Guide to Historic
  Improvisation* (Oxford University Press, 2020), A. Gross, "The Improvisation
  of Figuration Preludes" (*Journal of Music Theory Pedagogy* 27, 2013) and
  K. Camus, *Improvise ton premier prélude, comme Bach*, M. Callahan,
  "Improvising Motives" (*Integral* 24, 2010) and R. Gjerdingen, *Music in the
  Galant Style* (2007), ideas only. Its Bach pieces come from the Mutopia
  Project's scores (typeset by T. Erbsland, J. Bagterp and A. Garvin, public
  domain; BWV 939 by H. Dezelski, CC BY-SA 3.0, its lead sheet shared under the
  same licence): [DATA.md](docs/DATA.md#lessons-tunes).
- **Ideas** (no code taken). The Check menu of the reading screens (melody,
  chords or both hands) follows the hand choice of
  [PianoBooster](https://github.com/pianobooster/PianoBooster) (GPL); the note
  colours of Free Improvisation follow the note coloration of
  [Impro-Visor](https://github.com/Impro-Visor/Impro-Visor) (GPL-2.0-or-later).
- **Practice tools.** The screen wake lock, the backup file, the mistakes per bar and
  adaptive tempo follow [PianoTeacher](https://github.com/raxp122/PianoTeacher) by
  raxp122 (MIT); the wake lock, the backup format and the tempo rule are adapted
  from its code (credited in `wakeLock.ts`, `backup.ts` and `useAdaptiveTempo.ts`).
- **Fonts.** Petaluma (Steinberg), IBM Plex (IBM).

This project was built with the help of GPT-6 Sol and Opus 5.5.
