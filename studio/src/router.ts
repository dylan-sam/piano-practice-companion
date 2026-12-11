// A minimal path router. The URL fragment stays free for Studio's share links.
import { useSyncExternalStore } from 'react'

export const ROUTES = {
  home: '/',
  // The areas of the main menu, each a menu of its screens (Lessons is a screen of its own)
  playAlong: '/play-along',
  earTraining: '/ear-training',
  sightreading: '/sightreading',
  chordPlayer: '/play-along/chords',
  leadSheetPlayer: '/play-along/lead-sheets',
  nameProgression: '/ear-training/name-the-progression',
  melodicDictation: '/ear-training/melodic-dictation',
  invaders: '/ear-training/invaders',
  chordSightreading: '/sightreading/chords',
  leadSheetSightreading: '/sightreading/lead-sheets',
  exerciseSightreading: '/sightreading/exercises',
  lickSightreading: '/sightreading/licks',
  improvisation: '/improvisation',
  freeImprovisation: '/improvisation/free',
  lessons: '/lessons',
  lessonStep: '/lessons/step', // a step's explanation page (query id), before its exercise
  // The Games menu: Survival, and links to the game readers and Invaders
  games: '/games',
  survival: '/games/survival',
  // The game: the studio room (its shop) and the achievements, from the home screen
  studioRoom: '/studio-room',
  achievements: '/achievements',
} as const

/** The menu one level up from a route: a screen's area menu, an area menu's main menu. */
export function parentRoute(path: string): string {
  const parts = normalizePath(path).split('/').filter(Boolean)
  return parts.length > 1 ? `/${parts[0]}` : ROUTES.home
}

/** The query that opens a sightreader with a game reader on (Games menu): reader=runner or reader=falling. */
export const READER_QUERY = 'reader'

/** The query value that marks a screen opened from the Lessons tab (lessonLink.ts adds it). */
export const FROM_LESSONS = 'lessons'
/** The query value that marks a screen opened from the Games menu. */
export const FROM_GAMES = 'games'

/** The address of a lesson step's explanation page. */
export function lessonStepPath(id: string): string {
  return `${ROUTES.lessonStep}?id=${encodeURIComponent(id)}`
}

/**
 * Where the back button and the top-bar title lead from a route: for a screen opened from a
 * lesson step (`?from=lessons`), the step's explanation page (`step`), or the Lessons tab for a
 * link without one; else the menu one level up (parentRoute; the explanation page's is Lessons).
 *
 *   /sightreading/chords?step=w1-hands1&from=lessons -> /lessons/step?id=w1-hands1
 *   /sightreading/chords                             -> /sightreading
 *   /sightreading/chords?reader=runner               -> /games
 */
export function backRoute(path: string, search = ''): string {
  const query = new URLSearchParams(search)
  // A screen opened from the Games menu (a game reader, Invaders) goes back to it
  if (query.get('from') === FROM_GAMES || query.has(READER_QUERY)) return ROUTES.games
  if (query.get('from') !== FROM_LESSONS || normalizePath(path).startsWith(ROUTES.lessons)) return parentRoute(path)
  const step = query.get('step')
  return step ? lessonStepPath(step) : ROUTES.lessons
}

const NAVIGATE = 'eartraining:navigate'
// The folder the app is served from: '' at the root of a site, '/piano-practice-companion' on GitHub Pages
const ROOT = import.meta.env.BASE_URL.replace(/\/$/, '')

/** Listen to back/forward buttons and in-app navigation; returns the unsubscribe function. */
function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange)
  window.addEventListener(NAVIGATE, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(NAVIGATE, onChange)
  }
}

/** Normalize a path so '/studio/' and '/studio' are the same route. */
export function normalizePath(path: string): string {
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

/** The address of an app route in the browser, inside the folder the app is served from. */
export function routeUrl(path: string): string {
  return ROOT + path
}

/** The current route path, without the app's folder ('/studio' also on GitHub Pages). */
export function currentPath(): string {
  const path = window.location.pathname
  return normalizePath(ROOT && path.startsWith(ROOT) ? path.slice(ROOT.length) : path)
}

/** The current route path and query, so a query-only move also updates the active screen. */
export function currentRoute(): string {
  return currentPath() + window.location.search
}

/** Subscribe to route and query changes, with the main menu as the server fallback. */
export function useRouteLocation(): string {
  return useSyncExternalStore(subscribe, currentRoute, () => ROUTES.home)
}

/** The current route path, re-rendering when its path or query changes. */
export function usePath(): string {
  return useRouteLocation().split('?')[0]
}

/** The browser tab's title of each screen (the app's name alone on the main menu). */
const SCREEN_TITLES: Record<string, string> = {
  [ROUTES.playAlong]: 'Play along', [ROUTES.earTraining]: 'Ear Training', [ROUTES.sightreading]: 'Sightreading',
  [ROUTES.chordPlayer]: 'Chord Player', [ROUTES.leadSheetPlayer]: 'Lead Sheet Player',
  [ROUTES.nameProgression]: 'Name the progression', [ROUTES.melodicDictation]: 'Melodic Dictation',
  [ROUTES.invaders]: 'Interval & Chord Invaders', [ROUTES.chordSightreading]: 'Chord Sightreading',
  [ROUTES.leadSheetSightreading]: 'Lead Sheet Sightreading', [ROUTES.exerciseSightreading]: 'Exercises Sightreading',
  [ROUTES.lickSightreading]: 'Lick Sightreading', [ROUTES.improvisation]: 'Improvisation',
  [ROUTES.freeImprovisation]: 'Free Improvisation', [ROUTES.lessons]: 'Lessons', [ROUTES.lessonStep]: 'Lesson step',
  [ROUTES.games]: 'Games', [ROUTES.survival]: 'Survival', [ROUTES.studioRoom]: 'My studio', [ROUTES.achievements]: 'Achievements',
}
export const APP_NAME = 'Piano Practice Companion'

/** The tab title of a route: "Chord Sightreading · Piano Practice Companion", the app's name on the main menu. */
export const screenTitle = (path: string): string => (SCREEN_TITLES[normalizePath(path)] ? `${SCREEN_TITLES[normalizePath(path)]} · ${APP_NAME}` : APP_NAME)

/** Whether a path is one of the app's screens (an unknown address goes to the main menu). */
export const isKnownRoute = (path: string): boolean => normalizePath(path) === ROUTES.home || normalizePath(path) in SCREEN_TITLES

/** Put another route in place of the current one in the history (an unknown address replaced by the main menu). */
export function replaceRoute(path: string): void {
  history.replaceState(null, '', routeUrl(path))
  window.dispatchEvent(new Event(NAVIGATE))
}

/** Go to an app route without reloading the page. */
export function navigate(path: string): void {
  if (currentRoute() === normalizePath(path) && !window.location.hash) return
  history.pushState(null, '', routeUrl(path))
  window.dispatchEvent(new Event(NAVIGATE))
  window.scrollTo(0, 0)
}
