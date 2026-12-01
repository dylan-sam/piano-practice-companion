// The achievements screen: every medal, unlocked ones in colour with their day, locked ones grey
// with how far they are.

import { useState } from 'react'
import { loadPracticeLog } from '../library/practiceLog'
import { loadLessonProgress } from '../lessons/useLessonProgress'
import { ROUTES } from '../router'
import { AppLink } from '../ui/AppLink'
import { ACHIEVEMENTS, achievementCoins, achievementProgress } from './achievements'
import { badgeArt } from './badgeArt'
import { achievementStats } from './gameCheck'
import { useGame } from './gameState'
import { PixelArt } from './PixelArt'
import './game.css'

/** The achievements screen. */
export function AchievementsPage() {
  const game = useGame()
  const [stats] = useState(() => achievementStats(game, loadPracticeLog(), loadLessonProgress().done.length))
  const unlocked = ACHIEVEMENTS.filter((a) => game.achievements[a.id]).length
  return (
    <div className="home game-page">
      <header className="home-header">
        <AppLink to={ROUTES.home} className="home-back" label="Back to the main menu">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
          Main menu
        </AppLink>
        <h1 className="pixel-font">Achievements</h1>
        <p>{unlocked} of {ACHIEVEMENTS.length} unlocked. Each one gives a few coins for your studio.
          {!game.settings.achievements && ' Achievements are hidden on the home screen (Appearance, Game).'}</p>
      </header>
      <ul className="achievement-grid">
        {ACHIEVEMENTS.map((a) => {
          const day = game.achievements[a.id]
          const progress = day ? 1 : achievementProgress(a, stats, game.achievements)
          return (
            <li key={a.id} className={`achievement pixel-panel${day ? ' unlocked' : ''}`}>
              <PixelArt art={badgeArt(a.icon, a.tier, !day)} className="achievement-badge" label={`${a.tier} medal`} />
              <span className="achievement-text">
                <strong>{a.title}</strong>
                <span>{a.text}</span>
                {day ? <small>Unlocked {new Date(`${day}T12:00:00`).toLocaleDateString()} · +{achievementCoins(a)} coins</small>
                  : <span className="pixel-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                    <i style={{ width: `${progress * 100}%` }} />
                  </span>}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
