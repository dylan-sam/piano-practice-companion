// The main menu (the home screen) and the areas' menus. The home screen greets, offers today's
// lesson, leads to the areas as tiles (Practice) and shows the statistics kept on this device;
// an area's menu lists its screens.

import { REPOSITORY_URL } from './ui/links'
import { lazy, Suspense } from 'react'
import { FROM_GAMES, READER_QUERY, ROUTES } from './router'
import { AppLink, StandIcon } from './ui/AppLink'
import { Appearance } from './ui/Appearance'
import { BackupData } from './ui/BackupData'
import { DeleteAllData } from './ui/DeleteAllData'
import { RecoverAppSongs } from './ui/RecoverAppSongs'
import { Icon, type IconName } from './ui/Icon'
import { PracticeStats } from './PracticeStats'
import { DRILL_BARS, DRILL_CHORUSES, knowsEnough, PATTERN_EXERCISE, topMistake, weakWords, type TopMistake } from './game/drills'
import { skillModel } from './game/skills'

// Today's lesson needs the whole program: loaded after the home screen is drawn
const TodayLesson = lazy(async () => ({ default: (await import('./lessons/TodayLesson')).TodayLesson }))
// The game panel (coins, streak, missions), loaded after the home screen is drawn too
const GameHome = lazy(async () => ({ default: (await import('./game/GameHome')).GameHome }))

interface MenuItem {
  title: string
  description: string
  path: string
  icon?: IconName // the main menu's tiles
  short?: string // ... and their few words
  disabled?: boolean // shown, but not yet possible (its description says why)
}

/** A menu of the app: the main menu, or the menu of one of its areas. */
interface MenuPage {
  title: string
  description: string
  items: MenuItem[]
}

// The main menu leads to the areas; each area's menu leads to its screens (routes in Root)
const MENUS: Record<string, MenuPage> = {
  [ROUTES.home]: {
    title: 'Piano Practice Companion',
    description: 'Play along with a band, train your ear, sightread and improvise on a MIDI keyboard, and follow a 61-week jazz piano program.',
    items: [
      {
        title: 'Play along', icon: 'play', short: 'Play with a band',
        description: 'Choose a ChoCo chord chart or a lead sheet, pick a style, key and tempo, and play along with the band on your instrument! You can import your own charts! The key and tempo can be changed automatically at each repetition to practice in every key!',
        path: ROUTES.playAlong,
      },
      {
        title: 'Ear Training', icon: 'ear', short: 'Progressions and dictation',
        description: 'Practice different ear training exercises using real sheets! The website remembers your mistakes to give you better-suited exercises!',
        path: ROUTES.earTraining,
      },
      {
        title: 'Sightreading', icon: 'eye', short: 'Chords, melodies and licks',
        description: 'Plug in a MIDI keyboard and sightread chords, melodies, arpeggios or licks with the band. You can import your own charts! The key and tempo can be changed automatically at each repetition to practice in every key!',
        path: ROUTES.sightreading,
      },
      {
        title: 'Improvisation', icon: 'improvise', short: 'See how your notes fit',
        description: 'Plug in a MIDI keyboard and improvise with the band over a song or an endless line of progressions. Every note you play is written out and coloured by how it sounds on the chord.',
        path: ROUTES.improvisation,
      },
      {
        title: 'Games', icon: 'gamepad', short: 'Survival, Runner, Invaders',
        description: 'Survival, the Runner, falling notes and Interval & Chord Invaders, played on a MIDI keyboard.',
        path: ROUTES.games,
      },
      {
        title: 'Lessons', icon: 'lessons', short: '61 weeks of jazz piano and Bach',
        description: 'A 61-week jazz piano program, 20 to 30 minutes a day. You play with both hands and improvise from the first week, learn one song at a time, and end with preludes in the style of Bach. Each step opens its exercise already set up, and nothing is locked.',
        path: ROUTES.lessons,
      },
    ],
  },
  [ROUTES.playAlong]: {
    title: 'Play along',
    description: 'Play along with a bass, piano and drum band.',
    items: [
      {
        title: 'Chord Player',
        description: 'A bass, piano and drum band plays the chord chart for you! You can import your own iReal Pro charts!',
        path: ROUTES.chordPlayer,
      },
      {
        title: 'Lead Sheet Player',
        description: 'A bass, piano, drum and saxophone band plays the lead sheet for you! You can import your own MuseScore MusicXML files!',
        path: ROUTES.leadSheetPlayer,
      },
    ],
  },
  [ROUTES.earTraining]: {
    title: 'Ear Training',
    description: 'Ear training exercises on real songs and licks.',
    items: [
      {
        title: 'Name the progression',
        description: 'Hear a line from a real song and choose the chord progression that fills the gap.',
        path: ROUTES.nameProgression,
      },
      {
        title: 'Melodic Dictation',
        description: 'Hear a few bars of a song or a lick and write the hidden notes on the staff. The rhythm is already there, so you only look for the pitches.',
        path: ROUTES.melodicDictation,
      },
      {
        title: 'Interval & Chord Invaders',
        description: 'Space Invaders for your ear. Each invader plays an interval or a chord, and you name it (or play it on your MIDI keyboard) to shoot it down.',
        path: ROUTES.invaders,
      },
    ],
  },
  [ROUTES.improvisation]: {
    title: 'Improvisation',
    description: 'Improvise with the band and see how your notes fit the chords.',
    items: [
      {
        title: 'Free Improvisation',
        description: 'Pick a ChoCo chord chart, a random song or an endless line of progressions and improvise freely! Each key you play is written out on the chart, coloured as a chord tone, a colour tone, an approach tone or an outside note. The page starts again at each chorus.',
        path: ROUTES.freeImprovisation,
      },
    ],
  },
  [ROUTES.games]: {
    title: 'Games',
    description: 'The same practice, as games, on a MIDI keyboard. You can also turn the Runner and the falling notes on from the Display menu of the sightreading screens.',
    items: [
      {
        title: 'Survival',
        description: 'Enemies come from every side, and each one needs a chord, a scale or an interval to fall. Play fast and last ten minutes.',
        path: ROUTES.survival,
      },
      {
        title: 'Runner',
        description: 'Chord Sightreading as a game. Run through a song and play each chord to break its crate before you get there.',
        path: `${ROUTES.chordSightreading}?${READER_QUERY}=runner`,
      },
      {
        title: 'Falling notes',
        description: 'Lead Sheet Sightreading as a game. The melody falls onto a keyboard and you play each note as it lands.',
        path: `${ROUTES.leadSheetSightreading}?${READER_QUERY}=falling`,
      },
      {
        title: 'Interval & Chord Invaders',
        description: 'Each invader plays an interval or a chord. Name it, or play it, to shoot it down.',
        path: `${ROUTES.invaders}?from=${FROM_GAMES}`,
      },
    ],
  },
  [ROUTES.sightreading]: {
    title: 'Sightreading',
    description: 'Plug in a MIDI keyboard and read with the band. It checks every chord or note you play.',
    items: [
      {
        title: 'Chord Sightreading',
        description: 'Pick a ChoCo chord chart and sightread it! You can import your own iReal Pro charts! An infinite chord progression generator is also available.',
        path: ROUTES.chordSightreading,
      },
      {
        title: 'Lead Sheet Sightreading',
        description: 'Pick a lead sheet and sightread it! You can import your own MuseScore MusicXML files!',
        path: ROUTES.leadSheetSightreading,
      },
      {
        title: 'Exercises Sightreading',
        description: 'Pick a scale, arpeggio, rhythm or lick exercise over a few bars and practice it!',
        path: ROUTES.exerciseSightreading,
      },
      {
        title: 'Lick Sightreading',
        description: 'Pick a ChoCo chord chart, pick a lick and practice sightreading the lick on top of the chord chart. The lick is automatically transposed at each chord change! You can import your own iReal Pro charts! An infinite chord progression generator is also available.',
        path: ROUTES.lickSightreading,
      },
    ],
  },
}

/** How a drill is played, for the descriptions. */
const DRILL_LENGTH = `${DRILL_BARS} bars, played ${DRILL_CHORUSES} times so the same changes come back.`

/**
 * Where the drill of a mistake is played: a slip on chords in Chord Sightreading; long notes let go
 * too early in Exercises Sightreading (a guide-tone line, a held note per chord); the rest in Lick Sightreading.
 */
function mistakeDrillPath(mistake: TopMistake): string {
  if (mistake.kind === 'slip') return `${ROUTES.chordSightreading}?drill=mistake`
  if (mistake.kind === 'pattern' && mistake.pattern === 'short') {
    return `${ROUTES.exerciseSightreading}?${new URLSearchParams({ exercise: PATTERN_EXERCISE, song: 'Drill: hold the long notes', bpm: '80', drill: 'mistake' })}`
  }
  return `${ROUTES.lickSightreading}?drill=mistake`
}

/** The menu of Practice weak spots, written from what the model knows (game/skills.ts, game/drills.ts). */
function weakSpotsPage(): MenuPage {
  const model = skillModel()
  const mistake = topMistake(model)
  const judged = (area: 'c:' | 'n:') => model.weights[`${area}always`]?.[1] ?? 0
  const area = (kind: 'c:' | 'n:', route: string, title: string, what: string): MenuItem => {
    const words = weakWords(kind, model)
    return knowsEnough(kind, model)
      ? { title, path: `${route}?drill=${kind === 'c:' ? 'chords' : 'melody'}`,
        description: `${words.length ? `Written for: ${words.join(', ')}.` : 'Written for what is hardest for you.'} ${DRILL_LENGTH}` }
      : { title, path: route, disabled: true,
        description: `Read 40 ${what} with a MIDI keyboard first (${Math.round(judged(kind))} so far): then this drill is written for you.` }
  }
  return {
    title: 'Practice weak spots',
    description: 'Short drills written for you, from what you play. They go after what goes wrong most often.',
    items: [
      mistake
        ? { title: 'Your most common mistake', path: mistakeDrillPath(mistake),
          description: mistake.kind === 'pattern' && mistake.pattern === 'short'
            ? `${mistake.words}. A guide-tone line around the cycle of fourths, one note held for each chord.`
            : `${mistake.words}. ${DRILL_LENGTH}` }
        : { title: 'Your most common mistake', path: ROUTES.chordSightreading, disabled: true,
          description: 'Nothing stands out yet. When the same slip comes back (a major third on minor chords, the seventh left out, B for B♭, a key signature left out, long notes let go too early...), it is drilled here.' },
      area('c:', ROUTES.chordSightreading, "Chord Sightreading's weak spots", 'chords (Chord, Lead Sheet or Exercises Sightreading)'),
      area('n:', ROUTES.lickSightreading, "Melody lines' weak spots", 'melody notes (Lead Sheet, Exercises or Lick Sightreading)'),
    ],
  }
}

/** The greeting of the hour. */
function greeting(hour = new Date().getHours()): string {
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** The home screen: greeting, today's lesson, statistics and the areas as tiles. */
function HomeScreen({ page }: { page: MenuPage }) {
  return (
    <div className="home home-main">
      <header className="home-top">
        <span className="home-brand"><StandIcon className="home-mark" />{page.title}</span>
        <Appearance />
      </header>
      <section className="home-hello">
        <h1>{greeting()}</h1>
        <p>{page.description}</p>
      </section>
      <Suspense fallback={<div className="today today-loading" />}>
        <TodayLesson />
      </Suspense>
      <Suspense fallback={null}><GameHome /></Suspense>
      <section className="home-practice" aria-labelledby="practice-title">
        <h2 id="practice-title">Practice</h2>
        <nav className="home-tiles" aria-label="Main menu">
          {page.items.map((item) => (
            <AppLink key={item.path} to={item.path} className={`home-tile home-tile-${item.icon}`}>
              {item.icon && <Icon name={item.icon} />}
              <span className="home-tile-title">{item.title}</span>
              <span className="home-tile-desc">{item.short}</span>
            </AppLink>
          ))}
        </nav>
      </section>
      <PracticeStats />
      <footer className="home-footer">
        <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
        <div className="home-reset"><BackupData /><DeleteAllData /><RecoverAppSongs /></div>
      </footer>
    </div>
  )
}


/** A menu page: the home screen, or an area's menu (its screens, with a way back). */
export function Menu({ path }: { path: string }) {
  const page = path === ROUTES.weakSpots ? weakSpotsPage() : MENUS[path] ?? MENUS[ROUTES.home]
  if (page === MENUS[ROUTES.home]) return <HomeScreen page={page} />
  return (
    <div className="home">
      <header className="home-header">
        <AppLink to={ROUTES.home} className="home-back" label="Back to the main menu">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
          Main menu
        </AppLink>
        <h1>{page.title}</h1>
        <p>{page.description}</p>
      </header>

      <nav className="home-menu" aria-label={`${page.title} menu`}>
        {page.items.map((item) => item.disabled ? (
          <div key={item.title} className="home-item home-item-disabled" aria-disabled="true">
            <span className="home-item-title">{item.title}</span>
            <span className="home-item-desc">{item.description}</span>
          </div>
        ) : (
          <AppLink key={item.title} to={item.path} className="home-item">
            <span className="home-item-title">{item.title}</span>
            <span className="home-item-desc">{item.description}</span>
            <svg className="home-item-arrow" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M6 3l5 5-5 5" />
            </svg>
          </AppLink>
        ))}
      </nav>
    </div>
  )
}
