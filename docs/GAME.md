# The game

![The Games menu](images/games.png)

The game makes daily practice a habit. It is meant to be kind. Practice counts
however it is done, nothing is lost loudly, and nothing costs real money. All of
it is kept on the device (browser storage, key `eartraining:game`) and is
removed by *Delete all my data*. The code is in `studio/src/game/`.

Every part can be hidden in **Appearance → Game** on the home screen:

| Setting | Hides |
|---|---|
| Coins, daily missions and my studio | the coins, daily gift, missions, the studio room and their toasts |
| Streak (days in a row) | the streak, its freezes and bonuses, and the *Days in a row* statistic |
| Achievements | the achievements' button and toasts (they keep being counted) |
| Hit effects (Perfect, Good) in the games | the grades, bursts and combos of the falling notes, Invaders, the Runner and Survival (also in each screen's Display menu) |
| Sound effects in the games | the shots, explosions, the invaders' march and Survival's sounds, made on the spot with the Web Audio API (`sounds.ts`, no sound files) |

The **Games** menu of the home screen gathers Survival, the Runner, the falling
notes and Interval & Chord Invaders. Its Runner and falling notes open Chord and
Lead Sheet Sightreading with that reader turned on (`?reader=runner`,
`?reader=falling`) for that visit only. Turned off or on during the game, it changes nothing kept,
and the sightreader opened from its own menu shows the sheet. Turned on in a sightreader's Display
menu, a reader stays on there, the Runner and the falling notes each on its own
(`src/ui/display.ts`, key `eartraining:sightreading-readers`).

A MIDI keyboard connected on one screen stays connected on the others, games included
(`src/audio/midiConnection.ts`, the app's one connection, shared by every screen), and one
plugged in while a game plays is found. With none there, Connect looks for one for 10 seconds,
says "Keyboard not found" for a moment, then offers Connect again; one plugged in later is still
found.

## Coins

| How | Coins |
|---|---|
| Daily gift (a button on the home screen, once a day) | 10 |
| A daily mission completed | 15 |
| All three missions of a day | 25 more |
| Days in a row: 3, 7, 14, 30, 50, 100, then every 50 | 20, 50, 80, 150, 200, 400, then 400 |
| An achievement: bronze, silver, gold | 20, 50, 100 |

A day with the gift and its three missions gives 80 coins. Coins spent are not
taken from *coins earned*, which an achievement counts.

## Daily missions (`missions.ts`)

![Coins, the daily gift and the missions on the home screen](images/game-home.png)

Three a day. One about **time** (practise 10 or 20 minutes, 10 minutes of
lesson steps), one about **right answers** (30 or 60 right, 25 chords or notes
right while sightreading, 10 right in ear training, 20 Perfect hits, 15
invaders shot down, 30 enemies or 3 combos in Survival) and one
that sends you somewhere else in the app (finish a lesson step, improvise,
play along, train your ear, clear 2 waves of Invaders, a Runner run, a piece
with falling notes, a minute of Survival). They are picked from the date, so they
stay the same all day, and measured from the practice log
(`library/practiceLog.ts`) and the game's events, so practice done before the
home screen is opened counts too. A mission is rewarded as soon as it is done
(a toast says so); one mission a day can be swapped for another of its kind.

## The streak (`streak.ts`)

A day counts with **one minute** of practice (`PRACTISED_SECONDS` in
`library/practiceStats.ts`, the same rule as the *Days in a row* statistic).
A **streak freeze** keeps a missed day. There is one to start with, one more
for every 7 days in a row, at most three held, and more can be bought in the
studio (40 coins). When the days missed since the last day kept are no more
than the freezes held, they are kept at once, the day after; today is never
frozen, since there is still time to practise. A streak that ends is not
announced. The home screen just offers to start a new one.

## Achievements (`achievements.ts`, `badgeArt.ts`)

![The achievements page](images/achievements.png)

Thirty-five milestones of real practice, each a medal (bronze, silver or gold)
with a picture. First practice, 1, 10 and 50 hours, 3, 7 and 30 days in a row,
1, 25 and 100 lesson steps, 100, 1,000 and 10,000 chords or notes right while
sightreading, 50 and 500 right in ear training, 30 minutes of improvising, 2
hours of playing along, 1 and 50 missions, 1,000 coins earned, 5 things bought
for the studio, a full band (bassist, drummer and sax player), 100 Perfect
hits, 10 pieces played with falling notes, wave 5 of Invaders, a Runner run
without a miss, 10 Runner runs, wave 10 and 5,000 points in Invaders, 1,000
Perfect hits, 10 combos and 500 enemies in Survival, 5 and 10 minutes of
Survival, and the *Jazz legend* for all the others. The achievements
screen shows each locked one with how far it is. They are checked when the app
opens, after each write of the practice log (every 10 seconds of practice) and
after each game event (`gameCheck.ts`).

## The studio room (`shop.ts`, `roomLayout.ts`, `roomArt.ts`)

![A studio room with a grand piano and a band](images/studio-room.png)

Setting `FREE_FOR_TESTING` in `shop.ts` to true makes everything free, to try
the cosmetics out (it is false, things cost their price).

A pixel-art room, seen from the front. It starts small with cream walls, a
light wood floor, a keyboard on a stand and you. Coins buy two bigger rooms
(more places for things), wallpapers, floors, keyboards (upright, electric and
grand pianos), instruments (guitar and amp, saxophone, double bass,
vibraphone, drum kit), band members (bassist, drummer, sax player, producer),
windows, wall art, shelves, seats, rugs, lamps, plants and pets. Buying places
a thing at once in the first free place of its kind (or in place of the first
one); things owned can be put away and placed again for free. Band members can
be dressed. Hair, skin, top and trousers, each with its own shade. Each holds
their instrument. The bassist a double bass, the sax player a saxophone, the
drummer their sticks, the producer a laptop (and headphones). You (also the
runner and the hero of Survival) wear the look chosen for "You".

## Falling notes (`falling/`)

![Falling notes in Lead Sheet Sightreading](images/falling-notes.png)

An alternative to the sheet in Lead Sheet, Exercises and Lick Sightreading
(**Display → Falling notes**), and so in the lessons that open them. Notes fall
onto a keyboard in time with the band, as slim bars with round ends and the
note's name at their foot. They fall on a dark stage, in light mode too, over
an ivory keyboard with rounded keys. Each theme has its own colours
(`stageColors.ts`). Sober has night blue with amber and violet, Jazz navy with
gold and blue, Watercolour slate with terracotta and soft blue, Cartoon indigo
with yellow and pink. The right hand takes the warm colour and the left hand
the cool one. A note hit turns green, a note passed without a hit turns grey,
and a wrong key flashes red. The key you hold lights up in the colour of its
note. A faint line crosses the stage at each chord change, with the chord's
name at its right end, the size of the notes' names. It is written as the
Display menu writes chords, and a chord held over the next bar draws no new
line (`chordChanges`). The keyboard spans the notes from C to C, two octaves at least. A wider
screen shows more octaves (keys about 40 px wide, up to seven), with the song's
notes kept in the middle, and the falling notes take the whole width beside the
song list. On a phone it
holds only the song's notes, from the white key below the lowest to the one above the highest
(ten white keys at least, `fittedRange`), and says so when even those are too many to draw keys
16 px wide.
It is offered only where every note to play is known (`fallingNotes.ts`):

| Reading check | What falls |
|---|---|
| Melody only | the melody, right hand |
| Melody, hands together | the melody, and the same notes an octave below for the left hand |
| Melody and chords, or chords only, with the left hand at a lesson stage | the melody (unless chords only) and the left hand of the stage over the band's own timeline: the bass note of each chord held (stage 1), the chord's required notes on every beat (stage 2), or the band's piano pattern with its swing (stage 3), by the same rules as the lesson pictures (`lessons/songExcerpt.ts`, `handEvents`) |
| Chords in any voicing and rhythm | nothing: the Display menu says why |

In the Baroque prelude steps of the Lessons (Unit 11), a written figuration (or
the upper of two voices) falls in the right hand's colour over the bass of each chord in the left hand's colour; the steps of block chords in any
rhythm have nothing to drop, and those of your own figuration drop the chord's
notes on every beat, as a guide.

The judging is the screen's own (`exercises/useMelodyJudging.ts`). The
falling notes are told of each key judged and grade each right one by how
close it lands to its note. **Perfect** within a tenth of a beat, **Good**
otherwise. With hit effects on, each grade shows with a widening ring, and a
combo counts the hits in a row. Perfect and Good hits count for the missions
and achievements, and a piece played to its end too. On a phone held upright
the screen asks to be turned sideways.

## Interval & Chord Invaders (`invaders/`)

![Interval & Chord Invaders](images/invaders.png)

An ear-training game (**Ear Training → Interval & Chord Invaders**). A wave of
eighteen note-shaped invaders marches across and comes down. One at a time an
invader of the lowest row glows and sounds its question:

- **Intervals.** Any of the twelve, from the minor 2nd to the octave, played
  up, down, together or mixed, starting from any note.
- **Chords.** Roman numerals of a major key, in four-note voicings over their
  bass. The triads (I to vii°), the 7th chords (IΔ7 to viiø7), and borrowed
  and secondary chords (iv, ♭III, ♭VI, ♭VII, II7, VI7).

The key is chosen (or random); its tonic (intervals) or its cadence I–IV–V–I
(chords) plays first. Answer with the buttons, the number keys (Space hears it
again), or on a MIDI keyboard. An interval's second note in any octave, a chord
in any voicing (`matchesPlayedChord`, as in Chord Sightreading), judged once as
many different notes are held as the chord has (a doubled root counts once). A right answer
shoots the invader down. 100 points, 50 more when answered within 2.5 seconds
(Perfect), times the combo (up to 4). A wrong one costs a shield; the right
answer is shown and heard again. Each wave comes faster (the speed can be set, slow, normal or fast); the game ends when the
three shields are gone or the invaders reach them. Answers count in the
practice log's ear training; waves cleared and the best wave count for the
missions and achievements. A wrong answer is remembered as a mistake to work on,
and **Focus on my mistakes** asks it again more often ([below](#mistakes-to-work-on-mistakests-focusoptiontsx)).

## The Runner (`runner/`)

![The Runner in Chord Sightreading](images/runner.png)

An alternative to the chart in Chord Sightreading (**Display → Runner**), for
songs and infinite lines. You (dressed as in your studio) run through the song
in time with the band; each chord is a crate on the track with its name above,
reached when the chord begins, its length marked on the ground. Play it while
it lasts, judged as on the chart (the voicing asked included), and the crate
breaks open. **Perfect** within about a third of a beat of the change, **Good**
later. A chord missed turns its crate red and trips the runner. A crate reaches
the runner's front as its chord begins and waits there while the chord is due,
so the chord to play is always in front of the runner. A run finished counts
for the missions, a run without a miss (four chords at least) for an
achievement.

### Sync

The falling notes and the Runner draw what is heard, the band's position less
the output's delay. The delay the device reports, plus the Mixer's **Sync**
(−300 to +300 ms) for speakers and headphones that do not report theirs
(Bluetooth). The judging of the keys waits for the same delay, so what is drawn,
what is heard and what is judged stay together. The Sync is shown under both
readers (`GameSync.tsx`), the same setting as the Mixer's. If notes reach the
keyboard before they are heard, raise it; if after, lower it. The **Delay check** beside it
measures it, as under the Mixer's Sync.

## Survival (`survival/`)

![Survival](images/survival.png)

A survivors-like game (**Games → Survival**), played with a MIDI keyboard. You
stand in the middle; enemies come from every side, faster as the minutes go,
with a boss every two minutes. Each has what destroys it written on it, and a
look of its own:

| Enemy | Destroyed by |
|---|---|
| Bat (red) | its chord, written as the sheets write it (C7, F−7 or Fm7 as chosen in Display, B♭△ for a major 7th, Eø7, A°), in any voicing or inversion |
| Ghost (white) | five notes of its scale in a row, each the next one up (or down), in any octave: Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Locrian, major or minor pentatonic |
| Slime (green) | an interval, its two notes: E↑M3 is an E, then the G♯ a major 3rd above (↓ goes down; m minor, M major, P perfect, and the tritone written out) |
| Boss (orange bat) | its chord, three times |

Settings. Which enemies come, triads only or 7th chords too, natural roots only
or all twelve, the enemies' speed (slow, normal, fast, they also come less or
more often), a practice mode where enemies do no harm, and **Focus on my
mistakes** ([below](#mistakes-to-work-on-mistakests-focusoptiontsx)). A long label (F
Mixolydian) is written on two lines. What enemies carry is written in the app's
own font, which has the chord signs; the Runner's crates too.

**Weapons.** Four circles at the bottom, *Maj*, *min*, *Dom* and *Dim*. Bright
when ready; after firing a circle turns grey and its colour comes back
clockwise as the cooldown runs out. Every chord played (read from the keys held, `heldChord`) fires its
family's circle when it is ready. **Maj**, major chords (C, C△), heals you and
pushes the near enemies back; **min**, minor chords (C−, C−7), slows every enemy
for 4 seconds; **Dom**, dominant 7th chords (C7), strikes the four nearest
enemies; **Dim**, diminished and half-diminished chords (C°, Cø7), a shield for
3 seconds and two enemies gone. Each then
waits 8 seconds; a chord of another family than the last weapon takes 2 seconds
off every cooldown, so moving between families pays.

**Combos.** Chords moving round the cycle of fifths, each root a 4th above the
one before and a dominant among them, each within 4 seconds of the last, set
off a combo that grows with the progression. 2 chords (V–I, ii–V) **Spark**,
the three nearest enemies; 3 (ii–V–I) **Shockwave**, every enemy near you and
some health back; 4 (vi–ii–V–I) **Fermata**, time stops for 4 seconds and a
wide shockwave; 5 or more (iii–vi–ii–V–I) **Encore**, the screen cleared and
double XP for 15 seconds. A triad that grows into its 7th chord counts once.

**Level-ups.** Destroyed enemies drop XP gems that fly to you; each level offers
three upgrades of seven (more health, shorter cooldowns, stronger combos, a
gem magnet, slower enemies, chord splash, health won back), chosen with a
click, the number keys, or by playing C, D or E. Survive ten minutes to win.
Sparks, bolts, rings, a shaking screen, floating names and arcade sounds mark
every hit. The time survived is kept as a best score; a game of a minute or
more counts for the missions, and five minutes for an achievement. The
genre's usual parts (spawning at the edges, XP gems, level-up choices, a boss
every few minutes, a ten-minute goal) follow Vampire Survivors and its
open-source clones; you stand still, since both hands are on the keyboard.


### Mistakes to work on (`recall.ts`, `mistakes.ts`, `FocusOption.tsx`)

Survival and Invaders remember what was missed and what was right, item by item,
with the other exercises' items (`game/recall.ts`, browser storage, key
`eartraining:recall`; the counts kept before under `eartraining:game:mistakes`
are brought in once). In Survival an enemy that reaches you (in practice mode
too) is a miss and one destroyed in time a right answer, in Invaders an answer.
Each item has a weight. A miss adds 1, a right answer takes a quarter off. A
missed item played right **three times in a row rests.** It leaves the focus for
a day the first time, then 2 days, 3 days, and a week every time after (a
Leitner box), and comes back after; a miss puts it back in the first box.

| Game | Item | Written as |
|---|---|---|
| Survival | a chord (root and type), a scale (root and scale), an interval (size and direction, from any note) | F♯ø7, G Locrian, ↓P5 |
| Invaders | an interval or a Roman numeral, of the mode played | M3, V7 |

The three items missed most of each game (not resting) are listed in the home
screen's **To work on**, after what the reading exercises found hard (what makes a chord or a
melody note hard for you, the slips made on chords and the notes played for others;
`game/skills.ts`, see studio/README.md). **Focus on my mistakes**, in each game's settings beside
the Start button (with the number of items to work on, and of those resting),
brings them back. The pick is probabilistic, a selection then an acceptance, as
in a Metropolis sampler, so the most missed item comes back more often but never
every time:

- **Selection.** 60% of the enemies or questions (`FOCUS_SHARE`) are drawn from
  the mistakes the settings allow (a chord type turned off or a root outside the
  naturals stays out), each with the chance (1 + 1.5 × weight)^(1/1.5)
  (`TEMPERATURE` 1.5, the higher, the more evenly the mistakes are drawn). The
  other 40% come as usual, from everything the settings allow, items never missed
  included.
- **Acceptance.** An item drawn from the mistakes is accepted one time in ten
  while it rests, and a third of the time just after it was answered (nearly
  always four answers later); otherwise another is drawn (up to 8 tries), then the
  game picks as usual.

A real spaced-repetition scheduler (FSRS, as Pianor's problem-notes drill uses)
is not used. These games ask many items a minute, where rests counted in days
and a weight that wears off with right answers do the same work.

## The look

All the game's pictures are pixel art drawn for this project in one palette:
Sweetie 16 by GrafxKid (free to use), with browns and skin tones added
(`pixels.ts`). A sprite is written as rows of palette keys; the pages draw it
as an SVG of crisp squares (`PixelArt.tsx`), the games on a canvas
(`drawSprite`). The invaders are shaped like notes (whole, quarter and eighth),
and the runner is the studio's person. The falling notes and the Runner were
written for this project. Orfeo's piano roll (GPL-3.0, usable in this AGPL
project) draws with PixiJS and GSAP glow effects that do not fit the pixel look,
and pianalyze's waterfall scrolls sideways across a staff. Titles,
counters and buttons use Press Start 2P (SIL OFL), panels and buttons have
stepped corners, and the colours follow the theme (Jazz, Watercolour, Cartoon or Sober, light
or dark, with the colours you changed).
