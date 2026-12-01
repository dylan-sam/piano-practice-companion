// The home screen's Appearance panel: Dark mode, Light mode or a custom theme (its colours chosen
// one by one, starting from either mode), and the parts of the game shown (coins and missions,
// streak, achievements, hit effects).

import { Icon } from './Icon'
import { BUILT_IN, THEME_COLOURS, useTheme, type ThemeId, type ThemeMode } from './theme'
import { Popover } from './Popover'
import { updateGame, useGame, type GameSettings } from '../game/gameState'

const GAME_PARTS: { key: keyof GameSettings; label: string }[] = [
  { key: 'coins', label: 'Coins, daily missions and my studio' },
  { key: 'streak', label: 'Streak (days in a row)' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'effects', label: 'Hit effects (Perfect, Good) in the games' },
  { key: 'sounds', label: 'Sound effects in the games' },
]

/** The game's checkboxes: each part can be hidden. */
function GameParts() {
  const game = useGame()
  return (
    <fieldset className="appearance-game">
      <legend className="label">Game</legend>
      {GAME_PARTS.map((part) => (
        <label key={part.key} className="appearance-row appearance-check">
          <input type="checkbox" checked={game.settings[part.key]}
            onChange={(e) => updateGame((g) => ({ ...g, settings: { ...g.settings, [part.key]: e.target.checked } }))} />
          <span>{part.label}</span>
        </label>
      ))}
    </fieldset>
  )
}

const THEMES: { id: ThemeId; label: string; hint: string }[] = [
  { id: 'dark', label: 'Dark mode', hint: 'Night blue, amber and teal' },
  { id: 'light', label: 'Light mode', hint: 'Cream, coral and teal' },
  { id: 'custom', label: 'My colours', hint: 'Choose each colour' },
]

/** The Appearance button and its panel. */
export function Appearance() {
  const { theme, change } = useTheme()
  const colours = { ...BUILT_IN[theme.base], ...theme.colours }

  /** Choose a theme; a custom one starts from the mode shown. */
  const choose = (id: ThemeId) => {
    if (id === 'custom') change({ ...theme, id, base: theme.id === 'custom' ? theme.base : theme.id })
    else change({ ...theme, id })
  }

  return (
    <Popover id="appearance-panel" className="appearance" title="Appearance"
      label={<><Icon name="palette" /> Appearance</>}>
      {() => (
        <div className="appearance-panel">
          <span className="label">Theme</span>
          <div className="appearance-themes" role="radiogroup" aria-label="Theme">
            {THEMES.map((item) => (
              <button key={item.id} role="radio" aria-checked={theme.id === item.id} className={`appearance-theme appearance-theme-${item.id}`}
                onClick={() => choose(item.id)}>
                <span className="appearance-swatch" aria-hidden="true" />
                <strong>{item.label}</strong>
                <span>{item.hint}</span>
              </button>
            ))}
          </div>
          {theme.id === 'custom' && <div className="appearance-custom">
            <label className="appearance-row">
              <span>Start from</span>
              <select value={theme.base} onChange={(e) => change({ ...theme, base: e.target.value as ThemeMode })}>
                <option value="dark">Dark mode</option>
                <option value="light">Light mode</option>
              </select>
            </label>
            {THEME_COLOURS.map((item) => (
              <label key={item.key} className="appearance-row">
                <span>{item.label}</span>
                <input type="color" value={colours[item.key]}
                  onChange={(e) => change({ ...theme, colours: { ...theme.colours, [item.key]: e.target.value } })} />
              </label>
            ))}
            <button className="chip" onClick={() => change({ ...theme, colours: {} })}>Reset my colours</button>
          </div>}
          <GameParts />
        </div>
      )}
    </Popover>
  )
}
