// The game's toasts, on every screen: coins and achievements as they are earned. Also brings the
// game up to date when the app opens and after each write of the practice log.

import { useEffect } from 'react'
import { PRACTICE_LOGGED } from '../library/practiceLog'
import { ACHIEVEMENTS } from './achievements'
import { badgeArt } from './badgeArt'
import { checkGame } from './gameCheck'
import { dismissToast, useToasts, type GameToast } from './gameState'
import { PixelArt } from './PixelArt'
import { UI_ART } from './uiArt'
import './game.css'

const SHOWN_MS = 4500

/** One toast, gone after a few seconds or when clicked. */
function Toast({ toast }: { toast: GameToast }) {
  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(toast.id), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [toast.id])
  const achievement = toast.badge ? ACHIEVEMENTS.find((a) => a.id === toast.badge) : undefined
  return (
    <button className="game-toast pixel-panel" onClick={() => dismissToast(toast.id)} aria-label={`${toast.title}. Close`}>
      {achievement && <PixelArt art={badgeArt(achievement.icon, achievement.tier)} className="game-toast-badge" />}
      <span className="game-toast-text">
        <strong>{toast.title}</strong>
        {toast.detail && <span>{toast.detail}</span>}
      </span>
      {toast.coins ? <span className="game-toast-coins"><PixelArt art={UI_ART.coin} className="game-icon" />+{toast.coins}</span> : null}
    </button>
  )
}

/** The toasts, and the game checks that raise them. */
export function GameToasts() {
  const toasts = useToasts()
  useEffect(() => {
    checkGame()
    const check = () => checkGame()
    window.addEventListener(PRACTICE_LOGGED, check)
    return () => window.removeEventListener(PRACTICE_LOGGED, check)
  }, [])
  return (
    <div className="game-toasts" role="status" aria-live="polite">
      {toasts.map((toast) => <Toast key={toast.id} toast={toast} />)}
    </div>
  )
}
