// The "Focus on my mistakes" checkbox of a game's settings (Survival, Invaders): with it on, the
// game brings back what was missed more often (mistakes.ts); it says how many items are remembered.

import { useState } from 'react'
import { loadMistakes, type MistakeGame } from './mistakes'

/** The checkbox, with the number of mistakes remembered for the game (read when it is drawn). */
export function FocusOption({ game, checked, onChange }: { game: MistakeGame; checked: boolean; onChange: (focus: boolean) => void }) {
  const [count] = useState(() => Object.keys(loadMistakes(game)).length)
  return (
    <label>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> Focus on my mistakes
      <small> ({count ? `${count} to work on` : 'none yet'})</small>
    </label>
  )
}
