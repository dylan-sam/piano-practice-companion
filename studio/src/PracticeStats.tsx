// The home screen's statistics (library/practiceStats.ts): days in a row, this week's minutes,
// the right answers in sightreading, ear training and lesson steps, and the notes inside the
// harmony in Free Improvisation, against the week before, where the time went this month, the
// skill chart (SkillChart.tsx), and what to work on: what makes chords and melody notes hard for
// the player, the slips made on chords and the notes mixed up (game/skills.ts), the chords and
// melody notes missed most, the progression heard wrong most, what was missed most in Survival and
// Interval & Chord Invaders, and how many items rest after three right answers in a row (game/recall.ts).

import { useState } from 'react'
import { loadPracticeLog, PRACTICE_AREAS, type PracticeArea, type PracticeLog } from './library/practiceLog'
import { accuracy, hardestProgression, lastWeek, minutesByArea, noteWithOctave, skillsNow, streaks, totalHours, weakestChords } from './library/practiceStats'
import { mistakesOf, recallCounts, recallItems, RECALL_AREAS, worstItems, type RecallArea } from './game/recall'
import { loadLessonProgress } from './lessons/useLessonProgress'
import { SkillChart } from './SkillChart'
import { loadJson } from './library/storage'
import { Icon } from './ui/Icon'
import { AppLink } from './ui/AppLink'
import { ROUTES } from './router'
import { useGame } from './game/gameState'
import { worstMistakes, type MistakeGame } from './game/mistakes'
import { frequentPatterns, frequentSlips, mixUps, pitchName, skillModel, slipWords, spotWords, strongSpots, weakSpots } from './game/skills'
import { itemLabel as survivalLabel } from './game/survival/survival'
import { itemLabel as invadersLabel } from './game/invaders/invaders'

const AREA_NAMES: Record<PracticeArea, string> = { play: 'Play along', sightreading: 'Sightreading', ear: 'Ear training', improvisation: 'Improvisation', lessons: 'Lessons' }
// What Name the progression remembers
const PROGRESSION_RESULTS_KEY = 'eartraining:name-progression:results'
const isObject = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)

// The games whose mistakes are shown, their names and how their items are written
const MISTAKE_GAMES: { game: MistakeGame; name: string; label: (item: string) => string | null }[] = [
  { game: 'survival', name: 'Survival', label: survivalLabel },
  { game: 'invaders', name: 'Interval & Chord Invaders', label: invadersLabel },
]

/** A game's mistakes to work on, written as the game writes them (most missed first). */
const gameMistakes = (entry: (typeof MISTAKE_GAMES)[number]) =>
  worstMistakes(entry.game).map(({ item }) => entry.label(item)).filter((label): label is string => !!label)

/** An area's answers so far: right ones, and all judged (right and missed). */
function recallTotals(area: RecallArea): { right: number; judged: number } {
  const items = Object.values(recallItems(area))
  const right = items.reduce((sum, r) => sum + r.rights, 0)
  return { right, judged: right + items.reduce((sum, r) => sum + r.misses, 0) }
}

/** A share as a whole percent. */
const percent = (share: number) => `${Math.round(share * 100)}%`

/** This week's share right in an area, and how it moved since the week before. */
function AccuracyCard({ area, label, log, today, right = 'right' }: { area: PracticeArea; label: string; log: PracticeLog; today: Date; right?: string }) {
  const now = accuracy(log, area, today)
  const before = accuracy(log, area, today, 7)
  const change = now !== null && before !== null ? Math.round((now - before) * 100) : null
  return (
    <div className="stat">
      <span className="stat-label"><Icon name="target" />{label}</span>
      <strong className="stat-value">{now === null ? '–' : percent(now)}</strong>
      <span className="stat-note">
        {now === null ? `${right} this week, once you play` : change === null ? `${right} this week`
          : change === 0 ? `${right}, as last week` : `${right}, ${change > 0 ? '+' : ''}${change} points on last week`}
      </span>
    </div>
  )
}

/** The statistics section. */
export function PracticeStats() {
  // Read once when the home screen opens
  const [log] = useState(loadPracticeLog)
  const [today] = useState(() => new Date())
  const game = useGame()
  // Days kept by streak freezes count; the card hides with the game's streak turned off
  const { current, best } = streaks(log, today, new Set(game.frozen))
  const week = lastWeek(log, today)
  const weekMinutes = week.reduce((sum, day) => sum + day.minutes, 0)
  const tallest = Math.max(10, ...week.map((day) => day.minutes))
  const month = minutesByArea(log, 30, today)
  const monthTotal = PRACTICE_AREAS.reduce((sum, area) => sum + month[area], 0)
  const chords = weakestChords(Object.fromEntries(mistakesOf('chords').map(([key, recall]) => [key, recall.weight])))
  const notes = worstItems('notes').map(({ item }) => noteWithOctave(Number(item)))
  const restingCount = RECALL_AREAS.reduce((sum, area) => sum + recallCounts(area).resting, 0)
  const [skillChart] = useState(() => skillsNow(log, { chords: recallTotals('chords'), notes: recallTotals('notes') }, loadLessonProgress().done.length))
  const progression = hardestProgression(loadJson(PROGRESSION_RESULTS_KEY, {}, isObject))
  const games = MISTAKE_GAMES.map((entry) => ({ name: entry.name, items: gameMistakes(entry) })).filter((entry) => entry.items.length)
  // What makes chords and notes hard, the slips and the mix-ups (game/skills.ts), once enough is known
  const [skills] = useState(() => {
    const model = skillModel()
    const known = model.seen >= 40
    return {
      weak: known ? weakSpots(model).slice(0, 3).map(spotWords) : [],
      strong: known ? strongSpots(model).slice(0, 2).map(spotWords) : [],
      slips: frequentSlips(model).slice(0, 2).map(({ slip, kind, share }) => `${slipWords(slip, kind)} (${percent(share)} of the chances lately)`),
      mixed: mixUps(model).slice(0, 3).map(([written, played]) => `${pitchName(played)} for ${pitchName(written)}`),
      // Why notes go wrong: misread on the staff, played ahead or behind, let go too early
      patterns: frequentPatterns(model).slice(0, 2).map(({ words }) => words),
    }
  })
  const empty = !Object.keys(log).length

  return (
    <section className="home-stats" aria-labelledby="stats-title">
      <h2 id="stats-title">Your statistics</h2>
      {empty && <p className="stat-empty">Play, read or train your ear for a minute: your statistics start here.</p>}
      <div className="stats-grid">
        {game.settings.streak && <div className="stat stat-streak">
          <span className="stat-label"><Icon name="flame" />Days in a row</span>
          <strong className="stat-value">{current}</strong>
          <span className="stat-note">best {best} · {totalHours(log)} hours in all</span>
        </div>}
        <div className="stat stat-week">
          <span className="stat-label"><Icon name="clock" />This week</span>
          <strong className="stat-value">{weekMinutes} min</strong>
          <div className="stat-bars" role="img" aria-label={`Minutes each day: ${week.map((d) => d.minutes).join(', ')}`}>
            {week.map((day, i) => (
              <span key={i} className="stat-bar">
                <i style={{ height: `${Math.max(day.minutes ? 8 : 2, (day.minutes / tallest) * 100)}%` }} className={day.minutes ? 'on' : ''} />
                <small>{day.day}</small>
              </span>
            ))}
          </div>
        </div>
        <AccuracyCard area="sightreading" label="Sightreading" log={log} today={today} />
        <AccuracyCard area="ear" label="Ear training" log={log} today={today} />
        <AccuracyCard area="improvisation" label="Improvisation" log={log} today={today} right="of the notes inside the harmony" />
        <AccuracyCard area="lessons" label="Lessons" log={log} today={today} right="right in lesson steps" />
        <div className="stat stat-areas">
          <span className="stat-label"><Icon name="clock" />The last 30 days</span>
          {monthTotal ? <ul className="stat-area-list">
            {PRACTICE_AREAS.map((area) => (
              <li key={area}>
                <span>{AREA_NAMES[area]}</span>
                <span className="stat-area-bar"><i style={{ width: `${(month[area] / monthTotal) * 100}%` }} /></span>
                <span>{month[area]} min</span>
              </li>
            ))}
          </ul> : <span className="stat-note">Where your time goes, by area.</span>}
        </div>
        <SkillChart now={skillChart} />
        <div className="stat stat-work">
          <span className="stat-label"><Icon name="target" />To work on</span>
          {skills.weak.length || skills.slips.length || skills.patterns.length || skills.mixed.length || chords.length || notes.length || progression || games.length || restingCount ? <ul className="stat-work-list">
            {skills.weak.length > 0 && <li>Hardest for you: {skills.weak.join(', ')}</li>}
            {skills.slips.map((slip) => <li key={slip}>{slip}</li>)}
            {skills.patterns.map((pattern) => <li key={pattern}>{pattern}</li>)}
            {skills.mixed.length > 0 && <li>Notes you play for others: {skills.mixed.join(', ')}</li>}
            {chords.length > 0 && <li>Chords missed most: {chords.map((c) => c.name).join(', ')}</li>}
            {notes.length > 0 && <li>Melody notes missed most: {notes.join(', ')}</li>}
            {progression && <li>
              Heard right least: {progression.name} ({percent(progression.share)}){progression.takenFor ? `, taken for ${progression.takenFor}` : ''}
            </li>}
            {games.map((entry) => <li key={entry.name}>Missed most in {entry.name}: {entry.items.join(', ')}</li>)}
            {skills.strong.length > 0 && <li className="stat-note">Going well: {skills.strong.join(', ')}</li>}
            {restingCount > 0 && <li className="stat-note">{restingCount} {restingCount === 1 ? 'mistake rests' : 'mistakes rest'}: played right three times in a row, {restingCount === 1 ? 'it comes' : 'they come'} back to Focus on mistakes later</li>}
          </ul> : <span className="stat-note">What makes chords and melody notes hard for you when you read, what you play instead and why (a key signature left out, a line read as a space, notes ahead of the band…), the chords and notes you miss, the progressions you confuse in Name the progression, and what you miss in Survival and Invaders.</span>}
          {/* Drills written for the player from the model (game/drills.ts) */}
          <AppLink to={ROUTES.weakSpots} className="chip stat-work-drill">
            <Icon name="target" />Practice weak spots
          </AppLink>
        </div>
      </div>
    </section>
  )
}
