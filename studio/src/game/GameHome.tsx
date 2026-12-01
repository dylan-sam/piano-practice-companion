// The home screen's game panel: coins, the streak and its freezes, the daily gift, today's three
// missions, and the ways to the studio room and the achievements. Each part hides when it is
// turned off (Appearance, Game); the whole panel hides when everything is off.

import { useEffect, useState } from 'react'
import { loadPracticeLog, dayKey } from '../library/practiceLog'
import { keptDay } from '../library/practiceStats'
import { ROUTES } from '../router'
import { AppLink } from '../ui/AppLink'
import { ACHIEVEMENTS } from './achievements'
import { checkGame, collectGift, DAILY_GIFT, swapMission } from './gameCheck'
import { useGame } from './gameState'
import { MISSION_COINS, missionById } from './missions'
import { PixelArt } from './PixelArt'
import { gameStreak } from './streak'
import { UI_ART } from './uiArt'
import './game.css'

/** The game panel of the home screen. */
export function GameHome() {
  const game = useGame()
  // Read when the home screen opens, like its statistics
  const [log] = useState(loadPracticeLog)
  const [today] = useState(() => dayKey(new Date()))
  // Missions and rewards are brought up to date when the home screen opens
  useEffect(() => { checkGame() }, [])
  const { coins, streak, achievements } = game.settings
  if (!coins && !streak && !achievements) return null
  const run = gameStreak(game, log).current
  const practisedToday = keptDay(log, today)
  const unlocked = Object.keys(game.achievements).length

  return (
    <section className="game-home pixel-panel" aria-labelledby="game-title">
      <h2 id="game-title" className="visually-hidden">Your game</h2>
      <div className="game-counters">
        {coins && <span className="game-counter" title="Coins: earned by practising, spent in your studio">
          <PixelArt art={UI_ART.coin} className="game-icon" /><strong>{game.coins}</strong><span>coins</span>
        </span>}
        {streak && <span className="game-counter" title={practisedToday ? 'Practised today' : 'Practise a minute today to keep your streak'}>
          <PixelArt art={practisedToday ? UI_ART.flame : UI_ART.ember} className="game-icon" />
          <strong>{run}</strong><span>{run === 1 ? 'day' : 'days'}{!run ? ': start a streak today' : ''}</span>
          <span className="game-freezes" title={`${game.freezes} streak freezes: each keeps the streak over a missed day`}>
            {Array.from({ length: game.freezes }, (_, i) => <PixelArt key={i} art={UI_ART.freeze} className="game-icon-small" />)}
          </span>
        </span>}
        {coins && <button className="pixel-button game-gift" disabled={game.gift === today} onClick={() => collectGift()}>
          <PixelArt art={UI_ART.gift} className="game-icon" />
          {game.gift === today ? 'Gift collected' : `Daily gift +${DAILY_GIFT}`}
        </button>}
      </div>

      {coins && <ul className="game-missions" aria-label="Today's missions">
        {game.missions.ids.map((id) => {
          const mission = missionById(id)
          if (!mission) return null
          const done = game.missions.done.includes(id)
          const value = Math.min(mission.target, mission.progress(log[today], game.days[today] ?? {}))
          return (
            <li key={id} className={done ? 'done' : ''}>
              <span className="game-mission-text">{mission.text}</span>
              <span className="pixel-bar" role="progressbar" aria-valuemin={0} aria-valuemax={mission.target} aria-valuenow={done ? mission.target : value}>
                <i style={{ width: `${((done ? mission.target : value) / mission.target) * 100}%` }} />
              </span>
              <span className="game-mission-reward">{done ? 'Done' : <><PixelArt art={UI_ART.coin} className="game-icon-small" />{MISSION_COINS}</>}</span>
              {!done && !game.missions.swapped && <button className="chip game-swap" onClick={() => swapMission(id)}
                title="Swap this mission for another (once a day)">Swap</button>}
            </li>
          )
        })}
      </ul>}

      <nav className="game-links" aria-label="Game">
        {coins && <AppLink to={ROUTES.studioRoom} className="pixel-button"><PixelArt art={UI_ART.room} className="game-icon" />My studio</AppLink>}
        {achievements && <AppLink to={ROUTES.achievements} className="pixel-button">
          <PixelArt art={UI_ART.trophy} className="game-icon" />Achievements {unlocked}/{ACHIEVEMENTS.length}
        </AppLink>}
      </nav>
    </section>
  )
}
